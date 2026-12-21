'use strict'

// Settings (sizes in CSS pixels)
const CELL_SIZE = 8
const SPAWN_RATE = 30                 // new blobs per second, all the time: they pile up when few are caught
const BLOB_LIMIT = 0.25               // safety: at most this share of the free cells holds a blob
const BLOB_SPEED = 30                 // cells per second
const FIELD_INTERVAL = 50             // ms, minimum delay between two distance-field updates
const RING_RADIUS = 25
const CATCH_DISTANCE = (RING_RADIUS - 3) / CELL_SIZE // in cells: a blob this close to the target is caught
const BURST_DURATION = 450            // ms
const AUTO_AFTER = 5000               // ms without moving the mouse before the target wanders by itself
const AUTO_SPEED = 160                // speed of the wandering target
const COUNTERS_INTERVAL = 100         // ms between two updates of the counters
const EPSILON = 1e-4
const CROWD_COST = 4                           // extra cost, in cells, to cross a cell that is always occupied
const CROWD_INTERVAL = 150                     // ms between two crowd updates (and field recomputations)
const CROWD_SMOOTHING = 0.3                    // share of the new occupancy in the crowd average

// Maze: rooms of (MAZE_ROOM - 1) free cells, separated by walls one cell thick
const MAZE_ROOM = 6
const MAZE_LOOPS = 0.15               // share of walls opened on top of the perfect maze, to make loops
const WALL_STEP = 60                  // ms to add or remove one cell of wall
const WALL_PAUSE = 400                // ms between two wall changes
const WALL_PATIENCE = 2000            // ms a growing wall waits for a blob in its way, before it gives up

// Grid: share of the distance colour that shows through
const GRID_LINE = 0.35
const GRID_FILL = 0.06

// Distance colours: one smooth ramp from the cursor (NEAR_HUE) to the farthest cell (FAR_HUE)
const NEAR_HUE = 335
const FAR_HUE = 200

// Light and dark themes, after the system setting
const THEMES = {
  light: { veil: [255, 255, 255], wall: [47, 52, 59], ring: '#16181d', saturation: 0.75, lightness: 0.5 },
  dark: { veil: [17, 19, 22], wall: [120, 126, 136], ring: '#eceef1', saturation: 0.7, lightness: 0.62 },
}
const darkScheme = window.matchMedia('(prefers-color-scheme: dark)')
let theme = darkScheme.matches ? THEMES.dark : THEMES.light

// The 8 neighbours of a cell: offsets and cost of the step
const NX = [-1, 1, 0, 0, -1, 1, -1, 1]
const NY = [0, 0, -1, 1, -1, -1, 1, 1]
const NCOST = [1, 1, 1, 1, Math.SQRT2, Math.SQRT2, Math.SQRT2, Math.SQRT2]

const canvasFront = document.createElement('canvas')
const ctxFront = canvasFront.getContext('2d')

const canvasBack = document.createElement('canvas')
const ctxBack = canvasBack.getContext('2d')

const aliveOutput = document.getElementById('alive')
const caughtOutput = document.getElementById('caught')

// The distance field, one pixel per cell, scaled up onto the background
const fieldCanvas = document.createElement('canvas')
const fieldCtx = fieldCanvas.getContext('2d')
let fieldImage = null
let gridPattern = null

// The walls, one pixel per cell, drawn over the grid
const wallCanvas = document.createElement('canvas')
const wallCtx = wallCanvas.getContext('2d')
let wallImage = null

const hslToRgb = (h, s, l) => {
  const f = n => {
    const k = (n + h / 30) % 12
    return Math.round((l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1))) * 255)
  }
  return [f(0), f(8), f(4)]
}

// Distance ramp: 256 RGB steps, rebuilt with the theme
const RAMP_RGB = new Uint8Array(256 * 3)
const buildRamp = () => {
  for (let i = 0; i < 256; i++) {
    RAMP_RGB.set(hslToRgb(NEAR_HUE + (FAR_HUE - NEAR_HUE) * i / 255, theme.saturation, theme.lightness), i * 3)
  }
}
buildRamp()

