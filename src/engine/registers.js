const R = [
    "rax",
    "rbx",
    "rcx",
    "rdx",
    "rsi",
    "rdi",
    "rbp",
    "rsp",
    ...Array.from({ length: 8 }, (_, i) => "r" + (i + 8)),
  ],
  A = {};
for (const r of R) A[r] = [r, 64, 0];
for (const [r, e, w, l, h] of [
  ["rax", "eax", "ax", "al", "ah"],
  ["rbx", "ebx", "bx", "bl", "bh"],
  ["rcx", "ecx", "cx", "cl", "ch"],
  ["rdx", "edx", "dx", "dl", "dh"],
  ["rsi", "esi", "si", "sil"],
  ["rdi", "edi", "di", "dil"],
  ["rbp", "ebp", "bp", "bpl"],
  ["rsp", "esp", "sp", "spl"],
]) {
  A[e] = [r, 32, 0];
  A[w] = [r, 16, 0];
  A[l] = [r, 8, 0];
  if (h) A[h] = [r, 8, 8];
}
for (let i = 8; i < 16; i++) {
  const r = "r" + i;
  A[r + "d"] = [r, 32, 0];
  A[r + "w"] = [r, 16, 0];
  A[r + "b"] = [r, 8, 0];
}
const U = (v, b = 64) => BigInt.asUintN(b, BigInt(v)),
  S = (v, b = 64) => BigInt.asIntN(b, BigInt(v)),
  H = (v, n = 1) => "0x" + U(v).toString(16).toUpperCase().padStart(n, "0");
const opSizes = { byte: 8, word: 16, dword: 32, qword: 64 },
  defs = { db: 1, dw: 2, dd: 4, dq: 8, resb: 1, resw: 2, resd: 4, resq: 8 };
