/** Pointy-top axial hexes. Edge i matches DIRS[i] and the drawn polygon edge. */

export const DIRS: ReadonlyArray<readonly [number, number]> = [
  [+1, 0],
  [0, +1],
  [-1, +1],
  [-1, 0],
  [0, -1],
  [+1, -1],
];

export const HEX_SIZE = 32;

export function hexKey(q: number, r: number): number {
  return (q + 512) * 1024 + (r + 512);
}

export function hexDist(q1: number, r1: number, q2: number, r2: number): number {
  const dq = q1 - q2;
  const dr = r1 - r2;
  return Math.max(Math.abs(dq), Math.abs(dr), Math.abs(dq + dr));
}

export function hexToPixel(q: number, r: number, size = HEX_SIZE): { x: number; y: number } {
  return {
    x: size * (Math.sqrt(3) * q + (Math.sqrt(3) / 2) * r),
    y: size * (1.5 * r),
  };
}

export function pixelToHex(x: number, y: number, size = HEX_SIZE): { q: number; r: number } {
  const q = ((Math.sqrt(3) / 3) * x - (1 / 3) * y) / size;
  const r = ((2 / 3) * y) / size;
  return hexRound(q, r);
}

export function hexRound(q: number, r: number): { q: number; r: number } {
  const s = -q - r;
  let rq = Math.round(q);
  let rr = Math.round(r);
  let rs = Math.round(s);
  const qd = Math.abs(rq - q);
  const rd = Math.abs(rr - r);
  const sd = Math.abs(rs - s);
  if (qd > rd && qd > sd) rq = -rr - rs;
  else if (rd > sd) rr = -rq - rs;
  return { q: rq, r: rr };
}

export function lerpHex(q1: number, r1: number, q2: number, r2: number, t: number): { q: number; r: number } {
  return hexRound(q1 + (q2 - q1) * t, r1 + (r2 - r1) * t);
}

/** Odd-r offset rectangle → axial, used by the generator. */
export function oddrToAxial(col: number, row: number): { q: number; r: number } {
  const q = col - (row - (row & 1)) / 2;
  return { q, r: row };
}

export function dirIndex(dq: number, dr: number): number {
  return DIRS.findIndex((d) => d[0] === dq && d[1] === dr);
}

export function neighborQR(q: number, r: number, dir: number): { q: number; r: number } {
  const d = DIRS[dir];
  return { q: q + d[0], r: r + d[1] };
}