// Grid state
let dpr = 1, cellPx = CELL_SIZE, cols = 0, rows = 0
let dist = new Float32Array(0)     // cost from each cell to the target, crowds included
let len = new Float32Array(0)      // length of that path, in cells
let crowd = new Float32Array(0)    // average occupancy of each cell
let lastCrowd = -Infinity
let wall = new Uint8Array(0)       // 1 on a wall
let occupied = new Uint8Array(0)   // 1 when a blob stands on the cell or is moving into it
let done = new Uint8Array(0)       // Dijkstra: cell already settled
let heapCells = new Int32Array(0)  // Dijkstra: priority queue (binary heap)
let heapKeys = new Float32Array(0)
let targetCell = -1, lastFieldUpdate = -Infinity, fieldDirty = false

// Maze state: rooms, the wall segments between them, and the change in progress
let roomCols = 0, roomRows = 0
let segments = []                  // { rooms: [a, b], cells, pillars, open }
let roomSegments = []              // room index → its segments
let pillarSegments = new Map()     // pillar cell → the segments that touch it
let change = null, nextChangeAt = 0, closeNext = true

// Animation state
const mouse = { x: 40, y: 40 } // device pixels
let blobs = [], bursts = []
let caught = 0, ringPulse = 0
let lastFrame = 0, spawnBudget = 0, lastCounters = -Infinity
let freeCells = 0

// Who moves the target: the mouse, or the target itself when the mouse is idle, away or absent (touch screens)
let mouseInside = false, lastMouseMove = -Infinity, waypoint = null

const cellX = cell => cell % cols
const cellY = cell => Math.floor(cell / cols)

// Device pixels → cell index, or -1 when outside the grid
const cellAt = (x, y) => {
  const cx = Math.floor(x / cellPx), cy = Math.floor(y / cellPx)
  return cx >= 0 && cx < cols && cy >= 0 && cy < rows ? cy * cols + cx : -1
}

const moveTargetRandomly = () => {
  mouse.x = Math.floor(Math.random() * canvasBack.width)
  mouse.y = Math.floor(Math.random() * canvasBack.height)
}

// A diagonal step may not squeeze between two walls touching by a corner, nor graze a wall
const cutsCorner = (x, y, k) => k >= 4 && (wall[y * cols + x + NX[k]] || wall[(y + NY[k]) * cols + x])

// Dijkstra from the target cell, around the walls: fills `dist` with the cheapest cost to it, where crowded
// cells cost more so that blobs behind a jam take another way, and `len` with the length of that path
const computeField = (source) => {
  dist.fill(Infinity)
  done.fill(0)
  dist[source] = 0
  len.fill(Infinity)
  len[source] = 0
  heapCells[0] = source
  heapKeys[0] = 0
  let size = 1

  while (size > 0) {
    // Pop the closest cell
    const cell = heapCells[0], key = heapKeys[0]
    size--
    if (size > 0) {
      const lastCell = heapCells[size], lastKey = heapKeys[size]
      let i = 0
      for (;;) {
        let child = 2 * i + 1
        if (child >= size) break
        if (child + 1 < size && heapKeys[child + 1] < heapKeys[child]) child++
        if (heapKeys[child] >= lastKey) break
        heapCells[i] = heapCells[child]
        heapKeys[i] = heapKeys[child]
        i = child
      }
      heapCells[i] = lastCell
      heapKeys[i] = lastKey
    }
    if (done[cell]) continue
    done[cell] = 1

    // Relax its neighbours
    const x = cellX(cell), y = (cell - x) / cols
    for (let k = 0; k < 8; k++) {
      const nx = x + NX[k], ny = y + NY[k]
      if (nx < 0 || nx >= cols || ny < 0 || ny >= rows) continue
      const next = ny * cols + nx
      if (wall[next] || done[next] || cutsCorner(x, y, k)) continue
      const d = key + NCOST[k] * (1 + CROWD_COST * crowd[next])
      if (d >= dist[next]) continue
      dist[next] = d
      len[next] = len[cell] + NCOST[k]

      // Push
      let i = size++
      while (i > 0) {
        const parent = (i - 1) >> 1
        if (heapKeys[parent] <= d) break
        heapCells[i] = heapCells[parent]
        heapKeys[i] = heapKeys[parent]
        i = parent
      }
      heapCells[i] = next
      heapKeys[i] = d
    }
  }
}

