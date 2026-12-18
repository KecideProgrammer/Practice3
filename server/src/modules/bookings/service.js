import { AppError } from '../../shared/errors.js';
import { fail, asInt, asText } from '../../shared/validate.js';
import * as repo from './repo.js';
import * as roomsRepo from '../rooms/repo.js';

function dateToString(d) {
  const year = d.getFullYear()
  const month = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function checkDateFormat(date) {
  if (typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    fail('Дата должна быть в формате YYYY-MM-DD')
  }
  const parts = date.split('-').map(Number)
  const real = new Date(parts[0], parts[1] - 1, parts[2])
  if (dateToString(real) !== date) fail('Такой даты не существует')
  return date
}

function checkDate(date) {
  checkDateFormat(date)
  const today = new Date()
  const last = new Date(today.getFullYear(), today.getMonth(), today.getDate() + 14)
  if (date < dateToString(today) || date > dateToString(last)) {
    fail('Дата должна быть от сегодня до +14 дней')
  }
  return date
}

export async function getSlots(roomId, date, user) {
  if (!Number.isInteger(roomId)) fail('Некорректный id комнаты')
  checkDate(date)
  const room = await roomsRepo.findById(roomId)
  if (!room || !room.isActive) throw new AppError(404, 'NOT_FOUND', 'Комната не найдена')
  const active = await repo.findActiveByRoomDate(roomId, date)
  const slots = []
  for (let h = 8; h <= 19; h++) {
    const busy = active.find((b) => b.slot === h)
    slots.push({
      slot: h,
      label: `${String(h).padStart(2, '0')}:00-${String(h + 1).padStart(2, '0')}:00`,
      status: busy ? 'busy' : 'free',
      isMine: Boolean(busy) && busy.userId === user.id
    })
  }
  return slots
}

export async function create(user, body) {
  const roomId = asInt(body.roomId, 'roomId', { min: 1 })
  const date = checkDate(body.date)
  const slot = asInt(body.slot, 'slot', { min: 8, max: 19 })
  const purpose = body.purpose === undefined ? '' : asText(body.purpose, 'purpose', { min: 0, max: 200 })
  if (date === dateToString(new Date()) && slot <= new Date().getHours()) {
    fail('Слот уже начался или прошёл')
  }
  const room = await roomsRepo.findById(roomId)
  if (!room || !room.isActive) throw new AppError(404, 'NOT_FOUND', 'Комната не найдена')
  if (await repo.existsActive(roomId, date, slot)) {
    throw new AppError(409, 'SLOT_TAKEN', 'Слот уже занят')
  }
  try {
    return await repo.insert({ userId: user.id, roomId, date, slot, purpose })
  } catch (err) {
    if (err.code === '23505') throw new AppError(409, 'SLOT_TAKEN', 'Слот уже занят')
    throw err
  }
}

export async function listMy(user, status) {
  if (status !== undefined && status !== 'active' && status !== 'cancelled') {
    fail('status: только active или cancelled')
  }
  return repo.findByUser(user.id, status)
}

export async function cancel(user, id) {
  if (!Number.isInteger(id)) fail('Некорректный id брони')
  const booking = await repo.findById(id)
  if (!booking) throw new AppError(404, 'NOT_FOUND', 'Бронь не найдена')
  if (booking.status === 'cancelled') fail('Бронь уже отменена')
  if (booking.userId !== user.id && user.role !== 'admin') {
    throw new AppError(403, 'FORBIDDEN', 'Нельзя отменить чужую бронь')
  }
  return repo.setStatus(id, 'cancelled')
}

export async function listAll(filters) {
  const date = filters.date === undefined ? undefined : checkDateFormat(filters.date)
  const roomId = filters.roomId === undefined ? undefined : asInt(filters.roomId, 'roomId', { min: 1 })
  return repo.findAllWithNames({ date, roomId })
}
