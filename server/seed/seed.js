import bcrypt from 'bcryptjs'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { pool, query } from '../src/shared/db.js'
import { config } from '../src/shared/config.js'

const datePlus = (days) => {
  const d = new Date()
  d.setDate(d.getDate() + days)
  const p = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
}

const users = [
  { email: 'admin@ithub.local', password: 'admin123', name: 'Администратор', role: 'admin' },
  { email: 'user@ithub.local', password: 'user123', name: 'Демо Пользователь', role: 'user' },
]
for (const u of users) {
  const hash = await bcrypt.hash(u.password, 10)
  await query(
    `INSERT INTO users (email, password_hash, name, role) VALUES ($1, $2, $3, $4)
     ON CONFLICT (email) DO NOTHING`,
    [u.email, hash, u.name, u.role]
  )
}

const seedDir = path.dirname(fileURLToPath(import.meta.url))

const photos = {
  pc: { file: 'pc.jpg', url: '/uploads/pc.jpg' },
  chill: { file: 'chill.jpg', url: '/uploads/chill.jpg' },
  desks: { file: 'desks.jpg', url: '/uploads/desks.jpg' },
}

for (const photo of Object.values(photos)) {
  fs.copyFileSync(
    path.join(seedDir, 'photos', photo.file),
    path.join(config.uploadDir, photo.file)
  )
}

const rooms = Array.from({ length: 15 }, (_, i) => {
  const name = String(401 + i)
  if (i < 8) return [name, 24, 4, 'Компьютеры, проектор, доска', photos.pc.url]
  if (i === 8) return [name, 10, 4, 'Диваны, зона отдыха', photos.chill.url]
  return [name, 24, 4, 'Парты, доска, проектор', photos.desks.url]
})
for (const [name, capacity, floor, description, photoUrl] of rooms) {
  await query(
    `INSERT INTO rooms (name, capacity, floor, description, photo_path) VALUES ($1, $2, $3, $4, $5)
     ON CONFLICT (name) DO UPDATE SET photo_path = COALESCE(rooms.photo_path, EXCLUDED.photo_path)`,
    [name, capacity, floor, description, photoUrl]
  )
}

const { rows: [{ count }] } = await query('SELECT count(*)::int AS count FROM bookings')
if (count === 0) {
  const { rows: [demoUser] } = await query(`SELECT id FROM users WHERE email = 'user@ithub.local'`)
  const { rows: roomRows } = await query(`SELECT id, name FROM rooms`)
  const roomByName = Object.fromEntries(roomRows.map((r) => [r.name, r.id]))
  const demo = [
    [roomByName['401'], datePlus(0), 10, 'Демо: проектная встреча'],
    [roomByName['409'], datePlus(0), 12, 'Демо: отдых'],
    [roomByName['410'], datePlus(1), 14, 'Демо: собеседование'],
  ]
  for (const [roomId, date, slot, purpose] of demo) {
    await query(
      `INSERT INTO bookings (user_id, room_id, booking_date, slot, purpose) VALUES ($1, $2, $3, $4, $5)`,
      [demoUser.id, roomId, date, slot, purpose]
    )
  }
}

console.log('Seed готов: admin@ithub.local/admin123, user@ithub.local/user123, 15 аудиторий 401-415')
await pool.end()
