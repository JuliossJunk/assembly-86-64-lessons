function installGlossary() {
  const entries = new Map();
  function add(name, full, meaning) {
    entries.set(name.toLowerCase(), { name, full, meaning });
  }
  for (const entry of glossaryData) add(...entry);
  for (const [r, [root, width, offset]] of Object.entries(A)) {
    const key = r.toUpperCase(),
      base = root.toUpperCase();
    const info = {
      RAX: "Аккумулятор. После div rcx содержит частное.",
      RBX: "Базовый регистр. В наших примерах часто хранит сумму.",
      RCX: "Счётчик. В примерах хранит число оставшихся повторений.",
      RDX: "Регистр данных. После div rcx содержит остаток.",
      RSP: "Указатель стека. Хранит адрес его вершины.",
      RBP: "Может хранить адрес начала кадра функции в стеке.",
      RSI: "В примерах указывает на очередной элемент массива или начало текста.",
      RDI: "По правилам System V сюда обычно передают первый целочисленный аргумент функции.",
    };
    add(
      key,
      width === 64
        ? "64-битный регистр общего назначения"
        : width + " бит регистра " + base,
      width === 64
        ? info[base] ||
            "Один из дополнительных регистров x86-64. Может хранить число или адрес."
        : "Занимает биты " +
            offset +
            "…" +
            (offset + width - 1) +
            " регистра " +
            base +
            ". " +
            (width === 32
              ? "Запись обнуляет верхние 32 бита " + base + "."
              : "Запись сохраняет остальные биты " + base + "."),
    );
  }
  const list = [...entries.values()].sort((a, b) =>
    a.name.localeCompare(b.name, "ru", { numeric: true }),
  );
  const alias = Object.create(null);
  for (const row of [
    "регистр регистра регистру регистром регистре регистры регистров регистрах",
    "операнд операнды операндов операнда",
    "кэш кэша кэше кэшем кэши кэшей",
    "флаг флаги флага флагов флагами флагах",
    "стек стека стеке",
    "буфер буфера буфере",
    "такт такта тактов такты",
    "чиплет чиплета чиплетов чиплеты",
    "указатель указателя указателе",
    "ядро ядра ядре ядром ядер ядрам",
    "поток потока потоки потоков",
    "метка метки метку метке",
    "директива директивы",
    "конвейер конвейера",
  ]) {
    let [k, ...rest] = row.split(" ");
    for (const w of rest) alias[w] = k;
  }
  const keys = [...entries.keys(), ...Object.keys(alias)].sort(
    (a, b) => b.length - a.length,
  );
  const rx = new RegExp(
    "(?<![а-яёa-z0-9_])(" + keys.join("|") + ")(?![а-яёa-z0-9_])",
    "giu",
  );
  const card = $("termCard"),
    index = $("lexicon"),
    find = $("termSearch");
  function annotate(n) {
    if (
      n.parentElement
        ?.closest("pre")
        ?.previousElementSibling?.classList.contains("python")
    )
      return;
    if (
      !n.parentElement ||
      n.parentElement.matches(".bit") ||
      n.parentElement.closest(
        "script,style,textarea,input,option,.gloss,#lexicon,#termCard,#terminal,.memory,#stack,.console,select,#results,pre.python",
      )
    )
      return;
    let s = n.data,
      last = 0,
      f = document.createDocumentFragment(),
      svg = n.parentElement.closest("svg");
    for (const m of s.matchAll(rx)) {
      const word = m[0],
        entry = entries.get(alias[word.toLowerCase()] || word.toLowerCase());
      if (
        (word.length === 1 &&
          !svg &&
          !(
            lessons[idx].id === "loops" &&
            n.parentElement.closest("#hardware") &&
            s.includes("В — выборка")
          )) ||
        word === "Test" ||
        (word === "DD" && n.parentElement.closest("#board")) ||
        (word === "test" && n.parentElement.closest("a")) ||
        (word === "DD" && n.parentElement.closest("svg")) ||
        (["or", "and", "not"].includes(word) &&
          n.parentElement.closest(".rw-codegrid")) ||
        word === "ос"
      )
        continue;
      if (svg && !n.parentElement.closest("text")) continue;
      const el = svg
        ? document.createElementNS("http://www.w3.org/2000/svg", "tspan")
        : document.createElement("span");
      el.setAttribute("class", "gloss");
      el.dataset.key = entry.name;
      el.textContent = word;
      if (!n.parentElement.closest("button,a,summary,label")) el.tabIndex = 0;
      el.setAttribute(
        "aria-label",
        word + " — " + entry.full + ". " + entry.meaning,
      );
      f.append(s.slice(last, m.index), el);
      last = m.index + word.length;
    }
    if (last) {
      f.append(s.slice(last));
      n.replaceWith(f);
    }
  }
  function mark(node) {
    if (node.nodeType === 3) {
      annotate(node);
      return;
    }
    if (
      node.nodeType !== 1 ||
      node.closest(".gloss,#lexicon,#termCard,script,style,textarea")
    )
      return;
    const w = document.createTreeWalker(node, NodeFilter.SHOW_TEXT),
      all = [];
    while (w.nextNode()) all.push(w.currentNode);
    all.forEach(annotate);
  }
  let anchor = null,
    delay,
    hideDelay;
  function close() {
    clearTimeout(hideDelay);
    clearTimeout(delay);
    card.hidden = true;
    anchor = null;
  }
  function show(el, word, x, y) {
    const item = entries.get(alias[word.toLowerCase()] || word.toLowerCase());
    if (!item || !el.isConnected) return;
    clearTimeout(delay);
    clearTimeout(hideDelay);
    anchor = el;
    const host = el.closest("dialog") || document.body;
    if (card.parentElement !== host) host.append(card);
    card.innerHTML =
      "<b>" +
      esc(item.name) +
      "</b><strong>" +
      esc(item.full) +
      "</strong><div>" +
      esc(item.meaning) +
      "</div>";
    card.hidden = false;
    const r = el.getBoundingClientRect(),
      width = card.offsetWidth,
      h = card.offsetHeight;
    const left = Math.max(
      8,
      Math.min(
        innerWidth - width - 8,
        (x ?? (r.left + r.right) / 2) - width / 2,
      ),
    );
    const bottom = (y ?? r.bottom) + 10,
      above = (y ?? r.top) - 10 - h;
    card.style.left = left + "px";
    card.style.top =
      Math.max(
        6,
        Math.min(
          innerHeight - h - 6,
          bottom + h > innerHeight - 6 ? above : bottom,
        ),
      ) + "px";
  }
  function target(e) {
    return (
      e.target.closest?.(".gloss") ||
      e.target.closest?.("button,summary,a")?.querySelector(".gloss")
    );
  }
  function leave() {
    clearTimeout(delay);
    clearTimeout(hideDelay);
    hideDelay = setTimeout(close, 180);
  }
  document.addEventListener("pointerover", (e) => {
    if (e.pointerType === "touch") return;
    if (card.contains(e.target)) {
      clearTimeout(hideDelay);
      return;
    }
    const el = target(e);
    if (!el) return;
    clearTimeout(delay);
    delay = setTimeout(() => show(el, el.dataset.key), 150);
  });
  document.addEventListener("pointerout", (e) => {
    if (e.pointerType !== "touch" && (target(e) || card.contains(e.target)))
      leave();
  });
  document.addEventListener("focusin", (e) => {
    const el = target(e);
    if (el) show(el, el.dataset.key);
    else close();
  });
  document.addEventListener("focusout", leave);
  document.addEventListener("click", (e) => {
    let el = target(e);
    if (el && !el.closest("a,button,summary")) show(el, el.dataset.key);
    else if (!card.contains(e.target) && e.target.id !== "code") close();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !card.hidden) {
      e.preventDefault();
      close();
    }
  });
  document.addEventListener(
    "scroll",
    (e) => {
      if (e.target !== card) close();
    },
    true,
  );
  window.addEventListener("resize", close);
  const ctx = document.createElement("canvas").getContext("2d");
  function editor(e) {
    const t = e.target;
    if (t.id !== "code") return;
    clearTimeout(delay);
    const css = getComputedStyle(t),
      r = t.getBoundingClientRect();
    ctx.font = css.fontSize + " " + css.fontFamily;
    let line = Math.floor(
      (e.clientY - r.top + t.scrollTop - parseFloat(css.paddingTop)) /
        parseFloat(css.lineHeight),
    );
    const col = Math.floor(
      (e.clientX - r.left + t.scrollLeft - parseFloat(css.paddingLeft)) /
        ctx.measureText("M").width,
    );
    let pos = 0,
      txt = (t.value.split("\n")[line] || "").replace(/\t/g, (_, j) => {
        let n = 4 - ((j + pos) % 4);
        pos += n - 1;
        return " ".repeat(n);
      });
    let m = [...txt.matchAll(rx)].find(
      (v) => v.index <= col && col < v.index + v[0].length,
    );
    if (!m || m[0].length === 1) {
      close();
      return;
    }
    delay = setTimeout(
      () => show(t, m[0], e.clientX, e.clientY + 5),
      e.type === "click" ? 0 : 260,
    );
  }
  document.addEventListener("pointermove", editor);
  document.addEventListener("click", editor);
  document.addEventListener("pointerout", (e) => {
    if (e.target.id === "code") leave();
  });
  document.addEventListener("input", (e) => {
    if (e.target.id === "code") close();
  });
  function filter() {
    const raw = find.value.toLowerCase().trim(),
      q = alias[raw] || raw;
    const rows = list.filter((x) =>
      [x.name, x.full, x.meaning].join(" ").toLowerCase().includes(q),
    );
    rows.sort(
      (a, b) =>
        Number(b.name.toLowerCase().startsWith(q)) -
        Number(a.name.toLowerCase().startsWith(q)),
    );
    $("termCount").textContent = rows.length + " из " + list.length;
    $("termList").innerHTML =
      rows
        .map(
          (x) =>
            "<article><b>" +
            esc(x.name) +
            "</b> · " +
            esc(x.full) +
            "<div>" +
            esc(x.meaning) +
            "</div></article>",
        )
        .join("") || "Попробуй другое слово.";
    $("termList").scrollTop = 0;
  }
  find.oninput = filter;
  function open() {
    close();
    halt();
    find.value = "";
    filter();
    index.showModal();
    find.focus();
  }
  $("termOpen").onclick = open;
  $("termClose").onclick = () => index.close();
  $("amdTerms").onclick = open;
  mark(document.body);
  new MutationObserver((records) => {
    for (const r of records)
      for (const n of r.addedNodes) if (n.isConnected) mark(n);
    if (anchor && !anchor.isConnected) close();
  }).observe(document.body, { childList: true, subtree: true });
}
