const K = new Uint32Array([
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
  0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
  0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
  0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
  0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
  0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
  0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
]);

const INIT_H = new Uint32Array([
  0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a,
  0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19,
]);

function u32(arr: Uint32Array, idx: number): number {
  return Number(arr[idx]);
}

function rotr(value: number, bits: number): number {
  return (value >>> bits) | (value << (32 - bits));
}

function padMessage(data: Uint8Array): Uint8Array {
  const bitLen = data.length * 8;
  const totalLen = Math.ceil((data.length + 9) / 64) * 64;
  const padded = new Uint8Array(totalLen);
  padded.set(data);
  padded[data.length] = 0x80;
  const view = new DataView(padded.buffer);
  view.setUint32(totalLen - 8, Math.floor(bitLen / 0x100000000), false);
  view.setUint32(totalLen - 4, bitLen >>> 0, false);
  return padded;
}

function expandSchedule(view: DataView, offset: number): Uint32Array {
  const w = new Uint32Array(64);
  for (let i = 0; i < 16; i += 1) {
    w[i] = view.getUint32(offset + i * 4, false);
  }
  for (let i = 16; i < 64; i += 1) {
    const w15 = u32(w, i - 15);
    const w2 = u32(w, i - 2);
    const s0 = rotr(w15, 7) ^ rotr(w15, 18) ^ (w15 >>> 3);
    const s1 = rotr(w2, 17) ^ rotr(w2, 19) ^ (w2 >>> 10);
    w[i] = (u32(w, i - 16) + s0 + u32(w, i - 7) + s1) >>> 0;
  }
  return w;
}

function compressBlock(h: Uint32Array, w: Uint32Array): void {
  let a = u32(h, 0); let b = u32(h, 1); let c = u32(h, 2); let d = u32(h, 3);
  let e = u32(h, 4); let f = u32(h, 5); let g = u32(h, 6); let hh = u32(h, 7);
  for (let i = 0; i < 64; i += 1) {
    const s1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
    const ch = (e & f) ^ (~e & g);
    const t1 = (hh + s1 + ch + u32(K, i) + u32(w, i)) >>> 0;
    const s0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
    const maj = (a & b) ^ (a & c) ^ (b & c);
    const t2 = (s0 + maj) >>> 0;
    hh = g; g = f; f = e; e = (d + t1) >>> 0;
    d = c; c = b; b = a; a = (t1 + t2) >>> 0;
  }
  const vals = [a, b, c, d, e, f, g, hh];
  for (let i = 0; i < 8; i += 1) {
    h[i] = (u32(h, i) + Number(vals[i])) >>> 0;
  }
}

export function sha256Bytes(data: Uint8Array): Uint8Array {
  const padded = padMessage(data);
  const view = new DataView(padded.buffer);
  const h = new Uint32Array(INIT_H);
  for (let offset = 0; offset < padded.length; offset += 64) {
    compressBlock(h, expandSchedule(view, offset));
  }
  const out = new Uint8Array(32);
  const outView = new DataView(out.buffer);
  for (let i = 0; i < 8; i += 1) {
    outView.setUint32(i * 4, u32(h, i), false);
  }
  return out;
}

export function hashCanonicalSeed(parts: readonly (string | number)[]): number {
  const encoded = new TextEncoder().encode(JSON.stringify(parts));
  const digest = sha256Bytes(encoded);
  return new DataView(digest.buffer).getUint32(0, false);
}
