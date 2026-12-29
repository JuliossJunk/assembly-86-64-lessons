class CPU {
  constructor(src, initial = {}) {
    Object.assign(this, parse(src));
    this.r = Object.fromEntries(R.map((r) => [r, 0n]));
    this.r.rsp = 0x800000n;
    this.f = { ZF: 0, SF: 0, CF: 0, OF: 0 };
    this.pc = this.labels._start ?? 0;
    this.steps = 0;
    this.done = false;
    this.output = "";
    this.last = null;
    this.changed = [];
    for (const [k, v] of Object.entries(initial)) this.setreg(k, v);
  }
  getreg(name) {
    let a = A[name.toLowerCase()];
    if (!a) throw Error("Неизвестный регистр " + name);
    return U(this.r[a[0]] >> BigInt(a[2]), a[1]);
  }
  setreg(name, v) {
    let a = A[name.toLowerCase()];
    if (!a) throw Error("Неизвестный регистр " + name);
    let [r, b, o] = a;
    v = U(v, b);
    let mask = ((1n << BigInt(b)) - 1n) << BigInt(o);
    this.r[r] = b >= 32 ? U(v) : U((this.r[r] & ~mask) | (v << BigInt(o)));
  }
  size(s) {
    const a = A[s?.trim().toLowerCase()];
    if (a) return a[1];
    const m = s
      ?.trim()
      .toLowerCase()
      .match(/^(byte|word|dword|qword)\s+/);
    return m ? opSizes[m[1]] : 0;
  }
  clean(s) {
    return s
      .trim()
      .toLowerCase()
      .replace(/^(byte|word|dword|qword)\s+(ptr\s+)?/, "");
  }
}
