/* Dropdown lists drawn the iPhone way on every device. iPhones and iPads keep their own,
   which already looks like this; Android phones and computers get this one instead of theirs.
   The <select> stays in the page and keeps the value, so the rest of the app does not change. */
(function () {
"use strict";
const apple = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
if (apple || !window.HTMLDialogElement || !HTMLDialogElement.prototype.showModal) return;
document.documentElement.classList.add("menus");

let box = null, list = null, from = null, pressed = null;
const select = e => e.target && e.target.tagName === "SELECT" && !e.target.disabled && !e.target.multiple ? e.target : null;

function close() {
  if (!box) return;
  const was = box, field = from;
  box = list = from = null;
  was.close(); was.remove();
  if (field.isConnected) field.focus({ preventScroll: true });
}
function choose(value) {
  const field = from, changed = field.value !== value;
  close();
  if (!changed) return;
  field.value = value;
  field.dispatchEvent(new Event("input", { bubbles: true }));
  field.dispatchEvent(new Event("change", { bubbles: true }));
}
function item(option) {
  const b = document.createElement("button");
  b.type = "button"; b.className = "pick-item"; b.textContent = option.text; b.disabled = option.disabled;
  b.setAttribute("role", "option"); b.setAttribute("aria-selected", option.selected);
  b.onclick = () => choose(option.value);
  list.append(b);
}
/* over the field it came from, opening upwards near the bottom of the screen */
function place() {
  const field = from.getBoundingClientRect(), wide = document.documentElement.clientWidth, tall = window.innerHeight;
  box.style.width = ""; box.style.maxHeight = "";
  box.style.minWidth = Math.min(Math.max(field.width * 0.8, 180), wide - 24) + "px";
  box.style.maxWidth = Math.min(Math.max(field.width, 320), wide - 24) + "px";
  box.style.maxHeight = Math.round(Math.min(tall * 0.66, tall - 24)) + "px";
  const w = box.offsetWidth, h = box.offsetHeight;
  const left = Math.max(12, Math.min(wide - w - 12, field.left + (field.width - w) / 2));
  const down = field.top - 6 + h <= tall - 12;
  const top = Math.max(12, Math.min(tall - h - 12, down ? field.top - 6 : field.bottom + 6 - h));
  box.style.left = left + "px"; box.style.top = top + "px";
  box.style.transformOrigin = `${field.left + field.width / 2 - left}px ${down ? "top" : "bottom"}`;
}
function open(field) {
  close();
  from = field;
  box = document.createElement("dialog"); box.className = "pick";
  list = document.createElement("div"); list.className = "pick-list"; list.setAttribute("role", "listbox");
  const named = field.getAttribute("aria-label") || (field.labels && field.labels[0] && field.labels[0].firstElementChild);
  list.setAttribute("aria-label", named && named.textContent !== undefined ? named.textContent : named || "");
  for (const child of field.children) {
    if (child.tagName !== "OPTGROUP") { item(child); continue; }
    const head = document.createElement("p"); head.className = "pick-head"; head.textContent = child.label; list.append(head);
    [...child.children].forEach(item);
  }
  box.append(list);
  (document.fullscreenElement || document.body).append(box);
  /* the Back button of an Android phone and the Esc key close it */
  box.addEventListener("cancel", e => { e.preventDefault(); close(); });
  box.addEventListener("click", e => { if (e.target === box) close(); });
  /* the page behind stays where it is */
  const hold = e => { if (e.target === box || list.scrollHeight <= list.clientHeight + 1) e.preventDefault(); };
  box.addEventListener("touchmove", hold, { passive: false }); box.addEventListener("wheel", hold, { passive: false });
  box.showModal();
  place();
  const now = list.querySelector('[aria-selected="true"]');
  if (now) { list.scrollTop = now.offsetTop - (list.clientHeight - now.offsetHeight) / 2; now.focus({ preventScroll: true }); }
}

/* stopping the press stops the phone's own list from opening */
document.addEventListener("mousedown", e => {
  pressed = select(e);
  if (pressed && e.button === 0) { e.preventDefault(); pressed.focus({ preventScroll: true }); }
}, true);
/* opened only by a tap on the field itself; a tap on its name does nothing, as before */
document.addEventListener("click", e => {
  const field = select(e);
  if (field && field === pressed) { e.preventDefault(); open(field); }
  pressed = null;
}, true);
document.addEventListener("keydown", e => {
  const field = select(e);
  if (field && ["Enter", " ", "ArrowDown", "ArrowUp"].includes(e.key)) { e.preventDefault(); e.stopPropagation(); open(field); return; }
  if (!box || !["ArrowDown", "ArrowUp", "Home", "End"].includes(e.key)) return;
  e.preventDefault(); e.stopPropagation();
  const items = [...list.querySelectorAll(".pick-item:not(:disabled)")], at = items.indexOf(document.activeElement);
  const to = e.key === "Home" ? 0 : e.key === "End" ? items.length - 1 : at + (e.key === "ArrowDown" ? 1 : -1);
  if (items[to]) items[to].focus();
}, true);
window.addEventListener("resize", () => { if (box) place(); });
})();

/* Full screen. On phones and tablets the page only covers itself, because the browser's own full
   screen puts a notice on top of the buttons there. The back gesture closes it. */
window.FullScreen = (() => {
  let shut = null;
  const marked = () => !!(history.state && history.state.full);
  if (marked()) history.replaceState(null, ""); // the page was reloaded while in full screen
  addEventListener("popstate", () => { const close = shut; shut = null; if (close) close(); });
  return {
    enter(el, close) {
      if (matchMedia("(pointer: coarse)").matches) { shut = close; if (!marked()) history.pushState({ full: true }, ""); }
      else if (el.requestFullscreen) el.requestFullscreen().catch(() => {});
    },
    leave(el) {
      if (shut) { shut = null; if (marked()) history.back(); }
      else if (document.fullscreenElement === el) document.exitFullscreen().catch(() => {});
    },
  };
})();
