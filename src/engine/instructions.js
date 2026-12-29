class VM extends MemoryCPU {
  flags(a, b, result, bits, kind) {
    let x = U(a, bits),
      y = U(b, bits),
      r = U(result, bits);
    this.f.ZF = Number(r === 0n);
    this.f.SF = Number(S(r, bits) < 0n);
    if (kind === "add") {
      this.f.CF = Number(x + y >= 1n << BigInt(bits));
      this.f.OF = Number(
        S(x, bits) >= 0n === S(y, bits) >= 0n &&
          S(x, bits) >= 0n !== S(r, bits) >= 0n,
      );
    } else if (kind === "sub") {
      this.f.CF = Number(x < y);
      this.f.OF = Number(
        S(x, bits) >= 0n !== S(y, bits) >= 0n &&
          S(x, bits) >= 0n !== S(r, bits) >= 0n,
      );
    } else {
      this.f.CF = 0;
      this.f.OF = 0;
    }
  }
  push(v) {
    this.r.rsp = U(this.r.rsp - 8n);
    if (this.r.rsp < 0x7f0000n || this.r.rsp >= 0x800000n)
      throw Error("Переполнение учебного стека");
    this.write(this.r.rsp, v, 64, true);
  }
  pop() {
    if (this.r.rsp >= 0x800000n) throw Error("Стек пуст");
    let v = this.read(this.r.rsp);
    this.r.rsp += 8n;
    return v;
  }
  jump(s) {
    s = s.toLowerCase();
    if (!(s in this.labels)) throw Error("Неизвестная метка " + s);
    this.pc = this.labels[s];
  }
  step() {
    if (this.done) return;
    if (this.steps >= 20000)
      throw Error("Лимит 20 000 инструкций: проверь условие цикла");
    if (this.pc < 0 || this.pc >= this.ins.length)
      throw Error("Выполнение вышло за границы кода. Нужен syscall exit.");
    let before = { ...this.r },
      i = this.ins[this.pc++],
      op = i.op,
      [a, b, c] = i.args,
      w = this.size(a) || this.size(b) || 64;
    this.last = i;
    this.steps++;
    try {
      if (
        [
          "mov",
          "lea",
          "add",
          "sub",
          "cmp",
          "test",
          "and",
          "or",
          "xor",
          "imul",
          "shl",
          "shr",
          "sar",
        ].includes(op) &&
        (!a || !b)
      )
        throw Error("Нужны два операнда");
      if (
        a &&
        b &&
        this.clean(a).startsWith("[") &&
        this.clean(b).startsWith("[")
      )
        throw Error("Два операнда памяти не поддерживаются в этой форме");
      if (
        ["add", "sub", "and", "or", "xor", "cmp", "test", "imul"].includes(
          op,
        ) &&
        this.size(a) &&
        this.size(b) &&
        this.size(a) !== this.size(b)
      )
        throw Error("Размеры операндов не совпадают");
      if (["push", "pop"].includes(op) && this.size(a) && this.size(a) !== 64)
        throw Error("В модели стек работает с qword");
      if (
        ["div", "idiv"].includes(op) &&
        !A[this.clean(a)] &&
        !this.clean(a).startsWith("[")
      )
        throw Error("Делитель должен быть в регистре или памяти");
      if (
        a &&
        this.clean(a).startsWith("[") &&
        !this.size(a) &&
        !this.size(b) &&
        !["push", "pop"].includes(op)
      )
        throw Error("Укажи размер памяти: byte, word, dword или qword");
      if (op === "mov") {
        const m = this.size(a),
          n = this.size(b);
        if (m && n && m !== n)
          throw Error("Размеры операндов MOV не совпадают");
        this.set(a, this.get(b, w), w);
      } else if (op === "lea") {
        if (!this.clean(b).startsWith("[") || !A[this.clean(a)])
          throw Error("LEA: регистр, [адрес]");
        this.set(a, this.addr(b), w);
      } else if (
        ["add", "sub", "cmp", "test", "and", "or", "xor"].includes(op)
      ) {
        let x = this.get(a, w),
          y = this.get(b, w),
          v =
            op === "add"
              ? x + y
              : op === "sub" || op === "cmp"
                ? x - y
                : op === "or"
                  ? x | y
                  : op === "xor"
                    ? x ^ y
                    : x & y;
        this.flags(
          x,
          y,
          v,
          w,
          op === "add" ? "add" : op === "sub" || op === "cmp" ? "sub" : "logic",
        );
        if (op !== "cmp" && op !== "test") this.set(a, v, w);
      } else if (op === "inc" || op === "dec" || op === "neg") {
        let x = this.get(a, w),
          cf = this.f.CF,
          v = op === "inc" ? x + 1n : op === "dec" ? x - 1n : -x;
        this.flags(
          op === "neg" ? 0n : x,
          op === "neg" ? x : 1n,
          v,
          w,
          op === "inc" ? "add" : "sub",
        );
        if (op !== "neg") this.f.CF = cf;
        this.set(a, v, w);
      } else if (op === "not") this.set(a, ~this.get(a, w), w);
      else if (op === "imul") {
        let x = S(this.get(c ? b : a, w), w),
          y = S(this.get(c || b, w), w),
          v = x * y;
        this.set(a, v, w);
        this.f.CF = this.f.OF = Number(S(v, w) !== v);
        this.f.SF = this.f.ZF = "?";
      } else if (op === "div" || op === "idiv") {
        if (w !== 64)
          throw Error("В учебном режиме поддержано только 64-битное деление");
        let num = (this.r.rdx << 64n) | this.r.rax,
          den = this.get(a, 64);
        if (op === "idiv") {
          num = S(num, 128);
          den = S(den);
        }
        if (den === 0n) throw Error("Деление на ноль");
        let quo = num / den,
          rem = num % den;
        if ((op === "idiv" ? S(quo) : U(quo)) !== quo)
          throw Error("Переполнение частного");
        this.r.rax = U(quo);
        this.r.rdx = U(rem);
        this.f = { ZF: "?", SF: "?", CF: "?", OF: "?" };
      } else if (op === "cqo") this.r.rdx = S(this.r.rax) < 0n ? U(-1n) : 0n;
      else if (["shl", "sal", "shr", "sar"].includes(op)) {
        let x = this.get(a, w),
          n = this.get(b, 8) & BigInt(w === 64 ? 63 : 31);
        if (n) {
          let v =
            op === "shl" || op === "sal"
              ? x << n
              : op === "sar"
                ? S(x, w) >> n
                : x >> n;
          this.flags(x, 0n, v, w, "logic");
          if (n <= BigInt(w))
            this.f.CF = Number(
              (op === "shl" || op === "sal"
                ? x >> BigInt(w - Number(n))
                : x >> (n - 1n)) & 1n,
            );
          if (n === 1n)
            this.f.OF =
              op === "shr"
                ? Number(S(x, w) < 0n)
                : op === "sar"
                  ? 0
                  : this.f.SF ^ this.f.CF;
          else this.f.OF = "?";
          if (n >= BigInt(w))
            this.f.CF = op === "sar" ? Number(S(x, w) < 0n) : "?";
          this.set(a, v, w);
        }
      } else if (op === "push") this.push(this.get(a, 64));
      else if (op === "pop") this.set(a, this.pop(), 64);
      else if (op === "call") {
        this.push(BigInt(this.pc));
        this.jump(a);
      } else if (op === "ret") {
        const p = this.pop();
        if (p >= BigInt(this.ins.length))
          throw Error("Неверный адрес возврата");
        this.pc = Number(p);
      } else if (op === "jmp") this.jump(a);
      else if (op === "loop") {
        this.r.rcx = U(this.r.rcx - 1n);
        if (this.r.rcx !== 0n) this.jump(a);
      } else if (op.startsWith("j")) {
        const { ZF: z, SF: s, CF: f, OF: o } = this.f,
          cond = {
            je: z,
            jz: z,
            jne: !z,
            jnz: !z,
            jg: !z && s === o,
            jge: s === o,
            jl: s !== o,
            jle: z || s !== o,
            ja: !f && !z,
            jae: !f,
            jb: f,
            jbe: f || z,
            jc: f,
            jnc: !f,
            js: s,
            jns: !s,
            jo: o,
            jno: !o,
          };
        const need =
          {
            je: "z",
            jne: "z",
            jz: "z",
            jnz: "z",
            jg: "zso",
            jge: "so",
            jl: "so",
            jle: "zso",
            ja: "fz",
            jae: "f",
            jb: "f",
            jbe: "fz",
            jc: "f",
            jnc: "f",
            js: "s",
            jns: "s",
            jo: "o",
            jno: "o",
          }[op] || "";
        if ([...need].some((k) => ({ z, s, f, o })[k] === "?"))
          throw Error(
            "Флаг не определён. Перед переходом используй CMP или TEST.",
          );
        if (!(op in cond)) throw Error("Переход не поддержан: " + op);
        if (cond[op]) this.jump(a);
      } else if (op === "syscall") {
        if (this.r.rax === 60n) this.done = true;
        else if (this.r.rax === 1n) {
          if (this.r.rdi !== 1n && this.r.rdi !== 2n)
            throw Error("Поддерживается вывод только в stdout/stderr");
          if (this.r.rdx > 4096n) throw Error("Слишком длинный вывод");
          let bytes = [];
          for (let j = 0n; j < this.r.rdx; j++)
            bytes.push(Number(this.read(this.r.rsi + j, 8)));
          this.output += new TextDecoder().decode(Uint8Array.from(bytes));
          this.r.rax = this.r.rdx;
          this.r.rcx = BigInt(this.pc);
        } else
          throw Error("Поддержаны только Linux syscall 1 (write) и 60 (exit)");
      } else if (op === "nop") {
      } else throw Error("Инструкция не поддержана: " + op);
    } catch (e) {
      throw Error("Строка " + i.line + " (" + i.text + "): " + e.message);
    }
    this.changed = R.filter((r) => before[r] !== this.r[r]);
    return i;
  }
  run() {
    while (!this.done) this.step();
    return this;
  }
  result(k) {
    return k.startsWith("[") ? this.read(this.addr(k), 64) : this.getreg(k);
  }
}
function check(src, test) {
  try {
    let vm = new VM(src, test.initial).run();
    let diff = [];
    for (let [k, v] of Object.entries(test.expected)) {
      let got = vm.result(k);
      if (got !== U(v))
        diff.push(
          k + ": ожидалось " + v + ", получено " + S(got) + " (" + H(got) + ")",
        );
    }
    if (test.output !== undefined && vm.output !== test.output)
      diff.push(
        "вывод: ожидалось " +
          JSON.stringify(test.output) +
          ", получено " +
          JSON.stringify(vm.output),
      );
    if (vm.r.rsp !== 0x800000n) diff.push("Стек не восстановлен");
    return {
      pass: !diff.length,
      detail: diff.join("; ") || "Все ожидаемые значения совпали",
      vm,
    };
  } catch (e) {
    return { pass: false, detail: e.message };
  }
}
