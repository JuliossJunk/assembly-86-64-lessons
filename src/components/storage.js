// Never write to the original key. It remains available for rollback.
const dataKey = "assembly-ru-course-v2";
const legacyKey = "assembly-ru-course-v1";
let storageBlocked = false;
let migrationPending = false;
let migrationVerified = false;
function emptyProgress() {
  return {
    version: 2,
    lesson: lessons[0].id,
    pass: {},
    draft: {},
    quiz: {},
    places: {},
  };
}
function decodeProgress(state) {
  const legacy = state?.version == null || state.version === 1;
  const record = (x) => x && typeof x === "object" && !Array.isArray(x);
  if (
    !record(state) ||
    (!legacy && state.version !== 2) ||
    !["pass", "quiz", "draft"].every((k) => record(state[k])) ||
    (state.places != null && !record(state.places))
  )
    throw Error("Повреждённая копия");
  const result = emptyProgress();
  result.lesson = legacy ? legacyOrder[state.lesson] : state.lesson;
  if (!lessons.some((l) => l.id === result.lesson))
    throw Error("Неизвестный урок");
  result.amd = !!state.amd;
  result.phase =
    Number.isInteger(state.phase) && state.phase >= 0 && state.phase < 5
      ? state.phase
      : 0;
  if (Number.isFinite(state.amdY)) result.amdY = state.amdY;
  lessons.forEach(({ id, quiz }, index) => {
    const key = legacy ? legacyOrder.indexOf(id) : id;
    if (key === -1) return;
    if (typeof state.draft[key] === "string")
      result.draft[id] = state.draft[key];
    if (typeof state.pass[key] === "boolean") result.pass[id] = state.pass[key];
    quiz.forEach((q, j) => {
      const answer = state.quiz[key + "-" + j];
      if (Number.isInteger(answer) && answer >= 0 && answer < q.options.length)
        result.quiz[id + "-" + j] = answer;
    });
    const place = state.places?.[key];
    if (!record(place)) return;
    const p = (result.places[id] = {
      mode: place.mode === "task" ? "task" : "example",
    });
    for (const field of [
      "part",
      "ratio",
      "y",
      "selected",
      "steps",
      "editor",
      "at",
      "frame",
      "byte",
    ]) {
      if (Number.isFinite(place[field])) p[field] = place[field];
    }
    if (typeof place.example === "string") p.example = place.example;
    if (Array.isArray(place.open)) p.open = place.open.map(Boolean);
    if (p.byte < 0 || p.byte > 255) delete p.byte;
    if (
      !Number.isInteger(p.frame) ||
      p.frame < 0 ||
      p.frame >= hardware[index].length - 3
    )
      delete p.frame;
  });
  return result;
}
function readProgress() {
  try {
    const currentData = localStorage.getItem(dataKey);
    const raw = currentData ?? localStorage.getItem(legacyKey);
    if (raw === null) return emptyProgress();
    const result = decodeProgress(JSON.parse(raw));
    migrationPending = currentData === null;
    return result;
  } catch {
    // Do not replace unreadable data with empty progress on startup.
    storageBlocked = true;
    return emptyProgress();
  }
}
function persistProgress(value) {
  const raw = JSON.stringify(value);
  localStorage.setItem(dataKey, raw);
  if (migrationPending) {
    if (localStorage.getItem(dataKey) !== raw) throw Error("Ошибка сохранения");
    migrationPending = false;
    migrationVerified = true;
  }
}
