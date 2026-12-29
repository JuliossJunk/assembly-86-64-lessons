function strip(s) {
  let quote = "";
  for (let i = 0; i < s.length; i++) {
    let c = s[i];
    if (c === quote) quote = "";
    else if (!quote && (c === "'" || c === '"')) quote = c;
    else if (!quote && c === ";") return s.slice(0, i);
  }
  return s;
}
function split(s) {
  let q = "",
    depth = 0,
    st = 0,
    out = [];
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (c === q) q = "";
    else if (!q && (c === "'" || c === '"')) q = c;
    else if (!q && c === "[") depth++;
    else if (!q && c === "]") depth--;
    else if (!q && !depth && c === ",") {
      out.push(s.slice(st, i).trim());
      st = i + 1;
    }
  }
  if (s.trim()) out.push(s.slice(st).trim());
  return out;
}
function number(s) {
  s = s.trim();
  if (!/^(['"])./.test(s)) s = s.replace(/_/g, "");
  let neg = s.startsWith("-");
  if (neg || s.startsWith("+")) s = s.slice(1);
  if (/^[0-9][0-9a-f]*h$/i.test(s)) s = "0x" + s.slice(0, -1);
  if (/^'[^']'$/.test(s) || /^"[^"]"$/.test(s)) return BigInt(s.charCodeAt(1));
  if (!/^(?:\d+|0x[0-9a-f]+|0b[01]+)$/i.test(s))
    throw Error("Неизвестное число: " + s);
  return BigInt(s) * (neg ? -1n : 1n);
}
function parse(src) {
  const labels = {},
    dataLabels = {},
    mem = new Map(),
    ins = [];
  let section = ".text",
    addr = 0x402000n;
  function write(a, v, n) {
    for (let i = 0; i < n; i++)
      mem.set(a + BigInt(i), Number((U(v, n * 8) >> BigInt(i * 8)) & 255n));
  }
  src.split(/\r?\n/).forEach((raw, i) => {
    let line = strip(raw).trim();
    if (!line) return;
    let m = line.match(/^section\s+(\.\w+)/i);
    if (m) {
      section = m[1].toLowerCase();
      return;
    }
    if (/^(default\s+rel|global\s+\w+|bits\s+64)$/i.test(line)) return;
    m = line.match(/^([a-z_.$][\w.$]*):\s*(.*)$/i);
    if (m) {
      const name = m[1].toLowerCase();
      if (name in labels || name in dataLabels)
        throw Error("Строка " + (i + 1) + ": повтор метки " + name);
      if (section === ".text") labels[name] = ins.length;
      else dataLabels[name] = addr;
      line = m[2].trim();
      if (!line) return;
    }
    if (section !== ".text") {
      m = line.match(/^(db|dw|dd|dq|resb|resw|resd|resq)\s+(.+)$/i);
      if (!m)
        throw Error("Строка " + (i + 1) + ": неподдержанная директива данных");
      let d = m[1].toLowerCase(),
        n = defs[d];
      if (d.startsWith("res")) {
        let count = Number(number(m[2]));
        if (!Number.isSafeInteger(count) || count < 0 || count > 4096)
          throw Error("Неверный размер резерва");
        for (let j = 0; j < count * n; j++) mem.set(addr++, 0);
      } else
        for (const val of split(m[2])) {
          if (n === 1 && /^(['"]).*\1$/.test(val)) {
            for (const byte of new TextEncoder().encode(val.slice(1, -1)))
              mem.set(addr++, byte);
          } else {
            write(addr, number(val), n);
            addr += BigInt(n);
          }
        }
      return;
    }
    m = line.match(/^([a-z][a-z0-9]*)\s*(.*)$/i);
    if (!m) throw Error("Строка " + (i + 1) + ": неверная инструкция");
    ins.push({
      op: m[1].toLowerCase(),
      args: split(m[2]),
      line: i + 1,
      text: line,
    });
  });
  return { labels, dataLabels, mem, ins };
}
