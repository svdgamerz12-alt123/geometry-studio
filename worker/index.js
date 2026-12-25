/* Geometry Studio's AI reader, a Cloudflare Worker.
   It takes a question (and, if there is one, its photo), asks the model to write it down as facts,
   and hands the facts back. The app checks them and works out the answer itself.
   Bindings: AI (Workers AI). Optional: LIMITER (rate limit). Nothing is stored or logged. */
const SITE = "https://svdgamerz12-alt123.github.io";
const PROMPT_AT = SITE + "/geometry-studio/worker/prompt.txt"; // kept in the app's own repository
const MODEL = "@cf/google/gemma-4-26b-a4b-it";
const recent = new Map(); // a small brake when no rate limit binding is set up

function reply(body, status, origin) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json", "access-control-allow-origin": origin, "vary": "Origin", "cache-control": "no-store" }
  });
}
async function allowed(env, ip) {
  if (env.LIMITER) return (await env.LIMITER.limit({ key: ip })).success;
  const now = Date.now(), list = (recent.get(ip) || []).filter(t => now - t < 60000);
  if (list.length >= 6) return false;
  list.push(now);
  if (recent.size > 5000) recent.clear();
  recent.set(ip, list);
  return true;
}
/* the model's reply, cut down to the fields the app reads */
function tidy(text) {
  const from = text.indexOf("{"), to = text.lastIndexOf("}");
  if (from < 0 || to <= from) return null;
  let d;
  try { d = JSON.parse(text.slice(from, to + 1)); } catch (e) { return null; }
  if (!d || typeof d !== "object" || !["ok", "wrong", "unsupported"].includes(d.status)) return null;
  return {
    status: d.status,
    reason: String(d.reason || "").slice(0, 200),
    question: String(d.question || "").slice(0, 2000),
    points: Array.isArray(d.points) ? d.points.slice(0, 20) : [],
    facts: Array.isArray(d.facts) ? d.facts.slice(0, 60) : [],
    find: Array.isArray(d.find) ? d.find.slice(0, 4) : [],
    answers: Array.isArray(d.answers) ? d.answers.slice(0, 4) : [],
    from_figure: Array.isArray(d.from_figure) ? d.from_figure.slice(0, 60) : []
  };
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get("origin") || "";
    if (origin !== SITE) return new Response("Not allowed", { status: 403 });
    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: { "access-control-allow-origin": SITE, "access-control-allow-methods": "POST", "access-control-allow-headers": "content-type", "access-control-max-age": "86400", "vary": "Origin" } });
    if (request.method !== "POST") return reply({ ok: false, error: "method" }, 405, SITE);
    if (+(request.headers.get("content-length") || 0) > 1600000) return reply({ ok: false, error: "large" }, 413, SITE);
    if (!await allowed(env, request.headers.get("cf-connecting-ip") || "?")) return reply({ ok: false, error: "rate" }, 429, SITE);
    let body;
    try { body = await request.json(); } catch (e) { return reply({ ok: false, error: "bad" }, 400, SITE); }
    const question = String(body.question || "").trim().slice(0, 1500);
    const image = typeof body.image === "string" && /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(body.image) && body.image.length < 1500000 ? body.image : null;
    if (!question && !image) return reply({ ok: false, error: "bad" }, 400, SITE);

    let prompt;
    try {
      const got = await fetch(PROMPT_AT, { cf: { cacheTtl: 300, cacheEverything: true } });
      if (got.ok) prompt = await got.text();
    } catch (e) { /* told below */ }
    if (!prompt) return reply({ ok: false, error: "busy" }, 503, SITE);

    const words = question ? `Question:\n${question}` : "Read the question in the picture.";
    const note = image && question ? "\nThe picture shows the question (and perhaps its figure, or other questions). Solve only the question typed above." : "";
    const content = image ? [{ type: "text", text: words + note }, { type: "image_url", image_url: { url: image } }] : words;
    let out;
    try {
      out = await env.AI.run(MODEL, {
        messages: [{ role: "system", content: prompt }, { role: "user", content }],
        max_completion_tokens: 6000,
        temperature: body.attempt > 1 ? 0.4 : 0,
        response_format: { type: "json_object" }
      });
    } catch (e) {
      const why = String(e && e.message || e);
      return reply({ ok: false, error: /allocation|neurons|4006/i.test(why) ? "daily" : "busy" }, 503, SITE);
    }
    const text = out && out.choices && out.choices[0] && out.choices[0].message ? out.choices[0].message.content : out && out.response;
    const data = tidy(typeof text === "string" ? text : JSON.stringify(text || ""));
    if (!data) return reply({ ok: false, error: "unread" }, 502, SITE);
    data.photo = !!image;
    return reply({ ok: true, data }, 200, SITE);
  }
};
