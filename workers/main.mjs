const RUNNERS = { quick: 'Quick sort', merge: 'Merge sort', heap: 'Heap sort', bubble: 'Bubble sort' }

const $ = id => document.getElementById(id)
const form = $('settings')
const format = new Intl.NumberFormat('en')
const ordinals = ['1st', '2nd', '3rd', '4th']

const DATA = {
  shuffled: n => shuffle(range(n)),
  almost: n => {
    const array = range(n)
    for (let i = 0; i < n / 20; i++) {
      const j = Math.floor(Math.random() * (n - 1))
      ;[array[j], array[j + 1]] = [array[j + 1], array[j]]
    }
    return array
  },
  reversed: n => range(n).reverse(),
  few: n => shuffle(range(n).map(i => Math.ceil(i / n * 8) / 8 * n)),
}

const range = n => Uint32Array.from({ length: n }, (_, i) => i + 1)

const shuffle = array => {
  for (let i = array.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[array[i], array[j]] = [array[j], array[i]]
  }
  return array
}

// One bar per value, or one per pixel when there are more values than pixels
const draw = (canvas, array, index = -1) => {
  const width = canvas.width = canvas.clientWidth * devicePixelRatio
  const height = canvas.height = canvas.clientHeight * devicePixelRatio
  const ctx = canvas.getContext('2d')
  const bars = Math.min(array.length, width)

  for (let i = 0; i < bars; i++) {
    const value = array[Math.floor(i * array.length / bars)] / array.length
    const x = Math.floor(i * width / bars)
    ctx.fillStyle = `hsl(${value * 300} 85% 52%)`
    ctx.fillRect(x, height * (1 - value), Math.ceil((i + 1) * width / bars) - x, height * value)
  }

  if (index < 0) return
  ctx.fillStyle = getComputedStyle(canvas).color
  ctx.fillRect(index * width / array.length, 0, Math.max(2, width / array.length), height)
}

const lanes = Object.entries(RUNNERS).map(([algorithm, name]) => {
  const lane = $('lane').content.firstElementChild.cloneNode(true)
  lane.querySelector('h2').textContent = name
  $('race').append(lane)
  return { algorithm, lane, canvas: lane.querySelector('canvas'), stats: lane.querySelector('p'), rank: lane.querySelector('b') }
})

let array

const stop = () => {
  for (const lane of lanes) {
    lane.worker?.terminate()
    lane.worker = null
  }
  $('start').textContent = 'Start the race'
}

// Ranked on what is displayed: the order of arrival also depends on how fast each worker starts
const rank = () => {
  const finished = lanes.filter(({ score }) => score !== undefined).sort((a, b) => a.score - b.score)
  finished.forEach((lane, i) => lane.rank.textContent = ordinals[i])
  if (finished.length === lanes.length) stop()
}

const prepare = () => {
  stop()
  array = DATA[form.elements.data.value](Number(form.elements.size.value))
  for (const lane of lanes) {
    lane.picture = array
    lane.score = undefined
    lane.stats.textContent = 'Ready'
    lane.rank.textContent = ''
    draw(lane.canvas, array)
  }
}

const start = () => {
  prepare()
  $('start').textContent = 'Stop'

  const speed = Number(form.elements.speed.value) // "Infinity" included
  for (const lane of lanes) {
    lane.worker = new Worker('worker.mjs', { type: 'module' })
    lane.worker.onmessage = ({ data: { picture, operations, index, time, done } }) => {
      lane.picture = picture
      draw(lane.canvas, picture, done ? -1 : index)
      const duration = speed === Infinity ? ` in ${time < 10 ? time.toFixed(1) : format.format(Math.round(time))} ms` : ''
      lane.stats.textContent = `${format.format(operations)} operations${duration}`
      if (!done) return

      lane.score = speed === Infinity ? time : operations
      rank()
    }
    lane.worker.postMessage({ algorithm: lane.algorithm, array, speed })
  }
}

form.addEventListener('submit', event => {
  event.preventDefault()
  if (lanes.some(({ worker }) => worker)) stop()
  else start()
})
form.addEventListener('change', prepare)
addEventListener('resize', () => lanes.forEach(({ canvas, picture }) => draw(canvas, picture)))

prepare()