// Background: one colour per cell, drawn in one go, then the grid, then the walls
const drawField = () => {
  let maxDist = 0
  freeCells = 0
  for (let i = 0; i < dist.length; i++) {
    if (wall[i]) continue
    freeCells++
    if (len[i] !== Infinity && len[i] > maxDist) maxDist = len[i]
  }
  const scale = 255 / Math.max(maxDist, 1)

  const data = fieldImage.data, walls = wallImage.data, [wr, wg, wb] = theme.wall
  for (let i = 0, o = 0; i < dist.length; i++, o += 4) {
    if (wall[i]) {
      walls[o] = wr
      walls[o + 1] = wg
      walls[o + 2] = wb
      walls[o + 3] = 255
    } else {
      walls[o + 3] = 0
    }
    const d = len[i]
    if (d === Infinity) {
      data[o + 3] = 0
      continue
    }
    const r = Math.floor(d * scale) * 3
    data[o] = RAMP_RGB[r]
    data[o + 1] = RAMP_RGB[r + 1]
    data[o + 2] = RAMP_RGB[r + 2]
    data[o + 3] = 255
  }
  fieldCtx.putImageData(fieldImage, 0, 0)

  ctxBack.clearRect(0, 0, canvasBack.width, canvasBack.height)
  ctxBack.imageSmoothingEnabled = false
  ctxBack.drawImage(fieldCanvas, 0, 0, cols * cellPx, rows * cellPx)
  ctxBack.fillStyle = gridPattern
  ctxBack.fillRect(0, 0, canvasBack.width, canvasBack.height)
  wallCtx.putImageData(wallImage, 0, 0)
  ctxBack.drawImage(wallCanvas, 0, 0, cols * cellPx, rows * cellPx)
}

// A veil over each cell, thinner on its top and left edges: the field shows through as pale grid lines
const makeGridPattern = () => {
  const tile = document.createElement('canvas')
  tile.width = tile.height = cellPx
  const ctx = tile.getContext('2d')
  const line = Math.max(1, Math.round(dpr))
  const veil = theme.veil.join(', ')
  ctx.fillStyle = `rgba(${veil}, ${1 - GRID_LINE})`
  ctx.fillRect(0, 0, cellPx, line)
  ctx.fillRect(0, line, line, cellPx - line)
  ctx.fillStyle = `rgba(${veil}, ${1 - GRID_FILL})`
  ctx.fillRect(line, line, cellPx - line, cellPx - line)
  return ctxBack.createPattern(tile, 'repeat')
}

// The free neighbour that brings the blob closest to the target per distance walked
// (random among equals); if none gets closer, sometimes a free one at the same distance
const chooseNext = (cell) => {
  const d0 = dist[cell]
  if (d0 === Infinity) return -1
  const x = cellX(cell), y = (cell - x) / cols
  let best = -1, bestRate = 0, ties = 0
  let side = -1, sideTies = 0

  for (let k = 0; k < 8; k++) {
    const nx = x + NX[k], ny = y + NY[k]
    if (nx < 0 || nx >= cols || ny < 0 || ny >= rows) continue
    const next = ny * cols + nx
    if (occupied[next] || wall[next] || cutsCorner(x, y, k)) continue
    const rate = (d0 - dist[next]) / NCOST[k]

    if (rate > EPSILON) {
      if (best < 0 || rate > bestRate + EPSILON) {
        best = next
        bestRate = rate
        ties = 1
      } else if (rate >= bestRate - EPSILON && Math.random() * ++ties < 1) {
        best = next
      }
    } else if (rate > -EPSILON && Math.random() * ++sideTies < 1) {
      side = next
    }
  }

  if (best >= 0) return best
  return Math.random() < 0.1 ? side : -1
}

