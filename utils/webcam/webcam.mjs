import { applyPalette, countColors, createPalette, refinePalette } from '../pixelart-converter/converter.mjs'

const WIDTH = 96      // pixels across the pixel art
const COLORS = 16
const INTERVAL = 66   // ms between two pictures

const ERRORS = {
  NotAllowedError: 'The page is not allowed to use the webcam: change it in the site settings of your browser.',
  NotFoundError: 'No webcam found.',
  NotReadableError: 'The webcam is already used by another application.',
}

const $ = id => document.getElementById(id)
const video = $('webcam'), canvas = $('pixels'), button = $('pixel-art')
const ctx = canvas.getContext('2d', { willReadFrequently: true })

let enabled = false, palette = null, last = 0

const draw = now => {
  if (!enabled) return
  requestAnimationFrame(draw)
  if (now - last < INTERVAL || !video.videoWidth) return
  last = now

  const width = WIDTH, height = Math.round(WIDTH * video.videoHeight / video.videoWidth)
  if (canvas.height !== height || canvas.width !== width) Object.assign(canvas, { width, height })
  ctx.drawImage(video, 0, 0, width, height)

  const data = ctx.getImageData(0, 0, width, height)
  const pixels = new Uint32Array(data.data.buffer)
  const image = { width, height, pixels }
  const colors = countColors(image)

  // The palette follows the picture from one frame to the next: a new one each time would flicker
  palette = refinePalette(colors, palette ?? createPalette(colors, COLORS), 2)
  pixels.set(applyPalette(image, colors, palette).pixels)
  ctx.putImageData(data, 0, 0)
}

button.addEventListener('click', () => {
  enabled = !enabled
  palette = null
  canvas.hidden = !enabled
  button.setAttribute('aria-pressed', enabled)
  if (enabled) requestAnimationFrame(draw)
})

try {
  // mediaDevices only exists on https and localhost
  if (!navigator.mediaDevices) throw new Error('The webcam needs a secure page (https).')
  video.srcObject = await navigator.mediaDevices.getUserMedia({ video: true })
  button.disabled = false
} catch (error) {
  $('message').textContent = ERRORS[error.name] ?? error.message
}
