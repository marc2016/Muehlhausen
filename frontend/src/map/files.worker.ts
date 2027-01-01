import { fetchGround, type Unpacked } from './files'
import { buffersOf } from './squares'

const scope = self as unknown as {
  onmessage: (event: MessageEvent<string[]>) => void
  postMessage(data: Unpacked, transfer?: Transferable[]): void
}

scope.onmessage = ({ data: addresses }) => {
  fetchGround(addresses).then(
    (ground) => scope.postMessage(ground, buffersOf(ground)),
    // The game tries it itself.
    () => scope.postMessage(null),
  )
}
