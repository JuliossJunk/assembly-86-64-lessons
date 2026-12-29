function testdesc(test) {
  let input =
    Object.entries(test.initial)
      .map(([k, v]) => k.toUpperCase() + "=" + v)
      .join(", ") || "нет";
  let expect = Object.entries(test.expected)
    .map(([k, v]) => k.toUpperCase() + "=" + v)
    .join(", ");
  if (test.output !== undefined)
    expect += (expect ? ", " : "") + "вывод " + JSON.stringify(test.output);
  return [test.name, input, expect];
}
function saveDraft() {
  halt();
  current().steps = 0;
  meter();
  if (mode === "example") {
    current().example = $("code").value;
    store();
  }
  if (mode === "task") {
    saved.draft[lessons[idx].id] = $("code").value;
    delete saved.pass[lessons[idx].id];
    store();
    renderNav();
    completion();
  }
}
function switchMode(m) {
  halt();
  mode = m;
  selected = 0;
  let l = lessons[idx];
  $("code").value =
    m === "example"
      ? (current().example ?? l.example)
      : (saved.draft[lessons[idx].id] ?? l.starter);
  $("exampleBtn").className = "btn " + (m === "example" ? "primary" : "");
  $("taskBtn").className = "btn " + (m === "task" ? "primary" : "");
  $("labIntro").textContent = m === "example" ? l.explain : l.task;
  $("inputWrap").innerHTML =
    m === "task"
      ? '<label class="note" for="caseSelect">Начальный тест для Шага/Запуска: </label><select id="caseSelect">' +
        l.tests
          .map(
            (t, i) =>
              '<option value="' +
              i +
              '">' +
              esc(t.name + " · " + testdesc(t)[1]) +
              "</option>",
          )
          .join("") +
        "</select>"
      : "";
  if (m === "task")
    $("caseSelect").onchange = (e) => {
      selected = Number(e.target.value);
      halt();
      resetVM();
      saveAll();
    };
  resetVM();
  saveAll();
  meter();
}
function resetVM() {
  err = "";
  vm = null;
  vmSource = $("code").value;
  $("results").textContent =
    mode === "example"
      ? "Демонстрация: меняй код и наблюдай результат."
      : "Задание: «Проверить задание» запускает все тесты.";
  try {
    vm = new VM(
      vmSource,
      mode === "task" ? lessons[idx].tests[selected].initial : {},
    );
  } catch (e) {
    err = e.message;
  }
  refresh();
}
function execute(step) {
  const priorOutput = vm?.output;
  try {
    if (err || !vm || vmSource !== $("code").value || vm.done) {
      resetVM();
      if (!vm) return;
    }
    if (step) vm.step();
    else vm.run();
    err = "";
  } catch (e) {
    err = e.message;
  }
  refresh();
  if (
    !err &&
    vm?.output &&
    vm.output !== priorOutput &&
    /^[^\n\r\t]{1,24}\n?$/.test(vm.output)
  )
    typeBrief($("terminal"));
  saveAll();
  meter();
}
function refresh() {
  let r = vm?.r || Object.fromEntries(R.map((r) => [r, 0n]));
  $("status").textContent = err
    ? "Ошибка: " + err
    : vm?.done
      ? "Завершено · " + vm.steps + " шагов · exit " + S(vm.r.rdi)
      : vm
        ? "Следующая строка: " +
          (vm.ins[vm.pc]?.line ?? "—") +
          " · " +
          (vm.ins[vm.pc]?.text ?? "—") +
          (vm.last ? " | выполнено: " + vm.last.text : "")
        : "Измени код или нажми Сброс";
  $("status").style.color = err ? "var(--red)" : "var(--ink)";
  $("regs").innerHTML = R.map(
    (k) =>
      '<div class="reg ' +
      (vm?.changed.includes(k) ? "changed" : "") +
      '"><span>' +
      k.toUpperCase() +
      "</span>" +
      H(r[k]) +
      "<br>" +
      S(r[k]) +
      "</div>",
  ).join("");
  $("flags").innerHTML = Object.entries(vm?.f || { ZF: 0, SF: 0, CF: 0, OF: 0 })
    .map(
      ([k, v]) =>
        '<span class="flag ' +
        (v === 1 ? "on" : "") +
        '">' +
        k +
        "=" +
        v +
        "</span>",
    )
    .join("");
  let mem = [];
  if (vm) {
    for (const [name, addr] of Object.entries(vm.dataLabels)) {
      let bytes = [];
      for (
        let i = 0n;
        i < 64n &&
        vm.mem.has(addr + i) &&
        (!i || !Object.values(vm.dataLabels).includes(addr + i));
        i++
      )
        bytes.push(
          vm.mem
            .get(addr + i)
            .toString(16)
            .padStart(2, "0")
            .toUpperCase(),
        );
      mem.push(
        name +
          " " +
          H(addr) +
          ": " +
          bytes
            .join(" ")
            .replace(/((?:[A-F0-9]{2} ){15}[A-F0-9]{2}) /g, "$1\n"),
      );
    }
  }
  $("memory").textContent = mem.join("\n") || "Нет данных";
  let stack = [];
  if (vm) {
    for (let a = vm.r.rsp; a < 0x800000n && a < vm.r.rsp + 64n; a += 8n) {
      try {
        stack.push(H(a) + " → " + H(vm.read(a)));
      } catch (e) {
        break;
      }
    }
  }
  $("stack").textContent = stack.join("\n") || "Пусто · RSP " + H(r.rsp);
  $("terminal").textContent = vm?.output || "—";
}
function runTests() {
  halt();
  if (mode !== "task") {
    switchMode("task");
    $("results").textContent =
      "Открыто задание. Напиши свой код и нажми проверку ещё раз.";
    return;
  }
  let src = $("code").value,
    tests = lessons[idx].tests,
    results = tests.map((t) => check(src, t)),
    n = results.filter((r) => r.pass).length;
  saved.pass[lessons[idx].id] = n === tests.length;
  store();
  $("results").innerHTML =
    '<b class="' +
    (n === tests.length ? "pass" : "fail") +
    '">Пройдено ' +
    n +
    " из " +
    tests.length +
    " тестов</b>" +
    results
      .map(
        (r, i) =>
          '<div><span class="' +
          (r.pass ? "pass" : "fail") +
          '">' +
          (r.pass ? "✓" : "✗") +
          "</span> " +
          esc(tests[i].name) +
          ": " +
          esc(r.detail) +
          "</div>",
      )
      .join("");
  vm = results[selected]?.vm || results.find((r) => r.vm)?.vm || null;
  vmSource = src;
  err = "";
  refresh();
  renderNav();
  completion();
}
function resumeLab(i) {
  const p = current(),
    count = p.steps || 0;
  switchMode(p.mode === "task" ? "task" : "example");
  if (mode === "task" && p.selected >= 0 && lessons[i].tests[p.selected]) {
    $("caseSelect").value = selected = p.selected;
    resetVM();
  }
  if (vm && count > 0 && count <= 20000) {
    try {
      while (!vm.done && vm.steps < count) vm.step();
      refresh();
    } catch {
      resetVM();
    }
  }
  $("auto").onclick = () => {
    let playing = $("auto").textContent.includes("Пауза");
    halt();
    if (playing) return;
    function tick() {
      execute(true);
      if (err || !vm || vm.done) {
        halt();
        return;
      }
      $("auto").textContent = "Ⅱ Пауза";
      stepTimer = setTimeout(tick, 1050);
    }
    tick();
  };
}
