// Each algorithm sorts the array in place, and yields the index it works on
// after every comparison and every write: whoever runs it sets the pace.

const swap = (array, i, j) => {
  const value = array[i]
  array[i] = array[j]
  array[j] = value
}

function* bubble(array) {
  for (let end = array.length - 1, lastSwap; end > 0; end = lastSwap) {
    lastSwap = 0
    for (let i = 0; i < end; i++) {
      yield i
      if (array[i] > array[i + 1]) {
        swap(array, i, i + 1)
        lastSwap = i
        yield i + 1
      }
    }
  }
}

function* sink(array, parent, end) {
  for (let child; (child = 2 * parent + 1) < end; parent = child) {
    yield child
    if (child + 1 < end && array[child + 1] > array[child]) child++
    yield parent
    if (array[parent] >= array[child]) return
    swap(array, parent, child)
    yield child
  }
}

function* heap(array) {
  for (let i = (array.length >> 1) - 1; i >= 0; i--) yield* sink(array, i, array.length)
  for (let end = array.length - 1; end > 0; end--) {
    swap(array, 0, end)
    yield end
    yield* sink(array, 0, end)
  }
}

function* merge(array) {
  for (let width = 1; width < array.length; width *= 2) {
    for (let start = 0; start + width < array.length; start += 2 * width) {
      const left = array.slice(start, start + width)
      const end = Math.min(start + 2 * width, array.length)
      let l = 0, r = start + width
      for (let i = start; l < left.length; i++) {
        yield i
        array[i] = r < end && array[r] < left[l] ? array[r++] : left[l++]
        yield i
      }
    }
  }
}

function* quick(array) {
  const ranges = [[0, array.length - 1]]
  while (ranges.length) {
    const [low, high] = ranges.pop()
    if (low >= high) continue

    const pivot = array[(low + high) >> 1]
    let i = low, j = high
    while (i <= j) {
      for (yield i; array[i] < pivot; i++) yield i
      for (yield j; array[j] > pivot; j--) yield j
      if (i <= j) {
        swap(array, i, j)
        yield i
        i++
        j--
      }
    }
    ranges.push([i, high], [low, j])
  }
}

export const algorithms = { quick, merge, heap, bubble }