// Maze

const setWall = (cell, value) => {
  if (wall[cell] === value) return
  wall[cell] = value
  fieldDirty = true
}

const otherRoom = (seg, room) => seg.rooms[0] === room ? seg.rooms[1] : seg.rooms[0]

// A pillar, where four segments meet, stays a wall while one of them is not fully open
const pillarNeeded = (pillar) => pillarSegments.get(pillar).some(seg => !seg.open || seg.cells.some(cell => wall[cell]))

// Can every room still reach every other one without this segment?
const connectedWithout = (skip) => {
  const seen = new Uint8Array(roomCols * roomRows)
  const queue = [0]
  seen[0] = 1
  for (let q = 0; q < queue.length; q++) {
    for (const seg of roomSegments[queue[q]]) {
      if (!seg.open || seg === skip) continue
      const next = otherRoom(seg, queue[q])
      if (seen[next]) continue
      seen[next] = 1
      queue.push(next)
    }
  }
  return queue.length === seen.length
}

// A random perfect maze (depth-first), then a few more openings so that several paths exist
const buildMaze = () => {
  const R = MAZE_ROOM
  roomCols = Math.max(1, Math.floor((cols + 1) / R)) // the last room is between R - 1 and 2R - 2 cells wide
  roomRows = Math.max(1, Math.floor((rows + 1) / R))
  segments = []
  roomSegments = Array.from({ length: roomCols * roomRows }, () => [])
  pillarSegments = new Map()

  const pillarAt = (i, j) => i >= 0 && j >= 0 && i < roomCols - 1 && j < roomRows - 1 ? (j * R + R - 1) * cols + i * R + R - 1 : -1
  const addSegment = (a, b, cells, pillars) => {
    const seg = { rooms: [a, b], cells, pillars, open: false }
    segments.push(seg)
    roomSegments[a].push(seg)
    roomSegments[b].push(seg)
    for (const p of pillars) {
      if (p < 0) continue
      if (!pillarSegments.has(p)) pillarSegments.set(p, [])
      pillarSegments.get(p).push(seg)
    }
  }

  for (let j = 0; j < roomRows; j++) {
    for (let i = 0; i < roomCols; i++) {
      const room = j * roomCols + i
      if (i < roomCols - 1) { // vertical segment, towards the room on the right
        const x = i * R + R - 1, cells = []
        const yEnd = j === roomRows - 1 ? rows - 1 : j * R + R - 2
        for (let y = j * R; y <= yEnd; y++) cells.push(y * cols + x)
        addSegment(room, room + 1, cells, [pillarAt(i, j - 1), pillarAt(i, j)])
      }
      if (j < roomRows - 1) { // horizontal segment, towards the room below
        const y = j * R + R - 1, cells = []
        const xEnd = i === roomCols - 1 ? cols - 1 : i * R + R - 2
        for (let x = i * R; x <= xEnd; x++) cells.push(y * cols + x)
        addSegment(room, room + roomCols, cells, [pillarAt(i - 1, j), pillarAt(i, j)])
      }
    }
  }

  const visited = new Uint8Array(roomCols * roomRows)
  const stack = [Math.floor(Math.random() * visited.length)]
  visited[stack[0]] = 1
  while (stack.length > 0) {
    const room = stack[stack.length - 1]
    const options = roomSegments[room].filter(seg => !visited[otherRoom(seg, room)])
    if (options.length === 0) {
      stack.pop()
      continue
    }
    const seg = options[Math.floor(Math.random() * options.length)]
    seg.open = true
    const next = otherRoom(seg, room)
    visited[next] = 1
    stack.push(next)
  }
  for (const seg of segments) {
    if (!seg.open && Math.random() < MAZE_LOOPS) seg.open = true
  }

  wall.fill(0)
  for (const seg of segments) {
    if (!seg.open) for (const cell of seg.cells) wall[cell] = 1
  }
  for (const pillar of pillarSegments.keys()) {
    if (pillarNeeded(pillar)) wall[pillar] = 1
  }
  change = null
  closeNext = true
}

