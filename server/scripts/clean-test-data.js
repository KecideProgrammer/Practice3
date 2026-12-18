import fs from 'node:fs'
import path from 'node:path'
import { pool } from '../src/shared/db.js'
import { config } from '../src/shared/config.js'

const ROOM_FILTER = `(name LIKE 'TEST-%' OR name LIKE 'BOOK-%' OR name LIKE 'FILTER-%')`
const USER_FILTER = `email LIKE 'test-%@test.local'`

const client = await pool.connect()
let photos = []
let roomsCount = 0
let usersCount = 0
let bookingsCount = 0

try {
  await client.query('BEGIN')
  const photosResult = await client.query(`SELECT photo_path FROM rooms WHERE ${ROOM_FILTER}`)
  const bookingsResult = await client.query(
    `DELETE FROM bookings
     WHERE room_id IN (SELECT id FROM rooms WHERE ${ROOM_FILTER})
        OR user_id IN (SELECT id FROM users WHERE ${USER_FILTER})`
  )
  const roomsResult = await client.query(`DELETE FROM rooms WHERE ${ROOM_FILTER}`)
  const usersResult = await client.query(`DELETE FROM users WHERE ${USER_FILTER}`)
  await client.query('COMMIT')
  photos = photosResult.rows.map((row) => row.photo_path).filter(Boolean)
  roomsCount = roomsResult.rowCount
  usersCount = usersResult.rowCount
  bookingsCount = bookingsResult.rowCount
} catch (err) {
  await client.query('ROLLBACK')
  throw err
} finally {
  client.release()
}

for (const photo of photos) {
  if (!photo.startsWith('/uploads/')) continue
  fs.rmSync(path.join(config.uploadDir, path.basename(photo)), { force: true })
}

console.log(`Очищено: комнат ${roomsCount}, пользователей ${usersCount}, броней ${bookingsCount}`)
await pool.end()