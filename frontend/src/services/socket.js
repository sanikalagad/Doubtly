import { io } from 'socket.io-client'

let socket = null

function socketUrl() {
  // In Vite dev (5173) connect directly to backend; in preview/prod same-origin works.
  if (typeof window !== 'undefined' && window.location.port === '5173') return 'http://localhost:5000'
  return '/'
}

export function getSocket(token) {
  if (!token) return null
  if (socket && socket.__token === token) return socket
  if (socket) socket.disconnect()
  socket = io(socketUrl(), {
    auth: { token },
    autoConnect: true,
    transports: ['websocket', 'polling'],
  })
  socket.__token = token
  return socket
}

export function disconnectSocket() {
  if (socket) { socket.disconnect(); socket = null }
}
