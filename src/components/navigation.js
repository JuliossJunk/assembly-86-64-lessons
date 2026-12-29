function renderNav() {
  let count = lessons.filter((l, i) => complete(i)).length;
  $("progressBar").style.width = (count / lessons.length) * 100 + "%";
  $("progressText").textContent =
    count + " из " + lessons.length + " уроков завершено";
  let last = "",
    html = "";
  lessons.forEach((l, i) => {
    if (l.part !== last) {
      last = l.part;
      html += '<div class="group">' + l.part + "</div>";
    }
    html +=
      '<button class="nav ' +
      (idx === i ? "active" : "") +
      '" data-lesson="' +
      i +
      '"><span class="num">' +
      String(i + 1).padStart(2, "0") +
      "</span><span>" +
      esc(l.title) +
      "</span>" +
      (complete(i) ? '<span class="done">✓</span>' : "") +
      "</button>";
  });
  $("nav").innerHTML = html;
  document
    .querySelectorAll("[data-lesson]")
    .forEach((b) => (b.onclick = () => load(Number(b.dataset.lesson))));
}
function setupDrawer() {
  const root = document.documentElement,
    panel = $("side"),
    trigger = $("menu"),
    close = $("hideNav"),
    shade = $("shade"),
    main = document.querySelector("main");
  const narrow = matchMedia("(max-width:960px)"),
    key = "assembly-nav-collapsed";
  let collapsed = true,
    start = null;
  try {
    collapsed = localStorage.getItem(key) !== "0";
  } catch {}
  function display(open, moveFocus = false) {
    root.classList.toggle("navHidden", !open);
    panel.inert = !open;
    main.inert = open;
    shade.hidden = !open;
    trigger.hidden = open;
    trigger.setAttribute("aria-expanded", String(open));
    if (open) {
      panel.setAttribute("role", "dialog");
      panel.setAttribute("aria-modal", "true");
    } else {
      panel.removeAttribute("role");
      panel.removeAttribute("aria-modal");
    }
    if (moveFocus) (open ? close : trigger).focus({ preventScroll: true });
  }
  function toggle(open) {
    if (!narrow.matches) {
      collapsed = !open;
      try {
        localStorage.setItem(key, collapsed ? "1" : "0");
      } catch {}
    }
    display(open, true);
  }
  panel.addEventListener(
    "scroll",
    () => panel.classList.toggle("scrolled", panel.scrollTop > 0),
    { passive: true },
  );
  trigger.onclick = () => toggle(true);
  shade.onclick = close.onclick = () => toggle(false);
  panel.addEventListener(
    "click",
    (e) => {
      if (e.target.closest("[data-lesson],#codeStop,#nextWork")) toggle(false);
    },
    true,
  );
  document.addEventListener("keydown", (e) => {
    if (
      e.key !== "Escape" ||
      e.defaultPrevented ||
      panel.inert ||
      document.querySelector("dialog[open],#termCard:not([hidden])")
    )
      return;
    toggle(false);
  });
  panel.addEventListener(
    "touchstart",
    (e) => {
      start = e.touches.length === 1 ? e.touches[0] : null;
    },
    { passive: true },
  );
  panel.addEventListener(
    "touchend",
    (e) => {
      const t = e.changedTouches[0];
      if (
        start &&
        start.clientX - t.clientX > 72 &&
        Math.abs(t.clientY - start.clientY) < 38
      )
        toggle(false);
      start = null;
    },
    { passive: true },
  );
  function sync() {
    display(!narrow.matches && !collapsed);
  }
  sync();
  narrow.addEventListener("change", sync);
  requestAnimationFrame(() =>
    requestAnimationFrame(() => root.classList.add("navReady")),
  );
}

$("courseReset").onclick = () => {
  if (confirm("Удалить сохранённые ответы, код заданий и прогресс?")) {
    live = false;
    saved = emptyProgress();
    storageBlocked = false;
    store();
    $("nextWork").textContent = "К незавершённой проверке";
    load(0);
  }
};
