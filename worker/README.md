# The AI reader (Beta)

A small Cloudflare Worker. The app sends it a question (and its photo, if there is one). A model
(Gemma 4, on Workers AI) writes the question down as facts, and the app itself checks those facts,
draws the figure and works out the answer. The Worker stores and logs nothing.

It runs on Cloudflare's free plan (10,000 neurons a day, shared by everyone who uses the app).

Deploy with `npx wrangler deploy` from this folder, then put the Worker's address in `js/solve/ai/client.js`.
The wording given to the model is `prompt.txt`, read from the published app, so it can be improved
without deploying again.