// Pick the next segment to open or close: openings and closings alternate, so the maze keeps its density
const startChange = (now) => {
  const closing = closeNext
  const candidates = segments.filter(seg => seg.open === closing)
  let seg = null
  for (let attempt = 0; attempt < 20 && !seg && candidates.length > 0; attempt++) {
    const candidate = candidates[Math.floor(Math.random() * candidates.length)]
    if (!closing || connectedWithout(candidate)) seg = candidate
  }
  if (!seg) return null
  closeNext = !closeNext

  let cells
  if (closing) {
    // The wall grows out of the wall (or screen edge) it touches, pillars included
    const [a, b] = seg.pillars
    const anchoredA = a < 0 || wall[a] === 1, anchoredB = b < 0 || wall[b] === 1
    cells = [...(a >= 0 && !wall[a] ? [a] : []), ...seg.cells, ...(b >= 0 && !wall[b] ? [b] : [])]
    if (anchoredA === anchoredB ? Math.random() < 0.5 : anchoredB) cells.reverse()
    seg.open = false
  } else {
    cells = Math.random() < 0.5 ? seg.cells.slice() : seg.cells.slice().reverse()
    seg.open = true
  }
  return { seg, closing, cells, index: 0, nextStepAt: now }
}

// One cell at a time; a growing wall waits for the blob in its way to move on
const updateMaze = (now) => {
  if (!change) {
    if (now < nextChangeAt) return
    change = startChange(now)
    if (!change) {
      nextChangeAt = now + WALL_PAUSE
      return
    }
  }

  while (now >= change.nextStepAt) {
    if (change.index >= change.cells.length) {
      if (!change.closing) {
        for (const p of change.seg.pillars) if (p >= 0 && !pillarNeeded(p)) setWall(p, 0)
      }
      change = null
      nextChangeAt = now + WALL_PAUSE
      return
    }
    const cell = change.cells[change.index]
    if (change.closing && occupied[cell]) {
      change.waitingSince ??= now
      if (now - change.waitingSince < WALL_PATIENCE) {
        change.nextStepAt = now + WALL_STEP
        return
      }
      // Blocked for too long: the wall goes back the way it came, and the next change will try another closing
      change.seg.open = true
      change = { seg: change.seg, closing: false, cells: change.cells.slice(0, change.index).reverse(), index: 0, nextStepAt: now }
      closeNext = true
      continue
    }
    change.waitingSince = null
    setWall(cell, change.closing ? 1 : 0)
    change.index++
    change.nextStepAt += WALL_STEP
  }
}

class Blob {
  constructor (cell) {
    this.cell = cell
    this.next = cell
    this.progress = 0
    this.step = 1
    this.color = `hsl(${(cellX(cell) * cellY(cell)) % 360}, 100%, 45%)`
    this.speed = BLOB_SPEED * (0.8 + Math.random() * 0.4)
    occupied[cell] = 1
  }

  get x () { return (cellX(this.cell) + (cellX(this.next) - cellX(this.cell)) * this.progress + 0.5) * cellPx }
  get y () { return (cellY(this.cell) + (cellY(this.next) - cellY(this.cell)) * this.progress + 0.5) * cellPx }

  release () {
    occupied[this.cell] = 0
    occupied[this.next] = 0
  }

