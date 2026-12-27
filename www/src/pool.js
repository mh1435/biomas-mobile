export class ObjectPool {
  constructor(factory, size) {
    if (typeof factory === "number") [factory,size] = [size || (() => ({})), factory]
    if (!Number.isInteger(size) || size < 0) throw new RangeError('Invalid pool size')
    this.items = Array.from({length:size}, (_,i) => factory(i))
    this.indices = new Map(this.items.map((item,i) => [item,i]))
    if (this.indices.size !== size) throw new Error('Factory must return unique objects')
    this.count = 0
  }

  acquire() {
    return this.count === this.items.length ? null : this.items[this.count++]
  }

  release(obj) {
    const index = this.indices.get(obj)
    if (index === undefined || index >= this.count) return false
    const last = this.items[--this.count]
    this.items[index] = last
    this.items[this.count] = obj
    this.indices.set(last,index)
    this.indices.set(obj,this.count)
    return true
  }

  // Reverse iteration allows the callback to release its current object.
  forEachActive(fn) {
    for (let i=this.count-1; i>=0; i--) fn(this.items[i])
  }

  reset() { this.count = 0 }
}
