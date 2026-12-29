const B = "https://asm-editor.specy.app/learn/courses/assembly-basics",
  X = "https://asm-editor.specy.app/learn/courses/x86";
const wrap = (body, data = "", after = "") =>
  "default rel\nglobal _start\n" +
  (data ? "section .data\n" + data + "\n" : "") +
  "section .text\n_start:\n" +
  body +
  "\n    mov rax, 60\n    xor rdi, rdi\n    syscall" +
  (after ? "\n\n" + after : "");
const node = (a, b = "", h = false) =>
  '<div class="node ' +
  (h ? "hot" : "") +
  '">' +
  a +
  (b ? "<em>" + b + "</em>" : "") +
  "</div>";
const flow = (...a) =>
  '<div class="flow">' +
  a.map((v, i) => (i ? '<span class="arr">→</span>' + v : v)).join("") +
  "</div>";
const pic = (title, body, cap) =>
  '<div class="diagram"><div class="diagram-title">' +
  title +
  "</div>" +
  body +
  '<div class="caption">' +
  cap +
  "</div></div>";
const bits = (s) =>
  '<div class="bits">' +
  s
    .split("")
    .map(
      (b, i) =>
        '<div class="bit ' +
        (b === "1" ? "on" : "") +
        '">' +
        b +
        "<small>" +
        2 ** (s.length - i - 1) +
        "</small></div>",
    )
    .join("") +
  "</div>";
const mem = (values) =>
  '<div class="memgrid">' +
  values
    .map(
      (v, i) =>
        '<div class="mem ' +
        (i === 0 ? "active" : "") +
        '">' +
        v +
        "<small>+" +
        i +
        "</small></div>",
    )
    .join("") +
  "</div>";
const q = (question, options, answer, explain) => ({
  question,
  options,
  answer,
  explain,
});
const t = (name, initial, expected, output) => ({
  name,
  initial,
  expected,
  output,
});
const lessons = [],
  hardware = [],
  realWorld = [];
function addLesson({ id, lesson, application, hardware: diagram, scene }) {
  lessons.push({ ...lesson, id, scene });
  realWorld.push(application);
  hardware.push(diagram);
}
