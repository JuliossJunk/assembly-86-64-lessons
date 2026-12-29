class MemoryCPU extends CPU {
  addr(s) {
    s = this.clean(s)
      .replace(/^\[|\]$/g, "")
      .replace(/^rel\s+/, "")
      .replace(/\s+/g, "");
    if (!s) throw Error("Пустой адрес");
    let vals = s.match(/[+-]?[^+-]+/g) || [];
    let acc = 0n;
    for (let term of vals) {
      let sign = term[0] === "-" ? -1n : 1n;
      term = term.replace(/^[+-]/, "");
      let factors = term.split("*");
      let v = 1n;
      for (let token of factors) {
        if (A[token]) v *= this.getreg(token);
        else if (token in this.dataLabels) v *= this.dataLabels[token];
        else v *= number(token);
      }
      acc += sign * v;
    }
    return U(acc);
  }
  read(a, b = 64) {
    let v = 0n;
    for (let i = 0; i < b / 8; i++) {
      const k = a + BigInt(i);
      if (!this.mem.has(k))
        throw Error("Чтение вне выделенной памяти: " + H(k));
      v |= BigInt(this.mem.get(k)) << BigInt(8 * i);
    }
    return v;
  }
  write(a, v, b = 64, stack = false) {
    for (let i = 0; i < b / 8; i++) {
      const k = a + BigInt(i);
      if (!this.mem.has(k) && !stack)
        throw Error("Запись вне выделенной памяти: " + H(k));
      this.mem.set(k, Number((U(v, b) >> BigInt(i * 8)) & 255n));
    }
  }
  get(s, b = 64) {
    if (s && /^(['"]).\1$/.test(s.trim())) return U(number(s.trim()), b);
    if (!s) throw Error("Отсутствует операнд");
    s = this.clean(s);
    if (A[s]) return this.getreg(s);
    if (s.startsWith("[") && s.endsWith("]")) return this.read(this.addr(s), b);
    if (s in this.dataLabels) return this.dataLabels[s];
    return U(number(s), b);
  }
  set(s, v, b = 64) {
    s = this.clean(s);
    if (A[s]) this.setreg(s, v);
    else if (s.startsWith("[") && s.endsWith("]"))
      this.write(this.addr(s), v, b);
    else throw Error("Неверное назначение: " + s);
  }
}
