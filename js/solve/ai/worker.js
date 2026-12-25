/* The figure is built away from the page, so the app stays smooth while it works. */
importScripts("engine.js");
onmessage = e => {
  try { postMessage({ result: self.AIEngine.solve(e.data.f, { ms: 25000 }) }); }
  catch (err) { postMessage({ result: { ok: false, why: "error" } }); }
};