  // Returns false once the blob is caught
  update (dt) {
    let travel = this.speed * dt // in cells
    while (travel > 0) {
      if (this.next === this.cell) {
        if (len[this.cell] <= CATCH_DISTANCE) {
          this.release()
          catchBlob(this)
          return false
        }
        const next = chooseNext(this.cell)
        if (next < 0) break // blocked: wait for the way to clear
        this.next = next
        this.step = cellX(next) !== cellX(this.cell) && cellY(next) !== cellY(this.cell) ? Math.SQRT2 : 1
        this.progress = 0
        occupied[next] = 1
      }

      const remaining = (1 - this.progress) * this.step
      if (travel < remaining) {
        this.progress += travel / this.step
        travel = 0
      } else {
        travel -= remaining
        occupied[this.cell] = 0
        this.cell = this.next
        this.progress = 0
      }
    }
    return true
  }
}

const catchBlob = (blob) => {
  caught++
  ringPulse = 1
  bursts.push({ x: blob.x, y: blob.y, color: blob.color, age: 0 })
}

const spawnBlob = () => {
  for (let attempt = 0; attempt < 10; attempt++) {
    const cell = Math.floor(Math.random() * cols * rows)
    if (occupied[cell] || wall[cell] || len[cell] <= CATCH_DISTANCE * 2) continue
    blobs.push(new Blob(cell))
    return
  }
}

const resize = () => {
  dpr = window.devicePixelRatio || 1
  const width = Math.round(innerWidth * dpr), height = Math.round(innerHeight * dpr)
  for (const canvas of [canvasFront, canvasBack]) {
    canvas.width = width
    canvas.height = height
    canvas.style.width = innerWidth + 'px'
    canvas.style.height = innerHeight + 'px'
  }

  cellPx = Math.max(1, Math.round(CELL_SIZE * dpr))
  cols = Math.ceil(width / cellPx)
  rows = Math.ceil(height / cellPx)
  const n = cols * rows
  dist = new Float32Array(n).fill(Infinity)
  len = new Float32Array(n).fill(Infinity)
  crowd = new Float32Array(n)
  wall = new Uint8Array(n)
  occupied = new Uint8Array(n)
  done = new Uint8Array(n)
  heapCells = new Int32Array(n * 8 + 1) // a cell is pushed at most once per neighbour
  heapKeys = new Float32Array(n * 8 + 1)

  fieldCanvas.width = cols
  fieldCanvas.height = rows
  fieldImage = fieldCtx.createImageData(cols, rows)
  wallCanvas.width = cols
  wallCanvas.height = rows
  wallImage = wallCtx.createImageData(cols, rows)
  gridPattern = makeGridPattern()
  buildMaze()

  blobs = []
  bursts = []
  targetCell = -1
  lastFieldUpdate = -Infinity
  if (mouse.x >= width || mouse.y >= height) moveTargetRandomly()
  ctxBack.clearRect(0, 0, width, height)
}

// The target wanders on its own while nobody moves the mouse
const isAuto = (now) => !mouseInside || now - lastMouseMove > AUTO_AFTER

const pickWaypoint = () => {
  for (let attempt = 0; attempt < 20; attempt++) {
    const cell = Math.floor(Math.random() * cols * rows)
    if (!wall[cell]) return { x: (cellX(cell) + 0.5) * cellPx, y: (cellY(cell) + 0.5) * cellPx }
  }
  return { x: canvasBack.width / 2, y: canvasBack.height / 2 }
}

const wander = (dt) => {
  waypoint ??= pickWaypoint()
  const dx = waypoint.x - mouse.x, dy = waypoint.y - mouse.y
  const d = Math.hypot(dx, dy), step = AUTO_SPEED * dpr * dt
  if (d <= step) {
    mouse.x = waypoint.x
    mouse.y = waypoint.y
    waypoint = null
  } else {
    mouse.x += dx / d * step
    mouse.y += dy / d * step
  }
}

