import { qrcode, stringToBytes } from './qrcode-generator.mjs'

const QUIET_ZONE = 4 // light modules required around the code

const $ = id => document.getElementById(id)
const form = $('qr-form'), canvas = $('qr'), svgContent = $('svg-content'), error = $('qr-error')
const downloads = [$('download-png'), $('download-svg')]

// The library works on Latin-1 by default: accents, emojis, etc. need UTF-8
qrcode.stringToBytes = text => [...new TextEncoder().encode(text)]

const createMatrix = (value, level) => {
  const qr = qrcode(0, level) // 0 = smallest version that holds the data
  qr.addData(value)
  qr.make()

  const count = qr.getModuleCount()
  return Array.from({ length: count }, (_, y) => Array.from({ length: count }, (_, x) => qr.isDark(y, x)))
}

// Horizontal runs of dark modules: { x, y, length }
const darkRuns = matrix => matrix.flatMap((row, y) => {
  const runs = []
  row.forEach((dark, x) => {
    if (!dark) return
    if (row[x - 1]) runs.at(-1).length++
    else runs.push({ x, y, length: 1 })
  })
  return runs
})

const drawPng = (matrix, size) => {
  const modules = matrix.length + 2 * QUIET_ZONE
  const scale = Math.max(1, Math.floor(size / modules)) // whole pixels keep the edges sharp
  canvas.width = canvas.height = Math.max(size, modules)
  const offset = Math.floor((canvas.width - matrix.length * scale) / 2)

  const ctx = canvas.getContext('2d')
  ctx.fillStyle = '#fff'
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  ctx.fillStyle = '#000'
  for (const { x, y, length } of darkRuns(matrix)) {
    ctx.fillRect(offset + x * scale, offset + y * scale, length * scale, scale)
  }
}

// One unit per module and a single path: the file weighs the same at any size
const createSvg = (matrix, size) => {
  const modules = matrix.length + 2 * QUIET_ZONE
  const path = darkRuns(matrix)
    .map(({ x, y, length }) => `M${x + QUIET_ZONE} ${y + QUIET_ZONE}h${length}v1h-${length}z`)
    .join('')

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${modules} ${modules}" shape-rendering="crispEdges"><path fill="#fff" d="M0 0h${modules}v${modules}H0z"/><path fill="#000" d="${path}"/></svg>`
}

const render = () => {
  const value = $('qr-value').value
  const size = Math.round($('qr-size').valueAsNumber)
  if (!(size >= $('qr-size').min && size <= $('qr-size').max)) return // still typing

  try {
    const matrix = createMatrix(value, $('qr-error-correction').value)
    drawPng(matrix, size)
    svgContent.innerHTML = createSvg(matrix, size)
    error.textContent = ''
  } catch {
    canvas.width = canvas.height = 0
    svgContent.innerHTML = ''
    error.textContent = `Too much data for a QR code (${stringToBytes(value).length} bytes): shorten it or lower the error correction.`
  }

  for (const button of downloads) button.disabled = !!error.textContent
}

const download = (blob, name) => {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 1000)
}

$('download-png').addEventListener('click', () => canvas.toBlob(blob => download(blob, 'qr-code.png')))
$('download-svg').addEventListener('click', () => {
  download(new Blob([svgContent.innerHTML], { type: 'image/svg+xml' }), 'qr-code.svg')
})
form.addEventListener('input', render)
form.addEventListener('submit', event => event.preventDefault())

$('qr-value').value = window.location
render()
