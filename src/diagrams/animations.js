function typeBrief(el) {
  const value = el.textContent;
  if (!value.trim() || matchMedia("(prefers-reduced-motion: reduce)").matches)
    return;
  const span = document.createElement("span");
  span.className = "typed";
  span.textContent = value;
  const count = Array.from(value.trimEnd()).length;
  span.style.setProperty("--chars", count);
  span.style.setProperty("--end", count + "ch");
  span.style.setProperty("--speed", Math.min(800, 46 * count) + "ms");
  el.replaceChildren(span);
}
let busy = true,
  live = false,
  timer,
  scroller,
  amdTimer,
  stepTimer;
function halt() {
  if ($("board")) $("board").classList.remove("moving");
  if ($("dies")) $("dies").querySelector("svg")?.pauseAnimations?.();
  clearTimeout(timer);
  clearTimeout(amdTimer);
  clearTimeout(stepTimer);
  if ($("auto")) $("auto").textContent = "▶ По шагам";
  if ($("play")) $("play").textContent = "▶ Анимация";
  $("aplay").textContent = "▶ Показать путь";
}
