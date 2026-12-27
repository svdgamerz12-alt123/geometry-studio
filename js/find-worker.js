/* Runs js/find.js beside the page, so that looking for the student's drawing never holds up the camera picture. */
importScripts("find.js");
onmessage = e => {
  let a = null;
  try { a = e.data.o.want ? self.Find.triangle(e.data.I, e.data.o) : self.Find.look(e.data.I, e.data.o); } catch (err) { a = null; } // nothing found; the next picture is tried
  postMessage({ id: e.data.id, a }); // the number tells which question this answers
};
