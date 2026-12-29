const fs = require("node:fs"),
  path = require("node:path"),
  vm = require("node:vm");
const root = path.join(__dirname, "..");
function read(name) {
  return fs
    .readFileSync(path.join(root, "src", name), "utf8")
    .replace(/\r\n/g, "\n")
    .trimEnd();
}
function json(name) {
  return JSON.parse(read(name));
}
function literal(value) {
  return JSON.stringify(value).replaceAll("<", "\\u003c");
}
function build() {
  const ids = json("lessons/order.json");
  if (
    !ids.length ||
    new Set(ids).size !== ids.length ||
    ids.some((id) => !/^[a-z][a-z0-9-]*$/.test(id))
  )
    throw Error("Проверь идентификаторы уроков");
  const js = (names) =>
    names.map((name) => "// " + name + "\n" + read(name + ".js")).join("\n\n");
  const data = [
    '"use strict";',
    js(["components/course", ...ids.map((id) => "lessons/" + id)]),
    "const skyline=" + literal(read("diagrams/sky.svg")) + ";",
    "const glossaryData=" + literal(json("data/glossary.json")) + ";",
    "const legacyOrder=" + literal(json("data/legacy-order.json")) + ";",
    js([
      "engine/registers",
      "engine/parser",
      "engine/cpu",
      "engine/memory",
      "engine/instructions",
      "components/storage",
    ]),
  ].join("\n");
  const script =
    data +
    "\n" +
    js([
      "components/progress",
      "components/lesson",
      "components/navigation",
      "components/editor",
      "components/quiz",
      "components/glossary",
      "diagrams/animations",
      "diagrams/processor",
      "diagrams/amd",
      "main",
    ]);
  new vm.Script(script);
  if (/<\/script/i.test(script)) throw Error("Закрывающий тег внутри скрипта");
  const faces = read("fonts/faces.css").replace(/\{\{(\w+)\}\}/g, (_, name) =>
    fs.readFileSync(path.join(root, "src/fonts", name + ".woff2"), "base64"),
  );
  const styles = [
    "base",
    "theme",
    "typography",
    "components",
    "animations",
    "responsive",
    "glass",
    "scrollbars",
  ]
    .map((n) => read("styles/" + n + ".css"))
    .concat(faces)
    .join("\n");
  const fields = { styles, script, licenses: read("fonts/LICENSES.txt") };
  const html =
    read("index.html").replace(/\{\{(\w+)\}\}/g, (_, key) => fields[key]) +
    "\n";
  return { html, ids, data };
}
module.exports = build;
if (require.main === module) {
  const result = build();
  require("../tests/course")(result);
  const out = path.join(root, "Assembly_CPU_RU.html");
  if (process.argv.includes("--check")) {
    if (fs.readFileSync(out, "utf8") !== result.html)
      throw Error("HTML устарел. Выполни npm run build");
  } else {
    fs.writeFileSync(out + ".tmp", result.html);
    fs.renameSync(out + ".tmp", out);
  }
}
