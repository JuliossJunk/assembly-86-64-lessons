const assert = require("node:assert/strict");
const vm = require("node:vm");
module.exports = ({ data, ids }) => {
  const {
    lessons,
    hardware,
    realWorld,
    check,
    decodeProgress,
    VM,
    glossaryData,
    legacyOrder,
  } = vm.runInNewContext(
    data +
      "\n;({lessons,hardware,realWorld,check,decodeProgress,VM,glossaryData,legacyOrder})",
    { TextEncoder, TextDecoder },
  );
  assert.deepEqual(
    Array.from(lessons, (l) => l.id),
    ids,
  );
  assert.ok(glossaryData.every((row) => row.length === 3));
  let count = 0;
  for (const [i, l] of lessons.entries()) {
    assert.ok(hardware[i].length > 3 && realWorld[i].title);
    assert.ok(l.tests.length && l.quiz.length);
    for (const q of l.quiz) assert.ok(q.options[q.answer]);
    new VM(l.example).run();
    for (const test of l.tests) {
      const result = check(l.solution, test);
      assert.ok(result.pass, l.id + " " + test.name + " " + result.detail);
      count++;
    }
  }
  const old = {
    lesson: 3,
    pass: { 3: true },
    draft: { 3: "code" },
    quiz: { "3-1": 1 },
    places: {
      3: {
        steps: 2,
        example: "draft",
        part: 3,
        ratio: 0.55,
        frame: 1,
        open: [true],
      },
      2: { byte: 99 },
    },
    amdY: 37,
  };
  const migrated = decodeProgress(old);
  assert.equal(legacyOrder[3], "memory");
  assert.equal(migrated.lesson, "memory");
  assert.equal(migrated.places.bits.byte, 99);
  assert.equal(migrated.places.memory.steps, 2);
  assert.equal(migrated.quiz["memory-1"], 1);
  assert.equal(migrated.draft.memory, "code");
  assert.equal(migrated.pass.memory, true);
  lessons.reverse();
  hardware.reverse();
  assert.deepEqual(decodeProgress(old), migrated);
  assert.deepEqual(
    decodeProgress(JSON.parse(JSON.stringify(migrated))),
    migrated,
  );
  assert.throws(() => decodeProgress({ ...old, version: 99 }));
  console.log(
    lessons.length +
      " уроков, " +
      count +
      " проверок кода, перенос и перестановка уроков OK",
  );
};
