// A room where a few browsers exchange messages, without any server of ours in between.
// The host is connected to every guest, and passes on what a guest sends to the others.
//
//   const room = new Room()            // hosts a new room
//   const room = new Room(hostId)      // joins the room of this host
//
//   room.on('open', id => {})          // ready: `room.hostId` is what the others need to join
//   room.on('join', playerId => {})    // also called for the players already there
//   room.on('leave', playerId => {})
//   room.on('data', (playerId, data) => {})
//   room.on('close', () => {})         // guests only: the host has left
//   room.on('error', error => {})
//
//   room.send(data)                    // to all the others: any plain object, array, string...
//
// PeerJS's public server introduces the browsers to each other. To use yours, pass
// PeerJS options: new Room(hostId, { host: 'example.com', port: 443, path: '/' })

const RETRY_DELAY = 3000

export class Room {
  players = new Set() // the others
  #connections = new Map() // host: all the guests, guest: the host
  #listeners = {}

  constructor(hostId, options) {
    this.isHost = !hostId
    this.hostId = hostId
    this.peer = new window.Peer(undefined, options)

    this.peer.on('open', id => {
      this.id = id
      this.hostId ||= id
      if (!this.isHost && !this.#connections.size) this.#join()
      this.#emit('open', id)
    })
    this.peer.on('connection', connection => this.isHost ? this.#welcome(connection) : connection.close())
    this.peer.on('error', error => this.#emit('error', error))

    // The introduction server is lost (a phone going to sleep...): the players stay connected,
    // but nobody else can join until it is back
    this.peer.on('disconnected', () => {
      setTimeout(() => this.peer.destroyed || this.peer.reconnect(), RETRY_DELAY)
    })
    addEventListener('pagehide', () => this.peer.destroy())
  }

  on(event, listener) {
    (this.#listeners[event] ??= []).push(listener)
    return this
  }

  send(data) {
    for (const connection of this.#connections.values()) {
      connection.send(this.isHost ? ['data', this.id, data] : data)
    }
  }

  #emit(event, ...values) {
    for (const listener of this.#listeners[event] ?? []) listener(...values)
  }

  #receive(event, id, data) {
    if (event === 'join') this.players.add(id)
    if (event === 'leave') this.players.delete(id)
    this.#emit(event, id, data)
  }

  // Host: a guest arrives
  #welcome(connection) {
    const id = connection.peer
    const announce = (event, data) => {
      for (const [guest, other] of this.#connections) if (guest !== id) other.send([event, id, data])
      this.#receive(event, id, data)
    }

    connection.on('open', () => {
      for (const player of [this.id, ...this.players]) connection.send(['join', player])
      this.#connections.set(id, connection)
      announce('join')
    })
    connection.on('data', data => announce('data', data))
    connection.on('close', () => this.#connections.delete(id) && announce('leave'))
    connection.on('error', error => this.#emit('error', error))
  }

  // Guest: everything comes from the host
  #join() {
    const connection = this.peer.connect(this.hostId, { reliable: true })

    connection.on('open', () => this.#connections.set(this.hostId, connection))
    connection.on('data', ([event, id, data]) => this.#receive(event, id, data))
    connection.on('close', () => {
      this.#connections.clear()
      for (const player of this.players) this.#receive('leave', player)
      this.#emit('close')
    })
    connection.on('error', error => this.#emit('error', error))
  }
}
