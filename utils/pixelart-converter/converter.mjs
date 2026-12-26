// Image data in, SVG out. Pixels are read as 32-bit integers: 0xAABBGGRR
const channels = pixel => [pixel & 255, pixel >>> 8 & 255, pixel >>> 16 & 255]
const alpha = pixel => pixel >>> 24
const hex = value => value.toString(16).padStart(2, '0')

// Draws the image at the given size, without smoothing
export const readPixels = (image, width, height) => {
  const canvas = Object.assign(document.createElement('canvas'), { width, height })
  const ctx = canvas.getContext('2d')
  ctx.imageSmoothingEnabled = false
  ctx.drawImage(image, 0, 0, width, height)
  return { width, height, pixels: new Uint32Array(ctx.getImageData(0, 0, width, height).data.buffer) }
}

const nearest = (color, palette) => {
  let best = 0, bestDistance = Infinity
  for (let i = 0; i < palette.length; i++) {
    const r = color[0] - palette[i][0], g = color[1] - palette[i][1], b = color[2] - palette[i][2]
    const distance = r * r + g * g + b * b
    if (distance < bestDistance) {
      best = i
      bestDistance = distance
    }
  }
  return [best, bestDistance]
}

// Starts from the most frequent color, then adds the one the palette renders worst.
// No randomness: the same settings always give the same result.
export const createPalette = (colors, size) => {
  const palette = [colors.reduce((a, b) => b.count > a.count ? b : a).rgb]
  const distances = colors.map(() => Infinity)

  while (palette.length < size) {
    let worst = 0, worstError = -1
    colors.forEach(({ rgb, count }, i) => {
      distances[i] = Math.min(distances[i], nearest(rgb, palette.slice(-1))[1])
      if (distances[i] * count > worstError) [worst, worstError] = [i, distances[i] * count]
    })
    palette.push(colors[worst].rgb)
  }

  return palette
}

// K-means: moves each palette color to the average of the colors it stands for
export const refinePalette = (colors, palette, iterations = 20) => {
  for (let i = 0; i < iterations; i++) {
    const sums = palette.map(() => [0, 0, 0, 0])
    for (const { rgb, count } of colors) {
      const sum = sums[nearest(rgb, palette)[0]]
      for (let c = 0; c < 3; c++) sum[c] += rgb[c] * count
      sum[3] += count
    }

    const next = palette.map((rgb, p) => sums[p][3] ? rgb.map((_, c) => sums[p][c] / sums[p][3]) : rgb)
    const moved = next.some((rgb, p) => nearest(rgb, [palette[p]])[1] > 1)
    palette = next
    if (!moved) break
  }

  return palette.map(rgb => rgb.map(Math.round))
}

// The distinct colors of the image, transparency ignored: [{ pixel, count, rgb }]
export const countColors = ({ pixels }) => {
  const counts = new Map()
  for (const pixel of pixels) {
    if (alpha(pixel)) counts.set(pixel | 0xff000000, (counts.get(pixel | 0xff000000) ?? 0) + 1)
  }
  return [...counts].map(([pixel, count]) => ({ pixel, count, rgb: channels(pixel) }))
}

// Replaces each color of the image with the nearest one of the palette
export const applyPalette = ({ width, height, pixels }, colors, palette) => {
  const replacements = new Map(colors.map(({ pixel, rgb }) => {
    const [r, g, b] = palette[nearest(rgb, palette)[0]]
    return [pixel, 0xff000000 | b << 16 | g << 8 | r]
  }))
  return { width, height, pixels: pixels.map(pixel => alpha(pixel) && replacements.get(pixel | 0xff000000)) }
}

// Reduces the image to `size` opaque colors
export const reduceColors = (image, size) => {
  const colors = countColors(image)
  const palette = colors.length > size
    ? refinePalette(colors, createPalette(colors, size))
    : colors.map(({ rgb }) => rgb)
  return applyPalette(image, colors, palette)
}

// Merges neighbours of the same color into rectangles, then draws one path per color
export const toSvg = ({ width, height, pixels }) => {
  const left = pixels.map(pixel => alpha(pixel) && pixel) // 0 = nothing left to draw
  const paths = new Map()

  for (let i = 0; i < left.length; i++) {
    const pixel = left[i]
    if (!pixel) continue

    const x = i % width, y = (i - x) / width
    const isSolid = (start, length) => {
      for (let j = start; j < start + length; j++) if (left[j] !== pixel) return false
      return true
    }

    let w = 1, h = 1
    while (x + w < width && left[i + w] === pixel) w++
    while (y + h < height && isSolid(i + h * width, w)) h++
    for (let row = 0; row < h; row++) left.fill(0, i + row * width, i + row * width + w)

    if (!paths.has(pixel)) paths.set(pixel, [])
    paths.get(pixel).push(`M${x} ${y}h${w}v${h}h-${w}z`)
  }

  const content = [...paths].map(([pixel, rectangles]) => {
    const opacity = alpha(pixel) < 255 ? ` fill-opacity="${+(alpha(pixel) / 255).toFixed(3)}"` : ''
    return `<path fill="#${channels(pixel).map(hex).join('')}"${opacity} d="${rectangles.join('')}"/>`
  })

  return {
    colors: paths.size,
    svg: `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" shape-rendering="crispEdges">${content.join('')}</svg>`
  }
}
