import { algorithms } from './algorithms.mjs'

const FRAME = 40 // ms between two pictures of the array

// Sorts at `speed` operations per second (Infinity = as fast as possible),
// and sends a picture of the array to the page on every frame
self.onmessage = ({ data: { algorithm, array, speed } }) => {
  const steps = algorithms[algorithm](array)
  const start = performance.now()
  let operations = 0, index = 0, time = 0, done = false

  const work = () => {
    const from = performance.now()
    const target = speed === Infinity ? Infinity : (from - start) * speed / 1000

    while (!done && operations < target) {
      const step = steps.next()
      done = step.done
      if (done) break
      index = step.value
      operations++
      if (operations % 1024 === 0 && performance.now() - from > FRAME) break
    }

    time += performance.now() - from // sorting only, without the pictures and the pauses
    const picture = array.slice()
    self.postMessage({ picture, operations, index, time, done }, [picture.buffer])
    if (!done) setTimeout(work, speed === Infinity ? 0 : FRAME)
  }

  work()
}
