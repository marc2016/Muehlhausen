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
    if (!filter) {
      raw.set(from.subarray(y * (row + 1) + 1, (y + 1) * (row + 1)), y * row)
      continue
    }
    // Nothing is put into lists here: the map has millions of pixels.
    for (let i = 0; i < row; i++) {
      const o = y * row + i,
        a = i >= size ? raw[o - size] : 0,
        b = y ? raw[o - row] : 0,
        c = y && i >= size ? raw[o - row - size] : 0,
        pa = Math.abs(b - c),
        pb = Math.abs(a - c),
        pc = Math.abs(a + b - 2 * c)
      raw[o] =
        from[y * (row + 1) + 1 + i] +
        (filter === 1
          ? a
          : filter === 2
            ? b
            : filter === 3
              ? (a + b) >> 1
              : pa <= pb && pa <= pc
                ? a
                : pb <= pc
                  ? b
                  : c)
    }
  }
  for (let i = 0; i < width * height; i++)
    for (let k = 0; k < size; k++) out[i * 4 + k] = raw[i * size + k]
  return out
}

/** Reads a PNG without colours, as `land` and `walks` are, as one byte per pixel. */
export const grey = (file: string) => png(file).filter((_, i) => i % 4 === 0)
