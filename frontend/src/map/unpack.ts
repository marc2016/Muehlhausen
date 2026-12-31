/**
 * Reads the numbers in a PNG with eight bits per channel: one for each pixel of
 * a picture in shades of grey, otherwise four.
 *
 * Not with a canvas, although that is shorter: Safari changes a little what is
 * read from one, and in the pictures of the map every number has a meaning.
 */
export async function unpack(file: ArrayBuffer): Promise<Uint8ClampedArray> {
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
    else if (filter === 3 || filter === 4)
      for (let i = from; i < to; i++) {
        const first = i < from + size,
          a = first ? 0 : raw[i - size],
          b = up ? raw[i - up] : 0
        if (filter === 3) {
          raw[i] += (a + b) >> 1
          continue
        }
        const c = first || !up ? 0 : raw[i - up - size],
          pa = Math.abs(b - c),
          pb = Math.abs(a - c),
          pc = Math.abs(a + b - 2 * c)
        raw[i] += pa <= pb && pa <= pc ? a : pb <= pc ? b : c
      }
  }
  const bytesOut = size === 1 ? 1 : 4,
    all = new Uint8ClampedArray(width * height * bytesOut)
  for (let y = 0; y < height; y++) {
    const from = y * (row + 1) + 1,
      to = y * width * bytesOut
    if (size !== 3) all.set(raw.subarray(from, from + row), to)
    else
      for (let i = from, o = to; i < from + row; i += 3, o += 4) {
        all[o] = raw[i]
        all[o + 1] = raw[i + 1]
        all[o + 2] = raw[i + 2]
        all[o + 3] = 255
      }
  }
  return all
}

/** Fetches a picture and reads its numbers. */
export async function fetchPicture(address: string) {
  const answer = await fetch(address)
  if (!answer.ok) throw new Error(`${address}: ${answer.status}`)
  return unpack(await answer.arrayBuffer())
}
