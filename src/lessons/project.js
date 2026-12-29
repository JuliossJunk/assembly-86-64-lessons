addLesson({
  id: "project",
  lesson: {
    title: "Финальный проект: Python → Assembly",
    part: "Итоговый проект",
    time: "60–90 мин",
    lead: "Пишем мини-программу подсчёта суммы покупок и печати числа. То, что в Python занимает несколько строк, в Assembly раскрывается в последовательность настоящих низкоуровневых операций.",
    source:
      "https://asm-editor.specy.app/learn/courses/x86/examples/number-to-string",
    terms: [
      ["Decimal conversion", "преобразование числа в десятичные символы"],
      ["ASCII", "таблица кодов символов"],
      ["Buffer", "буфер — выделенная область памяти"],
      ["Remainder", "остаток от деления"],
      ["Formatting", "форматирование вывода"],
      ["Edge case", "пограничный случай"],
    ],
    body: "<h3>Задача</h3><p>В чеке четыре цены — 125, 70, 5 и 800. Число n от 0 до 4 задаёт, сколько первых покупок оплатить. При n=2 касса должна сложить 125 и 70 и напечатать <code>TOTAL: 195</code>. Требуется вывести строку <code>TOTAL: 1000</code> (если n=4) и перевод строки. Цены учебные, без валюты и дробных частей.</p><h3>Как это выглядит в Python</h3><pre>prices = [125, 70, 5, 800]\nn = 4\ntotal = sum(prices[:n])\nprint(f\"TOTAL: {total}\")</pre><p>Python автоматически перебирает список, преобразует итоговое число в текст и печатает строку. В Assembly эти операции программист выполняет самостоятельно.</p><h3>Этап 1. Сумма массива</h3><p>R12 — накопитель, RSI — адрес текущего qword, RCX — количество оставшихся позиций. <code>test rcx, rcx</code> обрабатывает случай n=0. В цикле читаем <code>[rsi]</code>, прибавляем к R12, сдвигаем RSI на 8 и уменьшаем RCX. При нуле цикл завершается.</p><h3>Этап 2. Напечатай постоянную часть</h3><p>В секции .data строка prefix содержит семь байт «TOTAL: ». Используем Linux <code>write(1, prefix, 7)</code>. RAX=1, RDI=1, RSI=адрес строки, RDX=7. После syscall число суммы по-прежнему хранится в R12.</p><h3>Этап 3. Преврати число в символы</h3><p>Для вывода 195 нужны три символа — 1, 9 и 5. Как получить их из одного числа? Делим RAX на 10. Остаток в RDX — младшая цифра; частное в RAX будет обработано следующим проходом. Например, для 125 остатки идут в обратном порядке: 5, 2, 1. Цифра 5 — число 5, но символ «5» в ASCII имеет код 53. Прибавление <code>'0'</code> (48) преобразует цифру 0…9 в ASCII.</p><p>Чтобы не переворачивать строку отдельным циклом, заполняем буфер справа налево: начинаем с конца с переводом строки, затем уменьшаем RSI и записываем каждую цифру. RBX хранит длину готового фрагмента, включая перевод строки. Цикл выполняется хотя бы один раз — это позволяет вывести 0.</p><h3>Этап 4. Вывод и завершение</h3><p>После преобразования RSI указывает на первую цифру, RBX хранит число байтов. Ставим RDX=RBX и вызываем write. Затем exit. Проверь R12 и текст в терминале; в остановленном симуляторе RAX показывает номер системного вызова 60, поэтому результат суммы проверяем по R12.</p><div class='callout'><b>Почему программа выросла?</b> Python предоставляет готовые объекты, перебор, sum(), форматирование и print(). Assembly даёт элементарные операции. Мы не воспроизводим точную внутреннюю реализацию CPython; мы реализуем тот же наблюдаемый результат для заданных целых чисел.</div><h3>Разбираем n=2 вручную</h3><table class='term'><tr><th>Этап</th><th>Значения</th></tr><tr><td>Сумма</td><td>125 + 70 = 195</td></tr><tr><td>Первое деление</td><td>195 ÷ 10 = 19, остаток 5</td></tr><tr><td>Второе деление</td><td>19 ÷ 10 = 1, остаток 9</td></tr><tr><td>Третье деление</td><td>1 ÷ 10 = 0, остаток 1</td></tr><tr><td>Строка</td><td>«195» + перевод строки</td></tr></table><h3>План работы</h3><ol><li>Запусти демонстрацию и проверь вывод TOTAL: 1000.</li><li>Нажми «Моё задание». Выбери тест n=2. Сначала допиши TODO, иначе в цикле деления не будет обновляться частное.</li><li>Заполни TODO 1: сложение с очередным qword.</li><li>Заполни TODO 2: деление RDX:RAX на 10.</li><li>Заполни TODO 3: преобразование остатка в ASCII.</li><li>Проверь все тесты. Особое внимание n=0!</li></ol>",
    example:
      "default rel\nglobal _start\nsection .data\nprices: dq 125, 70, 5, 800\nprefix: db 'TOTAL: '\nsection .bss\nbuf: resb 32\nsection .text\n_start:\n    mov rcx, 4\n    lea rsi, [prices]\n    xor r12, r12\n    test rcx, rcx\n    jz .sum_done\n.sum_loop:\n    add r12, [rsi]\n    add rsi, 8\n    dec rcx\n    jnz .sum_loop\n.sum_done:\n    mov rax, 1\n    mov rdi, 1\n    lea rsi, [prefix]\n    mov rdx, 7\n    syscall\n    mov rax, r12\n    mov rcx, 10\n    lea rsi, [buf + 32]\n    dec rsi\n    mov byte [rsi], 10\n    mov rbx, 1\n.digit:\n    xor rdx, rdx\n    div rcx\n    add dl, '0'\n    dec rsi\n    mov [rsi], dl\n    inc rbx\n    test rax, rax\n    jnz .digit\n    mov rax, 1\n    mov rdi, 1\n    mov rdx, rbx\n    syscall\n    mov rax, 60\n    xor rdi, rdi\n    syscall",
    explain:
      "Демонстрация с n=4: R12=1000, терминал показывает TOTAL: 1000. Следи за R12 на этапе суммирования, а на этапе преобразования за RAX (частное), RDX (остаток) и RSI (указатель).",
    task: "Допиши три строки TODO. Код должен суммировать первые n цен, преобразовывать сумму в десятичные символы и печатать ровно TOTAL: <число> с переводом строки. n находится в RCX при запуске. R12 должен сохранить сумму. Если застрял, сначала смотри пояснения по этапам, затем решение.",
    starter:
      "default rel\nglobal _start\nsection .data\nprices: dq 125, 70, 5, 800\nprefix: db 'TOTAL: '\nsection .bss\nbuf: resb 32\nsection .text\n_start:\n    ; RCX = n (начальные данные теста)\n    lea rsi, [prices]\n    xor r12, r12\n    test rcx, rcx\n    jz .sum_done\n.sum_loop:\n    ; TODO 1: добавь число из памяти к R12\n    add rsi, 8\n    dec rcx\n    jnz .sum_loop\n.sum_done:\n    mov rax, 1\n    mov rdi, 1\n    lea rsi, [prefix]\n    mov rdx, 7\n    syscall\n    mov rax, r12\n    mov rcx, 10\n    lea rsi, [buf + 32]\n    dec rsi\n    mov byte [rsi], 10\n    mov rbx, 1\n.digit:\n    xor rdx, rdx\n    ; TODO 2: раздели RDX:RAX на RCX\n    ; TODO 3: преобразуй остаток из DL в ASCII\n    dec rsi\n    mov [rsi], dl\n    inc rbx\n    test rax, rax\n    jnz .digit\n    mov rax, 1\n    mov rdi, 1\n    mov rdx, rbx\n    syscall\n    mov rax, 60\n    xor rdi, rdi\n    syscall",
    solution:
      "default rel\nglobal _start\nsection .data\nprices: dq 125, 70, 5, 800\nprefix: db 'TOTAL: '\nsection .bss\nbuf: resb 32\nsection .text\n_start:\n    ; RCX = n (начальные данные теста)\n    lea rsi, [prices]\n    xor r12, r12\n    test rcx, rcx\n    jz .sum_done\n.sum_loop:\n    add r12, [rsi]\n    add rsi, 8\n    dec rcx\n    jnz .sum_loop\n.sum_done:\n    mov rax, 1\n    mov rdi, 1\n    lea rsi, [prefix]\n    mov rdx, 7\n    syscall\n    mov rax, r12\n    mov rcx, 10\n    lea rsi, [buf + 32]\n    dec rsi\n    mov byte [rsi], 10\n    mov rbx, 1\n.digit:\n    xor rdx, rdx\n    div rcx\n    add dl, '0'\n    dec rsi\n    mov [rsi], dl\n    inc rbx\n    test rax, rax\n    jnz .digit\n    mov rax, 1\n    mov rdi, 1\n    mov rdx, rbx\n    syscall\n    mov rax, 60\n    xor rdi, rdi\n    syscall",
    tests: [
      {
        name: "n=4 → 1000",
        initial: { rcx: 4 },
        expected: { r12: 1000 },
        output: "TOTAL: 1000\n",
      },
      {
        name: "n=0 → 0",
        initial: { rcx: 0 },
        expected: { r12: 0 },
        output: "TOTAL: 0\n",
      },
      {
        name: "n=1 → 125",
        initial: { rcx: 1 },
        expected: { r12: 125 },
        output: "TOTAL: 125\n",
      },
      {
        name: "n=2 → 195",
        initial: { rcx: 2 },
        expected: { r12: 195 },
        output: "TOTAL: 195\n",
      },
      {
        name: "n=3 → 200",
        initial: { rcx: 3 },
        expected: { r12: 200 },
        output: "TOTAL: 200\n",
      },
    ],
    quiz: [
      {
        question:
          "Почему MOV числа 195 в регистр недостаточно, чтобы напечатать 195 через write?",
        options: [
          "write принимает код числа автоматически",
          "write читает байты из буфера; нужны ASCII-символы 1, 9, 5",
          "195 не помещается в регистр",
          "Нужно очистить секцию .text",
        ],
        answer: 1,
        explain:
          "write получает адрес и длину байтов, поэтому число надо преобразовать в строку.",
      },
      {
        question: "Почему цикл формирования цифр выполняется хотя бы один раз?",
        options: [
          "Чтобы напечатать ноль при сумме 0",
          "Чтобы вывести лишний пробел",
          "Чтобы изменить R12",
          "Чтобы сделать число отрицательным",
        ],
        answer: 0,
        explain:
          "При начальном значении 0 нужно всё равно записать один ASCII-символ '0'.",
      },
    ],
    diagram: pic(
      "От массива чисел к тексту",
      flow(
        node("125 + 70 + 5 + 800", "сумма R12"),
        node("1000 ÷ 10", "остатки 0, 0, 0, 1"),
        node("ASCII → буфер", "1 0 0 0", true),
        node("TOTAL: 1000", "write → терминал", true),
      ),
      "Суммирование, форматирование и вывод — три независимых этапа.",
    ),
  },
  application: {
    title: "Как выглядит скрытая работа Python",
    examples: [
      [
        "Кассовый чек",
        "Числа хранятся и суммируются как числовые данные, но принтеру или терминалу нужна последовательность символов. Форматирование — отдельная операция.",
      ],
      [
        "Игровая статистика",
        "Счётчик очков можно хранить в регистре или памяти, но при обновлении интерфейса его необходимо преобразовать в отображаемое представление.",
      ],
    ],
    py: "total = sum(prices[:n])\nprint(f'TOTAL: {total}')",
    asm: "xor rdx, rdx\ndiv rcx        ; RCX=10\nadd dl, '0'    ; число → цифра\ndec rsi\nmov [rsi], dl  ; формируем строку",
    bridge:
      "Python скрывает форматирование. Этот фрагмент показывает только один проход преобразования; полное решение содержит цикл, суммирование и системный вызов.",
    fact: "Самая младшая цифра числа — остаток от деления на 10. Последовательные деления дают цифры справа налево, поэтому удобно заполнять буфер с конца.",
  },
  hardware: [
    "Как собрать чек справа налево",
    "Пусть n=2. Сумма 125 + 70 = 195. Показаны последние четыре байта буфера, LF означает перевод строки. Перед каждым DIV обнуляем RDX.",
    "Старт|В последней ячейке уже лежит 0x0A. RSI указывает на неё, длина RBX=1.",
    "195 ÷ 10|Частное 19, остаток 5. Прибавляем 48 и получаем 53, то есть 0x35. Уменьшаем RSI и записываем символ 5.",
    "19 ÷ 10|Частное 1, остаток 9. Код символа 9 равен 0x39. В буфере уже есть 95 и перевод строки.",
    "1 ÷ 10|Частное 0, остаток 1. Записываем 0x31 и выходим из цикла. RSI указывает на 1, RBX=4. Второй write отправит 31 39 35 0A.",
    "Почему для нулевой суммы тоже нужен один проход?|Иначе в буфере останется только перевод строки. Деление 0 на 10 даёт остаток 0, из которого получается символ с кодом 0x30.",
  ],
  scene: 13,
});
