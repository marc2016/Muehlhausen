import type { Unpacked } from './files'
import { fetchPicture } from './unpack'

const scope = self as unknown as {
  onmessage: (event: MessageEvent<string[]>) => void
  postMessage(data: Unpacked, transfer?: Transferable[]): void
}

scope.onmessage = ({ data: addresses }) => {
  Promise.all(addresses.map(fetchPicture)).then(
    (all) =>
      scope.postMessage(
        all,
        all.map((one) => one.buffer),
      ),
    // The game tries it itself.
    () => scope.postMessage(null),
  )
}
