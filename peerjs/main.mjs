// Demo of room.mjs: everyone sees the pointer of the others
import { qrcode } from '../utils/qr/qrcode-generator.mjs'
import { Room } from './room.mjs'

const RADIUS = 10

const $ = id => document.getElementById(id)
const canvas = $('canvas'), ctx = canvas.getContext('2d')

const room = new Room(location.hash.slice(1)) // the invitation link ends with #<host id>
const me = { x: Math.random(), y: Math.random() } // from 0 to 1: every screen has its own size
const others = new Map()

const color = id => {
  const hash = [...id].reduce((hash, char) => (hash * 31 + char.charCodeAt()) | 0, 0)
  return `hsl(${Math.abs(hash) % 360} 90% 45%)`
}

const draw = () => {
  canvas.width = canvas.clientWidth * devicePixelRatio
  canvas.height = canvas.clientHeight * devicePixelRatio
  ctx.scale(devicePixelRatio, devicePixelRatio)

  for (const [id, { x, y }] of [...others, [room.id, me]]) {
    if (!id) continue
    ctx.beginPath()
    ctx.arc(x * canvas.clientWidth, y * canvas.clientHeight, RADIUS, 0, 2 * Math.PI)
    ctx.fillStyle = color(id)
    ctx.fill()
  }
}

const showInvitation = () => {
  const link = $('link').href = new URL(`#${room.hostId}`, location).href
  const qr = qrcode(0, 'M')
  qr.addData(link)
  qr.make()
  $('qr').innerHTML = qr.createSvgTag({ scalable: true })
  $('invitation').hidden = false
}

const showStatus = () => {
  $('status').textContent = room.players.size
    ? `${room.players.size + 1} players in the room`
    : room.isHost ? 'Waiting for someone to join...' : 'Joining the room...'
}

room.on('open', () => {
  showInvitation()
  showStatus()
  draw()
})
room.on('join', () => {
  room.send(me) // the newcomer does not know where I am yet
  showStatus()
})
room.on('leave', id => {
  others.delete(id)
  showStatus()
  draw()
})
room.on('data', (id, position) => {
  others.set(id, position)
  draw()
})
room.on('close', () => {
  $('invitation').hidden = true
  $('status').innerHTML = 'The host has left. <a href="./">Create a new room</a>'
})
room.on('error', ({ type, message }) => {
  if (type !== 'peer-unavailable') {
    return $('status').textContent = `The connection failed: ${message || type}. Reload the page to try again.`
  }
  $('invitation').hidden = true
  $('status').innerHTML = 'This room does not exist any more. <a href="./">Create a new room</a>'
})

const move = ({ offsetX, offsetY }) => {
  me.x = offsetX / canvas.clientWidth
  me.y = offsetY / canvas.clientHeight
  room.send(me)
  draw()
}
canvas.addEventListener('pointerdown', move)
canvas.addEventListener('pointermove', move)

$('copy').addEventListener('click', async () => {
  await navigator.clipboard.writeText($('link').href)
  $('copy').textContent = 'Copied!'
  setTimeout(() => $('copy').textContent = 'Copy the link', 2000)
})
$('join').addEventListener('submit', event => {
  event.preventDefault()
  location.hash = $('room').value.trim().split('#').pop() // a link or an id
})
addEventListener('hashchange', () => location.reload())
addEventListener('pageshow', ({ persisted }) => persisted && location.reload())
addEventListener('resize', draw)
