import { readPixels, reduceColors, toSvg } from './converter.mjs'

const MAX_SIDE = 192 // pixels, for the pixel art
const MAX_PIXELS = 1_000_000 // beyond, a pixel perfect SVG is too heavy for the browser
const MAX_TEXT = 500_000 // characters shown in the text area

const $ = id => document.getElementById(id)
const settings = $('settings'), width = $('width'), height = $('height'), colors = $('colors')

let image = null, svg = '', svgUrl = '', name = 'image', scheduled = 0

const formatBytes = bytes => bytes < 1024 ? `${bytes} B`
  : bytes < 1024 ** 2 ? `${(bytes / 1024).toFixed(1)} KB`
  : `${(bytes / 1024 ** 2).toFixed(1)} MB`

const preview = (src, alt) => Object.assign(new Image(), { src, alt })

const isPixelArt = () => settings.elements.mode.value === 'pixelart'

// Gives the pixel art the proportions of the image, as big as fits in w x h and in the sliders
const fit = (w, h) => {
  const { naturalWidth, naturalHeight } = image
  const scale = Math.min(Math.min(w, width.max) / naturalWidth, Math.min(h, height.max) / naturalHeight)
  width.value = Math.max(1, Math.round(naturalWidth * scale))
  height.value = Math.max(1, Math.round(naturalHeight * scale))
}

const showSettings = () => {
  $('pixelart-settings').hidden = !isPixelArt()
  $('width-value').textContent = `${width.value}px`
  $('height-value').textContent = `${height.value}px`
  $('colors-value').textContent = colors.value
}

const showResult = (error, colorCount) => {
  URL.revokeObjectURL(svgUrl)
  const blob = new Blob([svg], { type: 'image/svg+xml' })
  svgUrl = svg && URL.createObjectURL(blob)

  $('error').textContent = error
  $('svg-code').value = svg.length > MAX_TEXT ? '' : svg
  $('svg-code').placeholder = svg.length > MAX_TEXT ? 'Too long to be shown here: copy or download it.' : ''
  for (const id of ['preview-actual', 'preview-fixed']) {
    $(id).replaceChildren(svg ? preview(svgUrl, 'SVG preview') : 'Preview')
  }
  $('svg-size').textContent = svg && `${formatBytes(blob.size)}, ${colorCount} color${colorCount > 1 ? 's' : ''}`
  $('copy').disabled = $('download').disabled = !svg
}

const convert = () => {
  showSettings()
  if (!image) return

  svg = ''
  const { naturalWidth, naturalHeight } = image
  if (!isPixelArt() && naturalWidth * naturalHeight > MAX_PIXELS) {
    return showResult(`This image is too big for a pixel perfect SVG (${naturalWidth}x${naturalHeight}, 1 million pixels at most): use the pixel art mode.`)
  }

  const result = toSvg(isPixelArt()
    ? reduceColors(readPixels(image, width.valueAsNumber, height.valueAsNumber), colors.valueAsNumber)
    : readPixels(image, naturalWidth, naturalHeight))
  svg = result.svg
  showResult('', result.colors)
}

// At most one conversion per frame while a slider moves, always with its last value
const scheduleConvert = () => {
  cancelAnimationFrame(scheduled)
  scheduled = requestAnimationFrame(convert)
}

const load = async (blob, fileName = 'image') => {
  const next = preview(URL.createObjectURL(blob), 'Input image')
  try {
    await next.decode()
    if (!next.naturalWidth) throw new Error('No size')
  } catch {
    URL.revokeObjectURL(next.src)
    $('error').textContent = 'Your browser cannot read this image.'
    return
  }

  // Empties the inputs this image does not come from, so that they can be used again
  if (blob !== $('file').files[0]) $('file').value = ''
  if (blob instanceof File) $('base64').value = ''

  if (image) URL.revokeObjectURL(image.src)
  image = next
  name = fileName.replace(/\.[^.]+$/, '')
  $('input-preview').replaceChildren(image)
  $('input-size').textContent = `${image.naturalWidth}x${image.naturalHeight} pixels, ${formatBytes(blob.size)}`

  const side = Math.max(width.value, height.value) // the size chosen for the previous image
  width.max = Math.min(image.naturalWidth, MAX_SIDE)
  height.max = Math.min(image.naturalHeight, MAX_SIDE)
  fit(side, side)
  convert()
}

const loadFile = files => {
  const file = [...files].find(({ type }) => type.startsWith('image/'))
  if (file) load(file, file.name)
  else if (files.length) $('error').textContent = 'This file is not an image.'
}

$('file').addEventListener('change', ({ target }) => loadFile(target.files))

$('base64').addEventListener('input', async ({ target }) => {
  const data = target.value.trim()
  if (!data) return
  try {
    const response = await fetch(data.startsWith('data:') ? data : `data:image/png;base64,${data}`)
    load(await response.blob())
  } catch {
    $('error').textContent = 'This text is not a base64 image.'
  }
})

document.addEventListener('paste', event => {
  if (!event.clipboardData.files.length) return
  event.preventDefault()
  loadFile(event.clipboardData.files)
})

const setDropping = dropping => document.body.classList.toggle('dropping', dropping)
document.addEventListener('dragover', event => {
  event.preventDefault()
  setDropping(event.dataTransfer.types.includes('Files'))
})
document.addEventListener('dragleave', event => event.relatedTarget || setDropping(false))
document.addEventListener('drop', event => {
  event.preventDefault()
  setDropping(false)
  loadFile(event.dataTransfer.files)
})

settings.addEventListener('submit', event => event.preventDefault())
settings.addEventListener('input', ({ target }) => {
  if (image && $('lock-ratio').checked) {
    if (target === width) fit(width.value, Infinity)
    else if (target === height) fit(Infinity, height.value)
    else if (target === $('lock-ratio')) fit(width.value, height.value)
  }
  scheduleConvert()
})

$('copy').addEventListener('click', async ({ target }) => {
  await navigator.clipboard.writeText(svg)
  target.textContent = 'Copied!'
  setTimeout(() => target.textContent = 'Copy SVG', 1500)
})

$('download').addEventListener('click', () => {
  Object.assign(document.createElement('a'), { href: svgUrl, download: `${name}.svg` }).click()
})

$('year').textContent = new Date().getFullYear()
showSettings()
