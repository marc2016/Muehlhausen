/** Marks squares of a map by their number, each with a single bit: a set of numbers takes many times as much memory. */
export class Marked {
  private readonly bits: Uint8Array
  private readonly first: number
  private readonly size: number

  /** Numbers from `first` on; what lies outside is ignored. */
  constructor(first: number, size: number) {
    this.first = first
    this.size = size
    this.bits = new Uint8Array(Math.ceil(size / 8))
  }

  add(n: number) {
    const at = n - this.first
    if (at >= 0 && at < this.size) this.bits[at >> 3] |= 1 << (at & 7)
  }

  has(n: number) {
    const at = n - this.first
    return (
      at >= 0 && at < this.size && (this.bits[at >> 3] & (1 << (at & 7))) !== 0
    )
  }
}
