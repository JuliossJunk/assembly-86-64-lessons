const $ = (id) => document.getElementById(id);
const esc = (s) =>
  String(s).replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
let saved = readProgress();
let idx = Math.max(
    0,
    lessons.findIndex((l) => l.id === saved.lesson),
  ),
  mode = "example",
  vm = null,
  vmSource = "",
  err = "",
  selected = 0;
const store = () => {
  try {
    if (storageBlocked) throw Error();
    persistProgress(saved);
    $("storage").textContent =
      (migrationVerified
        ? "Прогресс перенесён. Старая копия сохранена. "
        : "") +
      "Сохранено в этом браузере · " +
      new Date().toLocaleTimeString("ru-RU");
    $("warn").hidden = true;
  } catch (e) {
    $("warn").hidden = false;
    $("warn").textContent = storageBlocked
      ? "Не удалось прочитать прогресс. Автосохранение приостановлено. Исходная запись сохранена."
      : "Браузер не сохраняет данные. Скачай прогресс в меню.";
  }
};
function saveAll() {
  if (busy || !live) return;
  const blocks = [...$("content").children],
    y = window.scrollY;
  let part = 0;
  blocks.forEach((v, j) => {
    if (v.getBoundingClientRect().top <= 12) part = j;
  });
  const el = blocks[part],
    top = el.getBoundingClientRect().top;
  Object.assign(current(), {
    part,
    ratio: -top / Math.max(1, el.offsetHeight),
    y,
    mode,
    selected,
    steps: vm && !err && vmSource === $("code").value ? vm.steps : 0,
    editor: $("code").scrollTop,
    at: Date.now(),
    open: [...document.querySelectorAll("#content details")].map((e) => e.open),
  });
  saved.lesson = lessons[idx].id;
  store();
}
function current() {
  return (saved.places[lessons[idx].id] ??= {});
}
function restorePosition() {
  const p = current(),
    el = $("content").children[p.part];
  if (Array.isArray(p.open))
    document
      .querySelectorAll("#content details")
      .forEach((v, j) => (v.open = !!p.open[j]));
  if (p.y > 0 && el)
    window.scrollTo(
      0,
      window.scrollY +
        el.getBoundingClientRect().top +
        p.ratio * el.offsetHeight,
    );
  else window.scrollTo(0, 0);
  $("code").scrollTop = p.editor || 0;
}
function meter() {
  $("nextWork").textContent = "К незавершённой проверке";
  let n = lessons.filter((_, i) => complete(i)).length,
    hits = 0;
  lessons.forEach((l, i) => {
    hits += +!!saved.pass[lessons[i].id];
    l.quiz.forEach(
      (q, j) => (hits += +(saved.quiz[lessons[i].id + "-" + j] === q.answer)),
    );
  });
  const total = lessons.reduce((n, l) => n + 1 + l.quiz.length, 0);
  $("progressText").textContent =
    n +
    " из " +
    lessons.length +
    " уроков · " +
    hits +
    " из " +
    total +
    " проверок";
  $("progressBar").style.width = (100 * hits) / total + "%";
  const p = current();
  $("place").textContent =
    "Урок " +
    (idx + 1) +
    " · " +
    (mode === "task" ? "Задание" : "Пример") +
    (p.steps ? " · шаг " + p.steps : "");
}
function setup() {
  history.scrollRestoration = "manual";
  window.addEventListener(
    "scroll",
    () => {
      clearTimeout(scroller);
      scroller = setTimeout(saveAll, 180);
    },
    { passive: true },
  );
  window.addEventListener("pagehide", saveAll);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      halt();
      saveAll();
    }
  });
  document.addEventListener("click", (e) => {
    if (e.target.closest("#content")) setTimeout(saveAll, 0);
  });
  $("codeStop").onclick = () => {
    saveAll();
    $("labIntro").scrollIntoView();
  };
  $("nextWork").onclick = () => {
    halt();
    let i = Array.from(
      { length: lessons.length },
      (_, j) => (idx + j) % lessons.length,
    ).find((t) => !complete(t));
    if (i === undefined) {
      $("nextWork").textContent =
        "Все " + lessons.length + " уроков пройдены ✓";
      return;
    }
    if (i !== idx) load(i);

    if (!saved.pass[lessons[i].id]) {
      if (mode !== "task") switchMode("task");
      document.querySelector(".lab").scrollIntoView();
    } else document.querySelector(".quiz").scrollIntoView();
    saveAll();
  };
  $("backup").onclick = () => {
    saveAll();
    let b = document.createElement("a");
    b.href = URL.createObjectURL(
      new Blob([JSON.stringify({ course: "assembly-ru", state: saved })], {
        type: "application/json",
      }),
    );
    b.download =
      "Assembly-progress-" + new Date().toISOString().slice(0, 10) + ".json";
    b.click();
    setTimeout(() => URL.revokeObjectURL(b.href), 3000);
  };
  $("importFile").onchange = async (e) => {
    try {
      const file = e.target.files[0];
      if (!file) return;
      if (file.size > 8000000) throw Error();
      const { course, state } = JSON.parse(await file.text());
      if (course !== "assembly-ru") throw Error();
      const c = decodeProgress(state);
      if (!confirm("Заменить текущий прогресс данными из копии?")) return;
      live = false;
      if ($("amd").open) $("amd").close();
      saved = c;
      storageBlocked = false;
      store();
      load(lessons.findIndex((l) => l.id === c.lesson));
      if (saved.amd) openAMD();
    } catch {
      alert("Не удалось прочитать копию прогресса этого учебника.");
    } finally {
      e.target.value = "";
    }
  };
}
