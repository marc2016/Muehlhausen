/**
 * Reads the numbers in a PNG with eight bits per channel, and how many there are for
 * each pixel: one in a picture in shades of grey, otherwise three or four.
 *
 * Not with a canvas, although that is shorter: Safari changes a little what is
 * read from one, and in the pictures of the map every number has a meaning.
 */
export async function channels(
  file: ArrayBuffer,
): Promise<[all: Uint8ClampedArray, size: number]> {
  const bytes = new Uint8Array(file),
    view = new DataView(file),
    width = view.getUint32(16),
    height = view.getUint32(20),
    // Grey, red with green and blue, or these with transparency.
    size = { 0: 1, 2: 3, 6: 4 }[bytes[25]],
    parts: Uint8Array<ArrayBuffer>[] = []
  if (!size || bytes[24] !== 8 || bytes[28]) throw new Error('kind of picture')
  for (let at = 8; at < bytes.length;) {
    const long = view.getUint32(at)
    // "IDAT", the parts that hold the picture.
    if (view.getUint32(at + 4) === 0x49444154)
      parts.push(bytes.subarray(at + 8, at + 8 + long))
    at += long + 12
  }
  const packed = new Blob(parts)
      .stream()
      .pipeThrough(new DecompressionStream('deflate')),
    raw = new Uint8Array(await new Response(packed).arrayBuffer()),
    row = width * size
  if (raw.length !== (row + 1) * height) throw new Error('length of picture')
  // Each row begins with the way in which it differs from its neighbours.
  for (let y = 0; y < height; y++) {
    const from = y * (row + 1) + 1,
      to = from + row,
      up = y ? row + 1 : 0,
      filter = raw[from - 1]
    if (filter === 1)
      for (let i = from + size; i < to; i++) raw[i] += raw[i - size]
    else if (filter === 2 && up)
      for (let i = from; i < to; i++) raw[i] += raw[i - up]
    else if (filter === 3)
      for (let i = from; i < to; i++)
        raw[i] +=
          ((i < from + size ? 0 : raw[i - size]) + (up ? raw[i - up] : 0)) >> 1
    else if (filter === 4) paeth(raw, from, to, size, up)
  }
  // The rows without what stood before each of them
  for (let y = 0; y < height; y++) {
    const from = y * (row + 1) + 1
    raw.copyWithin(y * row, from, from + row)
  }
  return [new Uint8ClampedArray(raw.buffer, 0, row * height), size]
}

/** What is most of the work: a pixel is like the one to the left, above, or between. */
function paeth(
  raw: Uint8Array,
  from: number,
  to: number,
  size: number,
  up: number,
) {
  for (let channel = 0; channel < size; channel++) {
    let a = 0,
      c = 0
    for (let i = from + channel; i < to; i += size) {
      const b = up ? raw[i - up] : 0
      let like = a
      // Where two are the same, it is always the third: that is so nearly everywhere.
      if (a === c) like = b
      else if (b !== c) {
        const pa = Math.abs(b - c),
          pb = Math.abs(a - c),
          pc = Math.abs(a + b - 2 * c)
        like = pa <= pb && pa <= pc ? a : pb <= pc ? b : c
      }
      const own = raw[i]
      a = own ? (raw[i] = own + like) & 255 : (raw[i] = like)
      c = b
    }
  }
}

/** The numbers in a PNG: one for each pixel of a picture in shades of grey, otherwise four. */
export async function unpack(file: ArrayBuffer): Promise<Uint8ClampedArray> {
  const [all, size] = await channels(file)
  if (size !== 3) return all
  const out = new Uint8ClampedArray((all.length / 3) * 4)
  for (let i = 0, o = 0; i < all.length; i += 3, o += 4) {
    out[o] = all[i]
    out[o + 1] = all[i + 1]
    out[o + 2] = all[i + 2]
    out[o + 3] = 255
  }
  return out
}

/** The width and the height of a PNG in pixels. */
export function sizeOf(file: ArrayBuffer): [width: number, height: number] {
  const view = new DataView(file)
  return [view.getUint32(16), view.getUint32(20)]
}
