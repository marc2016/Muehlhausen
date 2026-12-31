import { GREY, IMAGES, type Unpacked } from './files'

/** In strips, because all at once would take a lot of memory for a moment. */
const STRIP = 256

async function unpack(address: string, grey: boolean) {
  const answer = await fetch(address)
  if (!answer.ok) throw new Error(`${address}: ${answer.status}`)
  const image = await createImageBitmap(await answer.blob(), {
      // The numbers as they are in the file.
      colorSpaceConversion: 'none',
      premultiplyAlpha: 'none',
    }),
    { width, height } = image,
    all = new Uint8ClampedArray(width * height * (grey ? 1 : 4)),
    g = new OffscreenCanvas(width, STRIP).getContext('2d', {
      willReadFrequently: true,
    })!
  for (let y = 0; y < height; y += STRIP) {
    const h = Math.min(STRIP, height - y)
    g.clearRect(0, 0, width, STRIP)
    g.drawImage(image, 0, -y)
    const { data } = g.getImageData(0, 0, width, h)
    if (!grey) all.set(data, y * width * 4)
    else
      for (let i = 0, o = y * width; i < width * h; i++)
        all[o + i] = data[i * 4]
  }
  image.close()
  return all
}

const scope = self as unknown as {
  onmessage: (event: MessageEvent<string[]>) => void
  postMessage(data: Unpacked, transfer?: Transferable[]): void
}

scope.onmessage = ({ data: addresses }) => {
  Promise.all(
    addresses.map((address, i) => unpack(address, GREY.includes(IMAGES[i]))),
  ).then(
    (all) =>
      scope.postMessage(
        Object.fromEntries(IMAGES.map((name, i) => [name, all[i]])) as Unpacked,
        all.map((one) => one.buffer),
      ),
    // An old browser: the game unpacks the pictures itself.
    () => scope.postMessage(null),
  )
}
