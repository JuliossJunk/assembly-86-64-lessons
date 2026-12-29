function scene(index, k) {
  const i = lessons[index].scene;
  let g = "",
    mint = "#68efd1",
    gold = "#ffd483",
    white = "#eff6ff",
    gray = "#a1bedc";
  function label(x, y, s, c = white, n = 18) {
    g +=
      '<text x="' +
      x +
      '" y="' +
      y +
      '" text-anchor="middle" fill="' +
      c +
      '" font-size="' +
      n +
      '" font-weight="600">' +
      s +
      "</text>";
  }
  function wire(d, on = true) {
    g +=
      '<path d="' +
      d +
      '" stroke="' +
      (on ? mint : "#476789") +
      '" stroke-width="3" fill="none" stroke-linejoin="round"/>';
  }
  function box(x, y, w, h, s, on = false, n = 18) {
    g +=
      '<rect x="' +
      x +
      '" y="' +
      y +
      '" width="' +
      w +
      '" height="' +
      h +
      '" rx="8" fill="' +
      (on ? mint : "#203953") +
      '" stroke="' +
      (on ? mint : "#517193") +
      '"/>';
    label(x + w / 2, y + h / 2 + 6, s, on ? "#10263d" : white, n);
  }
  function row(a, y, hot, w = 528) {
    let d = w / a.length;
    a.forEach((s, j) =>
      box(
        280 - w / 2 + j * d + 3,
        y,
        d - 6,
        43,
        s,
        hot === j || (Array.isArray(hot) && hot.includes(j)),
      ),
    );
  }
  if (i === 0 || i === 1 || i === 3 || i === 11) {
    let names = {
        0: ["USB", "ОС", "CPU", "Дисплей"],
        1: ["Код", "Декодер", "АЛУ", "Итог"],
        3: ["Страница", "TLB", "Кадр", "Ошибка"],
        11: ["Буфер", "Ядро ОС", "Терминал"],
      }[i],
      values = {
        0: ["7", "Событие клавиатуры", "7 + 5 = 12", "12"],
        1: ["48 83 C3 05", "ADD   RBX, 5", "10 + 5", "RBX = 15"],
        3: ["0x3000 + 0x12A", "3 → 8", "0x8000 + 0x12A", "Нет отображения"],
        11: ["D0   AF   0A", "write(1, buf, 3)", "Я ↵"],
      }[i];
    let x = 16 + ((k + 0.5) * 528) / names.length;
    for (let j = 0; j < 6; j++) {
      wire("M" + (15 + j * 21) + " 22v" + (20 + j * 7) + "H155", j % 2 === 0);
      wire("M" + (545 - j * 21) + " 22v" + (20 + j * 7) + "H405", j % 2 === 1);
    }
    wire("M280 88V102H" + x + "V124");
    box(151, 21, 258, 67, values[k], true, 21);
    row(names, 120, k);
  } else if (i === 2) {
    let a = k >> 1,
      b = k % 2;
    wire("M76 48H200V119H260", a);
    wire("M76 134H148V65H260", b);
    wire("M200 48H260", a);
    wire("M148 134H260", b);
    for (let j = 0; j < 2; j++) {
      let y = 56 + j * 71,
        v = j ? a & b : a ^ b;
      wire("M352 " + y + "H456", v);
      box(254, y - 23, 100, 46, j ? "AND" : "XOR");
      box(450, y - 22, 60, 44, v, v);
      box(26, j ? 112 : 26, 56, 44, j ? b : a, j ? b : a);
    }
    label(480, 24, "Сумма", gold, 16);
    label(480, 174, "Перенос", gold, 16);
  } else if (i === 4 || i === 5) {
    let s =
      i === 4
        ? ["10000000", "00000000", "00000000"][k].split("")
        : [
            "11 22 33 44 55 66 77 AA",
            "11 22 33 44 55 66 AA 88",
            "11 22 33 44 55 66 AA BB",
            "00 00 00 00 AA BB CC DD",
          ][k].split(" ");
    label(
      280,
      36,
      i === 4
        ? ["127 + 1", "255 + 1", "128 + 128"][k]
        : [
            "mov bl, 0xAA",
            "mov bh, 0xAA",
            "mov bx, 0xAABB",
            "mov ebx, 0xAABBCCDD",
          ][k],
      gold,
    );
    row(
      s,
      64,
      i === 4
        ? s.map((v, j) => (v === "1" ? j : -1))
        : [[7], [6], [6, 7], [4, 5, 6, 7]][k],
    );
    label(
      280,
      148,
      i === 4
        ? [
            "128  /  −128       CF 0    OF 1",
            "0  /  0       CF 1    OF 0",
            "0  /  0       CF 1    OF 1",
          ][k]
        : k === 3
          ? "↑ Старшие 32 бита обнулены"
          : "Выделены записанные байты",
      mint,
    );
  } else if (i === 6 || i === 12) {
    wire("M280 51V64H137V86M280 64H423V86", k !== 2 || i === 12);
    box(
      140,
      9,
      280,
      42,
      i === 6 ? ["A ≥ B ?", "7 ≥ 5", "−2 ≥ 5"][k] : "−8   −3   −12   7   2",
    );
    row(
      i === 6
        ? ["Да  ·  взять A", "Нет  ·  взять B"]
        : k
          ? ["max = −3", "max = 7"]
          : ["−8   −3   −12", "7   2"],
      82,
      i === 6 ? +(k === 2) : k ? [0, 1] : -1,
    );
    label(
      280,
      163,
      i === 6
        ? ["Прогноз → A", "R12 = 7", "R12 = 5"][k]
        : ["Два потока", "Ждём оба результата", "max(−3, 7) = 7"][k],
      gold,
    );
  } else if (i === 7) {
    for (let j = 0; j < 9; j++) label(100 + j * 50, 26, j + 1, gray, 15);
    for (let j = 0; j < 3; j++) {
      label(38, 61 + 46 * j, "№" + (j + 1));
      [...(k === 2 && j ? "ВД··И" : "ВДИ")].forEach((v, m) => {
        const col = m + (k ? j : j * 3);
        g += '<g class="tick" style="animation-delay:' + col * 0.49 + 's">';
        box(79 + 50 * col, 36 + 46 * j, 42, 37, v, v === "И");
        g += "</g>";
      });
    }
  } else if (i === 8) {
    ["mov rax, [rsi]", "add rax, 5", "shl rcx, 1"].forEach((v, j) => {
      box(26, 12 + j * 56, 220, 43, v);
      wire("M246 " + (34 + j * 56) + "h60", k || j === 2);
      box(
        306,
        12 + j * 56,
        228,
        43,
        k === 2
          ? "Завершено"
          : j === 2
            ? "RCX × 2"
            : k
              ? j
                ? "15"
                : "10"
              : j
                ? "Ждёт RAX"
                : "Чтение…",
        k || j === 2,
      );
    });
  } else if (i === 9) {
    let n = [0, 1, 7, 8][k];
    label(280, 32, "Строка " + (k === 3 ? 2 : 1) + "  ·  64 байта", gold);
    row(
      Array.from({ length: 8 }, (_, j) => j + (k === 3 ? 8 : 0)),
      62,
      n % 8,
    );
    label(280, 147, "Адрес элемента = base + " + n * 8, mint);
  } else if (i === 10) {
    let p = [1, 0, 1, 2][k];
    ["S − 16", "S − 8", "S"].forEach((v, j) => {
      label(91, 44 + j * 56, v, gray);
      box(
        156,
        15 + j * 56,
        240,
        44,
        j < p
          ? "·"
          : j === 2
            ? "Исходный стек"
            : j
              ? "Возврат из A"
              : "Возврат из B",
        p === j,
      );
      if (p === j) label(471, 44 + j * 56, "← RSP", gold);
    });
  } else {
    row(
      ["1", "9", "5", "LF"].map((v, j) => (j < 3 - k ? "·" : v)),
      59,
      3 - k,
      400,
    );
    label(280, 30, "RBX = " + (k + 1) + "   ·   байтов для write", gold);
    label(130 + (3 - k) * 100, 136, "↑ RSI", mint);
  }
  return (
    '<svg viewBox="0 0 560 186" role="img" aria-label="' +
    esc(hardware[index][0] + " — " + hardware[index][k + 2].split("|")[0]) +
    '">' +
    g +
    "</svg>"
  );
}
function drawHardware(i) {
  const [title, intro, ...items] = hardware[i],
    [question, answer] = items.pop().split("|");
  $("hardware").innerHTML =
    '<div class="hk">КАК УСТРОЕН КОМПЬЮТЕР  /  ' +
    String(i + 1).padStart(2, "0") +
    "</div><h2>" +
    title +
    "</h2><p>" +
    intro +
    '</p><div class="hbtn">' +
    items.map((x) => "<button>" + x.split("|")[0] + "</button>").join("") +
    '</div><div id="board"></div><button class="btn primary" id="play">▶ Анимация</button> <button class="btn" id="advance">Дальше →</button><p id="hstory" aria-live="polite"></p><details><summary>' +
    question +
    "</summary>" +
    answer +
    '</details><details style="margin-top:8px"><summary>Все схемы о работе компьютера</summary><div class="hindex">' +
    hardware
      .map(
        ([t], j) =>
          '<button data-hw="' + j + '">' + (j + 1) + " · " + t + "</button>",
      )
      .join("") +
    "</div></details>";
  $("hardware")
    .querySelectorAll("[data-hw]")
    .forEach(
      (b) =>
        (b.onclick = () => {
          load(+b.dataset.hw);
          $("hardware").scrollIntoView({ block: "start" });
        }),
    );
  const bs = [...$("hardware").querySelectorAll(".hbtn button")];
  let frame = 0;
  function show(k) {
    frame = current().frame = k;
    store();
    $("board").classList.toggle("moving", true);
    bs.forEach((b, j) => b.setAttribute("aria-pressed", j === k));
    $("board").innerHTML = scene(i, k);
    $("hstory").textContent = items[k].split("|")[1];
  }
  bs.forEach(
    (b, j) =>
      (b.onclick = () => {
        halt();
        show(j);
      }),
  );
  show(items[current().frame] ? current().frame : 0);
  $("advance").onclick = () => {
    halt();
    show((frame + 1) % items.length);
  };
  $("play").onclick = () => {
    let playing = $("play").textContent.includes("Пауза");
    halt();
    if (playing) return;
    function play(k) {
      show(k);
      $("play").textContent = "Ⅱ Пауза";
      timer = setTimeout(
        () => (k + 1 < items.length ? play(k + 1) : halt()),
        5500,
      );
    }
    play(frame === items.length - 1 ? 0 : frame);
  };
}
