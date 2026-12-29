function renderReal(i) {
  const w = realWorld[i];
  if (!w) return "";
  return (
    '<section class="card real-world"><h2>Где это применяется</h2><p class="rw-title">' +
    esc(w.title) +
    '</p><div class="rw-grid">' +
    w.examples
      .map(
        (e, j) =>
          '<article class="rw-case"><h3>' +
          esc(e[0]) +
          "</h3><p>" +
          esc(e[1]) +
          "</p></article>",
      )
      .join("") +
    '</div><h3>Одна идея, два языка</h3><div class="rw-codegrid"><div><div class="rw-codehead python">Python</div><pre>' +
    esc(w.py) +
    '</pre></div><div><div class="rw-codehead asm">Assembly · NASM</div><pre>' +
    esc(w.asm) +
    '</pre></div></div><p class="note">Это иллюстративные фрагменты: в них могут использоваться уже подготовленные регистры или данные. Полную программу запускай в лаборатории.</p><p>' +
    esc(w.bridge) +
    '</p><div class="rw-fact"><span class="rw-fact-icon" aria-hidden="true">✦</span><div><b>Интересный факт</b><p>' +
    esc(w.fact) +
    "</p></div></div></section>"
  );
}

function lessonLink(l) {
  return (
    '<a href="' +
    l.source +
    '" target="_blank" rel="noopener">Соответствующий урок ASM Editor ↗</a>'
  );
}
function load(i) {
  halt();
  clearTimeout(scroller);
  if (live) saveAll();
  busy = true;
  idx = i;
  saved.lesson = lessons[i].id;
  store();
  mode = "example";
  vm = null;
  vmSource = "";
  selected = 0;
  err = "";
  let l = lessons[i];
  $("crumb").textContent =
    l.part + " / Урок " + (i + 1) + " из " + lessons.length;
  $("content").innerHTML =
    '<section class="hero"><div><div class="kicker">УРОК ' +
    String(i + 1).padStart(2, "0") +
    " · " +
    esc(l.time) +
    "</div><h1>" +
    esc(l.title) +
    "</h1><p>" +
    esc(l.lead) +
    "</p></div>" +
    skyline +
    "</section>" +
    '<section class="card"><p class="note">Наведи курсор на подчёркнутое слово или коснись его. В редакторе наведи курсор на команду или регистр. Весь словарь доступен в меню.</p><h2>Понимаем идею</h2>' +
    l.body +
    l.diagram +
    (l.id === "bits" ? '<div class="callout" id="bitLab"></div>' : "") +
    (l.id === "introduction"
      ? "<h3>Как учиться</h3><p>В каждом уроке есть схема «Как устроен компьютер». Попробуй предсказать результат перед нажатием каждой кнопки. Затем закрой ответ и объясни своими словами, что изменилось. На следующий день повтори опыт без подсказок. Читай объяснение, запускай демонстрацию по одной инструкции, затем решай задачу и проходи два вопроса. В меню сохраняется прогресс. Для занятий достаточно 15–40 минут. Не спеши: главное — понимать каждую команду.</p>"
      : "") +
    "</section>" +
    '<section class="card" id="hardware"></section>' +
    renderReal(i) +
    '<section class="card"><h2>Словарь урока</h2><table class="term"><tr><th>Термин</th><th>Что означает</th></tr>' +
    l.terms
      .map(
        ([a, b]) => "<tr><td>" + esc(a) + "</td><td>" + esc(b) + "</td></tr>",
      )
      .join("") +
    "</table></section>" +
    '<section class="card lab"><div class="lab-head"><h2>Лаборатория</h2><p id="labIntro"></p><div class="btns"><button class="btn primary" id="exampleBtn">Демонстрация</button><button class="btn" id="taskBtn">Моё задание</button><button class="btn" id="restoreBtn">Вернуть исходный код</button></div><div class="btns"><button class="btn primary" id="runBtn">▶ Запустить</button><button class="btn" id="auto">▶ По шагам</button><button class="btn" id="stepBtn">↦ Шаг</button><button class="btn" id="resetBtn">↺ Сброс</button><button class="btn test" id="testBtn">✓ Проверить задание</button></div><div id="inputWrap" style="margin-top:8px"></div></div>' +
    '<div class="workspace"><div class="edit-area"><div class="editor-title"><span>main.asm</span><span>NASM · учебный режим</span></div><label for="code" style="position:absolute;left:-10000px">Исходный код</label><textarea class="code" spellcheck="false" id="code"></textarea></div><div class="state"><div id="status" class="status"></div><div class="reggrid" id="regs"></div><div class="flags" id="flags"></div><h4>Память · little endian</h4><div class="memory" id="memory"></div><h4>Стек</h4><div class="memory" id="stack"></div><h4>Терминал</h4><div class="console" id="terminal"></div></div></div>' +
    '<div class="results" id="results"></div></section>' +
    '<section class="card"><h2>Самостоятельное задание</h2><p>' +
    esc(l.task) +
    '</p><p class="note">Нажми «Моё задание», напиши код и «Проверить задание». Каждый тест запускает новый экземпляр программы с указанными входными регистрами.</p><table class="term"><tr><th>Тест</th><th>Вход</th><th>Ожидается</th></tr>' +
    l.tests
      .map(
        (test) =>
          "<tr>" +
          testdesc(test)
            .map((a) => "<td>" + esc(a) + "</td>")
            .join("") +
          "</tr>",
      )
      .join("") +
    '</table><details style="margin-top:14px"><summary>Подсмотреть решение</summary><pre>' +
    esc(l.solution) +
    '</pre><button class="btn" id="solutionBtn">Вставить решение в задание</button></details></section>' +
    '<section class="card quiz"><h2>Самопроверка теории</h2><p class="note">Выбери ответ — объяснение появится сразу. Ошибку можно исправить.</p><div id="quiz"></div></section>' +
    '<section class="card sources"><b>Справочники и границы симулятора</b><p><a href="https://www.intel.com/content/www/us/en/developer/articles/technical/intel-sdm.html">Intel SDM · инструкции</a> · <a href="https://cdrdv2-public.intel.com/671488/248966-Software-Optimization-Manual-V1-048.pdf">Intel · устройство ядра</a> · <a href="https://www.nasm.us/doc/nasm03.html">NASM</a> · <a href="https://gitlab.com/x86-psABIs/x86-64-ABI">System V AMD64 ABI</a> · <a href="https://docs.kernel.org/next/mm/page_tables.html">Страницы памяти</a> · <a href="https://man7.org/linux/man-pages/man2/syscall.2.html">syscall</a> · <a href="https://man7.org/linux/man-pages/man2/write.2.html">write</a></p><b>Курс ASM Editor</b><p>' +
    lessonLink(l) +
    ' · <a href="' +
    B +
    '" target="_blank" rel="noopener">Основы ASM</a> · <a href="' +
    X +
    '" target="_blank" rel="noopener">x86-64</a> · <a href="https://github.com/Specy/asm-editor" target="_blank" rel="noopener">GitHub</a></p><p>Этот файл — независимый учебный ресурс, не копия ASM Editor. Встроенный интерпретатор исполняет учебное подмножество NASM x86-64 (MOV, LEA, арифметика, биты, CMP, переходы, стек, CALL/RET, DIV/IDIV, write/exit). Он не генерирует настоящий ELF или машинные байты, не поддерживает все формы инструкций, сегменты, SSE/AVX/x87, аппаратные устройства, полноценные Linux syscall или точную модель RIP/RFLAGS. Адреса учебные. Тренажёр не проверяет все ограничения кодировки и не различает регистр букв в метках. В NASM регистр букв в метках важен. Символ ? означает, что значение флага не определено. Данные на входе заданий устанавливает тренажёр. В настоящей программе их нужно подготовить самостоятельно.</p><p>Курс объединяет доступные темы исходного сайта в ' +
    lessons.length +
    " последовательных уроков. В исходном общем курсе разделы Introduction, Think in assembly и Talking to the outside world; в x86-64 добавлены Examples. Для автономной работы интернет не нужен, кроме внешних ссылок.</p></section>" +
    '<div class="bottom"><button class="btn" id="prev" ' +
    (i === 0 ? "disabled" : "") +
    '>← Предыдущий урок</button><span id="completion" class="note"></span><button class="btn primary" id="next" ' +
    (i === lessons.length - 1 ? "disabled" : "") +
    ">Следующий урок →</button></div>";
  $("exampleBtn").onclick = () => switchMode("example");
  $("taskBtn").onclick = () => switchMode("task");
  $("restoreBtn").onclick = () => {
    if (mode === "task") {
      delete saved.draft[lessons[idx].id];
      delete saved.pass[lessons[idx].id];
      store();
      renderNav();
      completion();
    } else delete current().example;
    switchMode(mode);
  };
  $("runBtn").onclick = () => {
    halt();
    execute(false);
  };
  $("stepBtn").onclick = () => {
    halt();
    execute(true);
  };
  $("resetBtn").onclick = () => {
    halt();
    resetVM();
    saveAll();
  };
  $("testBtn").onclick = () => runTests();
  $("solutionBtn").onclick = () => {
    switchMode("task");
    $("code").value = l.solution;
    saveDraft();
    resetVM();
    $("code").focus();
  };
  $("prev").onclick = () => {
    if (idx > 0) load(idx - 1);
  };
  $("next").onclick = () => {
    if (idx < lessons.length - 1) load(idx + 1);
  };
  $("code").addEventListener("input", () => {
    saveDraft();
    vm = null;
    err = "";
    $("results").textContent = "Код изменён. Выполни программу заново.";
    refresh();
  });
  $("code").addEventListener("keydown", (e) => {
    if (e.key === "Tab") {
      e.preventDefault();
      const o = e.target,
        s = o.selectionStart;
      o.setRangeText("    ", s, o.selectionEnd, "end");
      saveDraft();
      vm = null;
      refresh();
    }
  });
  drawHardware(i);
  resumeLab(i);
  renderQuiz();
  renderNav();
  completion();
  typeBrief(document.querySelector(".kicker"));
  if (l.id === "bits") bitLab();
  restorePosition();
  live = true;
  busy = false;
  meter();
}
function bitLab() {
  let v = current().byte ?? 42;
  function draw() {
    $("bitLab").innerHTML =
      '<b>Интерактивный байт: нажимай на биты</b><div class="bits" style="margin-top:12px">' +
      Array.from({ length: 8 }, (_, i) => {
        let b = 7 - i,
          on = (v >> b) & 1;
        return (
          '<button class="bit ' +
          (on ? "on" : "") +
          '" data-bit="' +
          b +
          '" aria-label="Переключить бит ' +
          b +
          '">' +
          on +
          "<small>" +
          2 ** b +
          "</small></button>"
        );
      }).join("") +
      "</div><p>Без знака: <b>" +
      v +
      "</b> · HEX: <b>0x" +
      v.toString(16).toUpperCase().padStart(2, "0") +
      "</b> · со знаком: <b>" +
      (v >= 128 ? v - 256 : v) +
      "</b></p>";
    document.querySelectorAll("[data-bit]").forEach(
      (b) =>
        (b.onclick = () => {
          v ^= 1 << Number(b.dataset.bit);
          current().byte = v;
          store();
          draw();
        }),
    );
  }
  draw();
}
