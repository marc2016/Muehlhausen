import { readFileSync } from 'node:fs'
import { inflateSync } from 'node:zlib'

// For the tests that need the real map: they run without a browser.

/** Reads a PNG with eight bits per channel, as four bytes per pixel. */
export function png(file: string) {
  const data = readFileSync(file),
    width = data.readUInt32BE(16),
    height = data.readUInt32BE(20),
    size = { 0: 1, 2: 3, 6: 4 }[data[25]]!,
    parts: Buffer[] = []
  for (let at = 8; at < data.length;) {
    const long = data.readUInt32BE(at)
    if (data.toString('latin1', at + 4, at + 8) === 'IDAT')
      parts.push(data.subarray(at + 8, at + 8 + long))
    at += long + 12
  }
  const from = inflateSync(Buffer.concat(parts)),
    row = width * size,
    raw = new Uint8Array(row * height),
    out = new Uint8ClampedArray(width * height * 4).fill(255)
  for (let y = 0; y < height; y++) {
    const filter = from[y * (row + 1)]
    for (let i = 0; i < row; i++) {
      const o = y * row + i,
        a = i >= size ? raw[o - size] : 0,
        b = y ? raw[o - row] : 0,
        c = y && i >= size ? raw[o - row - size] : 0,
        p = a + b - c,
        [pa, pb, pc] = [a, b, c].map((n) => Math.abs(p - n)),
        paeth = pa <= pb && pa <= pc ? a : pb <= pc ? b : c
      raw[o] =
        from[y * (row + 1) + 1 + i] + [0, a, b, (a + b) >> 1, paeth][filter]
    }
  }
  for (let i = 0; i < width * height; i++)
    for (let k = 0; k < size; k++) out[i * 4 + k] = raw[i * size + k]
  return out
}
