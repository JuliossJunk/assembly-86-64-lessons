const stages = [
  [
    "Ядро 0",
    "Команда mov rax, [rsi] запрашивает 8 байт. Предположим, что перевод адреса уже известен. Ядро проверяет свой кэш данных L1. При попадании путь заканчивается здесь.",
    "M31 91 H94",
  ],
  [
    "Личный L2",
    "В L1 нужного блока нет. Проверяем L2 этого же ядра. Соседние ядра имеют собственные L1 и L2.",
    "M31 91 H94",
  ],
  [
    "Общий L3",
    "Предположим, что и L2 не помог. Теперь важен L3 своего чиплета. Восемь ядер делят 32 МБ. У второго чиплета свой L3.",
    "M98 91 V170 H188",
  ],
  [
    "Ввод-вывод",
    "Рассмотрим случай, когда актуальных данных нет ни в одном кэше. Запрос через межсоединение Infinity Fabric попадает к контроллеру памяти на кристалле IOD.",
    "M188 191 V227 H295 V242",
  ],
  [
    "Оперативная память",
    "Контроллер обращается к DDR5. В ответ приходит строка кэша размером 64 байта. Ядро использует из неё запрошенные 8 байт. Следующее число рядом уже может оказаться в кэше.",
    "M420 266 H460 V310 H477 H460 V227 H188 V193 H98 V91",
  ],
];
function drawAMD(k) {
  saved.phase = k;
  store();
  let svg =
    '<svg viewBox="0 0 640 350" role="img" aria-label="Два вычислительных чиплета по восемь ядер и кристалл ввода-вывода Ryzen 9 7950X">';
  const rect = (x, y, w, h, t, on = false, n = 17) =>
    '<rect x="' +
    x +
    '" y="' +
    y +
    '" width="' +
    w +
    '" height="' +
    h +
    '" rx="9" stroke="' +
    (on ? "#ffbf90" : "#47627c") +
    '" fill="' +
    (on ? "#aa4425" : "#1c344b") +
    '"/><text x="' +
    (x + w / 2) +
    '" y="' +
    (y + h / 2 + 6) +
    '" text-anchor="middle" fill="white" font-size="' +
    n +
    '">' +
    t +
    "</text>";
  for (let j = 0; j < 2; j++) {
    let x = 18 + 308 * j;
    svg +=
      rect(x, 10, 294, 194, "") +
      '<text x="' +
      (x + 16) +
      '" y="35" fill="#abe9ed" font-size="16">CCD ' +
      j +
      " · 8 ядер Zen 4</text>";
    for (let m = 0; m < 8; m++)
      svg += rect(
        x + 13 + (m % 4) * 68,
        48 + Math.floor(m / 4) * 46,
        63,
        38,
        !j && !m ? (k === 1 ? "0 · L2" : "0 · L1") : m + 8 * j,
        !j && !m && k < 2,
        16,
      );
    svg += rect(x + 13, 148, 267, 43, "L3 · 32 МБ", k === 2 && !j);
  }
  svg +=
    '<path stroke="#6491b6" stroke-width="4" fill="none" d="M188 191V227H460V191 M295 227V260H460V310H505"/>';
  svg +=
    rect(120, 242, 300, 49, "IOD · контроллер памяти", k === 3) +
    rect(477, 289, 145, 42, "DDR5", k === 4);
  svg +=
    '<path d="' +
    stages[k][2] +
    '" stroke="#ffba72" stroke-width="3" stroke-dasharray="6 6" fill="none"/>';
  if (!matchMedia("(prefers-reduced-motion: reduce)").matches)
    svg +=
      '<circle r="6" fill="#fff3a2"><animateMotion dur="' +
      (k === 4 ? 3 : 1.6) +
      's" path="' +
      stages[k][2] +
      '" fill="freeze"/></circle>';
  $("dies").innerHTML = svg + "</svg>";
  $("astory").textContent = stages[k][1];
  document
    .querySelectorAll("#astages button")
    .forEach((b, j) => b.setAttribute("aria-pressed", j === k));
}
function openAMD() {
  halt();
  saveAll();
  saved.amd = true;
  $("amd").showModal();
  drawAMD(saved.phase || 0);
  $("amd").scrollTop = saved.amdY || 0;
}
function initAMD() {
  $("amdLink").onclick = openAMD;
  $("amd").onscroll = () => {
    if ($("amd").open) {
      saved.amdY = $("amd").scrollTop;
      store();
    }
  };
  $("amd").onclose = () => {
    halt();
    saved.amd = false;
    store();
  };
  $("aclose").onclick = () => $("amd").close();
  $("astages").innerHTML = stages
    .map((s) => "<button>" + s[0] + "</button>")
    .join("");
  document.querySelectorAll("#astages button").forEach(
    (b, j) =>
      (b.onclick = () => {
        halt();
        drawAMD(j);
      }),
  );
  $("aplay").onclick = () => {
    let playing = $("aplay").textContent.includes("Пауза");
    halt();
    if (playing) return;
    function play(k) {
      drawAMD(k);
      $("aplay").textContent = "Ⅱ Пауза";
      amdTimer = setTimeout(() => (k < 4 ? play(k + 1) : halt()), 5500);
    }
    play(saved.phase === 4 ? 0 : saved.phase || 0);
  };
}