const update = (now, dt) => {
  if (isAuto(now)) wander(dt)

  updateMaze(now)

  if (now - lastCrowd >= CROWD_INTERVAL) {
    for (let i = 0; i < crowd.length; i++) crowd[i] += CROWD_SMOOTHING * (occupied[i] - crowd[i])
    fieldDirty = true
    lastCrowd = now
  }

  // Recompute the distance field when the target enters another cell or a wall changes
  const cell = cellAt(mouse.x, mouse.y)
  if (cell >= 0 && (cell !== targetCell || fieldDirty) && now - lastFieldUpdate >= FIELD_INTERVAL) {
    computeField(cell)
    drawField()
    targetCell = cell
    fieldDirty = false
    lastFieldUpdate = now
  }

  // New blobs all the time
  spawnBudget += SPAWN_RATE * dt
  while (spawnBudget >= 1) {
    spawnBudget--
    if (blobs.length < freeCells * BLOB_LIMIT) spawnBlob()
  }

  // Move blobs, drop the caught ones
  blobs = blobs.filter(blob => blob.update(dt))

  bursts = bursts.filter(burst => (burst.age += dt * 1000) < BURST_DURATION)
  ringPulse = Math.max(0, ringPulse - dt * 4)

  if (now - lastCounters >= COUNTERS_INTERVAL) {
    aliveOutput.textContent = blobs.length.toLocaleString('en')
    caughtOutput.textContent = caught.toLocaleString('en')
    lastCounters = now
  }
}

const draw = () => {
  ctxFront.clearRect(0, 0, canvasFront.width, canvasFront.height)

  for (const blob of blobs) {
    ctxFront.beginPath()
    ctxFront.arc(blob.x, blob.y, cellPx / 2, 0, 2 * Math.PI)
    ctxFront.fillStyle = blob.color
    ctxFront.fill()
  }

  // Caught blobs: an expanding ring
  for (const burst of bursts) {
    const t = burst.age / BURST_DURATION
    ctxFront.globalAlpha = 1 - t
    ctxFront.beginPath()
    ctxFront.arc(burst.x, burst.y, cellPx * (0.5 + 2 * t), 0, 2 * Math.PI)
    ctxFront.lineWidth = dpr * 2 * (1 - t)
    ctxFront.strokeStyle = burst.color
    ctxFront.stroke()
  }
  ctxFront.globalAlpha = 1

  // Cursor ring, on top, pulsing when it catches a blob
  const r = (RING_RADIUS + ringPulse * 4) * dpr
  ctxFront.beginPath()
  ctxFront.arc(mouse.x, mouse.y, r, 0, 2 * Math.PI)
  ctxFront.moveTo(mouse.x + r - 3 * dpr, mouse.y)
  ctxFront.arc(mouse.x, mouse.y, r - 3 * dpr, 0, 2 * Math.PI)
  ctxFront.lineWidth = dpr * (1 + ringPulse)
  ctxFront.strokeStyle = theme.ring
  ctxFront.stroke()
}

const frame = (now) => {
  requestAnimationFrame(frame)
  const dt = Math.min((now - lastFrame) / 1000, 0.1) // seconds; capped after a hidden tab
  lastFrame = now
  update(now, dt)
  draw()
}

const init = () => {
  document.getElementById('year').textContent = new Date().getFullYear()
  resize()
  document.body.appendChild(canvasBack)
  document.body.appendChild(canvasFront)
  requestAnimationFrame(now => {
    lastFrame = now
    frame(now)
  })
}

init()

// Events
window.addEventListener('resize', resize)

window.addEventListener('mousemove', (event) => {
  mouse.x = event.clientX * dpr
  mouse.y = event.clientY * dpr
  mouseInside = true
  lastMouseMove = performance.now()
  waypoint = null
})

document.documentElement.addEventListener('mouseleave', () => {
  mouseInside = false
})

darkScheme.addEventListener('change', () => {
  theme = darkScheme.matches ? THEMES.dark : THEMES.light
  buildRamp()
  gridPattern = makeGridPattern()
  fieldDirty = true
})
