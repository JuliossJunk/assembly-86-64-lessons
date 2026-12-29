// Run only in fresh, offline contexts. Never use a learner's browser profile.
const { chromium } = require("playwright-core");
const fs = require("node:fs"),
  path = require("node:path"),
  assert = require("node:assert/strict");
const { pathToFileURL } = require("node:url");
const file = "Assembly_CPU_RU.html",
  root = path.join(__dirname, "..");
const url = (f) => pathToFileURL(path.resolve(root, f)).href;
const baseline = process.argv[2];
async function run() {
  const browser = await chromium.launch({
    channel: process.env.BROWSER_CHANNEL || "chrome",
    args: ["--disable-features=OverlayScrollbar"],
  });
  try {
    const errors = [];
    async function open(f) {
      const page = await browser.newPage({
        offline: true,
        reducedMotion: "reduce",
        viewport: { width: 1366, height: 840 },
      });
      page.setDefaultTimeout(4500);
      page.on("pageerror", (e) => {
        errors.push(e.message);
        console.error(e.message);
      });
      page.on("request", (r) => {
        if (/^https?:/.test(r.url())) errors.push(r.url());
      });
      page.on("dialog", (d) => d.accept());
      await page.goto(url(f));
      await page.evaluate(() => document.fonts.ready);
      return page;
    }
    const page = await open(file);
    const old = baseline ? await open(baseline) : null;
    async function scan(p) {
      return p.evaluate(() =>
        lessons.map((l, i) => {
          load(i);
          resetVM();
          execute(true);
          const step = $("status").textContent;
          execute(false);
          return [
            l.title,
            l.example,
            l.quiz,
            l.task,
            l.starter,
            l.solution,
            l.terms,
            l.body,
            l.diagram,
            realWorld[i],
            hardware[i],
            step,
            $("regs").textContent,
            $("terminal").textContent,
            $("status").textContent,
            Array.from($("hardware").querySelectorAll(".hbtn button"), (b) => {
              b.click();
              return $("board").innerHTML;
            }),
          ];
        }),
      );
    }
    const now = await scan(page);
    if (old) assert.deepEqual(now, await scan(old));
    console.log("Уроки и симулятор", now.length);
    for (const width of [1440, 1024, 390, 320]) {
      const screens = [];
      for (const p of [old, page].filter(Boolean)) {
        await p.setViewportSize({ width, height: 820 });
        const overflow = await p.evaluate(() =>
          lessons.flatMap((l, i) => {
            load(i);
            return document.body.scrollWidth > innerWidth ? [l.title] : [];
          }),
        );
        assert.deepEqual(overflow, []);
        await p.evaluate(() => {
          load(
            lessons.findIndex((l) => l.id === "memory") >= 0
              ? lessons.findIndex((l) => l.id === "memory")
              : 3,
          );
          scrollTo(0, 0);
        });
        await p.evaluate(() => document.fonts.ready);
        screens.push(await p.screenshot({ animations: "disabled" }));
      }
      if (old && !screens[0].equals(screens[1])) {
        fs.mkdirSync("test-results", { recursive: true });
        screens.forEach((s, i) =>
          fs.writeFileSync("test-results/" + width + "-" + i + ".png", s),
        );
        const diff = await page.evaluate(
          async (images) => {
            const canvas = document.createElement("canvas"),
              ctx = canvas.getContext("2d");
            const pixels = [];
            for (const data of images) {
              const img = new Image();
              img.src = "data:image/png;base64," + data;
              await img.decode();
              canvas.width = img.width;
              canvas.height = img.height;
              ctx.drawImage(img, 0, 0);
              pixels.push(ctx.getImageData(0, 0, img.width, img.height).data);
            }
            let count = 0,
              max = 0;
            for (let i = 0; i < pixels[0].length; i += 4) {
              const delta = Math.max(
                ...[0, 1, 2].map((n) =>
                  Math.abs(pixels[0][i + n] - pixels[1][i + n]),
                ),
              );
              if (delta) count++;
              max = Math.max(max, delta);
            }
            return { count, max };
          },
          screens.map((s) => s.toString("base64")),
        );
        console.log(width, diff);
        assert(
          diff.count <= 10 && diff.max <= 2,
          "Различаются снимки " + width,
        );
      }
      console.log("Вёрстка", width, old ? "совпадает с архивом" : "OK");
    }
    const test = await open(baseline || file);
    const click = (selector) => test.click(selector);
    const ev = (expr) => test.evaluate(expr);
    await click("#menu");
    const memoryIndex = old
      ? 3
      : await ev('lessons.findIndex(l=>l.id==="memory")');
    await click('[data-lesson="' + memoryIndex + '"]');
    await click("#taskBtn");
    await test.fill("#code", await ev("lessons[idx].solution"));
    await click("#testBtn");
    for (let j = 0; j < 2; j++)
      await click(
        '[data-q="' +
          j +
          '"][data-a="' +
          (await ev("lessons[idx].quiz[" + j + "].answer")) +
          '"]',
      );
    assert(await ev("complete(idx)"));
    await click("#exampleBtn");
    await test.fill(
      "#code",
      (await ev("lessons[idx].example")) + "\n; restored",
    );
    await click("#stepBtn");
    await click("#advance");
    await ev("document.querySelector('.lab').scrollIntoView();saveAll()");
    const y = await ev("scrollY");
    const state = await ev("JSON.stringify(saved)");
    const draft = await ev(
      'JSON.stringify([idx,complete(idx),vm.steps,current().frame,$("code").value])',
    );
    if (old) {
      await test.addInitScript((raw) => {
        if (!localStorage.getItem("assembly-ru-course-v2"))
          localStorage.setItem("assembly-ru-course-v1", raw);
      }, state);
      await test.goto(url(file));
    } else await test.reload();
    assert.equal(
      await ev(
        'JSON.stringify([idx,complete(idx),vm.steps,current().frame,$("code").value])',
      ),
      draft,
    );
    assert.equal(
      await ev("saved.draft.memory"),
      await ev("lessons[idx].solution"),
    );
    if (old) {
      assert.equal(
        await ev("localStorage.getItem('assembly-ru-course-v1')"),
        state,
      );
      assert(await ev("migrationVerified"));
    }
    await ev("document.fonts.ready");
    console.log("Возврат к позиции", y, await ev("scrollY"));
    assert(Math.abs(y - (await ev("scrollY"))) < 5);
    await click("#menu");
    await click("#tools summary");
    const [download] = await Promise.all([
      test.waitForEvent("download"),
      click("#backup"),
    ]);
    const json = JSON.parse(fs.readFileSync(await download.path(), "utf8"));
    assert.equal(json.state.lesson, "memory");
    for (const copy of [JSON.parse(state), json.state]) {
      const bitsIndex = await ev('lessons.findIndex(l=>l.id==="bits")');
      await click('[data-lesson="' + bitsIndex + '"]');
      await click("#bitLab button");
      await click("#menu");
      await test.setInputFiles("#importFile", {
        name: "backup.json",
        mimeType: "application/json",
        buffer: Buffer.from(
          JSON.stringify({ course: "assembly-ru", state: copy }),
        ),
      });
      await test.waitForFunction(
        () => lessons[idx].id === "memory" && complete(idx),
      );
    }
    if (await test.isVisible("#menu")) await click("#menu");
    await click("#termOpen");
    await test.fill("#termSearch", "rax");
    assert(await ev('$("termList").innerText.includes("RAX")'));
    await click("#termClose");
    await click("#amdLink");
    await click("#astages button:nth-child(2)");
    assert(await ev('$("amd").open && $("astory").innerText.length>5'));
    await click("#aclose");
    await click("#hideNav");
    await ev("scrollTo(0,0)");
    await test.locator(".card .gloss").first().hover();
    await test.waitForSelector("#termCard", { state: "visible" });
    assert.deepEqual(errors, []);
    console.log(
      "Восстановление, тесты, черновик, шаг, схемы, словарь и импорт OK",
    );
  } finally {
    await browser.close();
  }
}
run().catch((e) => {
  console.error(e.message.slice(0, 600), e.stack.split("\n").slice(-4));
  process.exitCode = 1;
});
