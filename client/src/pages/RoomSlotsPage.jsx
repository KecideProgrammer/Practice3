import { useCallback, useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { api } from '../api/client.js'
import { useAuth } from '../store/auth.js'

const todayStr = () => {
  const d = new Date()
  const p = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
}

export function RoomSlotsPage() {
  const { id } = useParams()
  const token = useAuth((s) => s.token)
  const [date, setDate] = useState(todayStr())
  const [room, setRoom] = useState(null)
  const [slots, setSlots] = useState([])
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const [bookingSlot, setBookingSlot] = useState(null)

  const load = useCallback(() => {
    setError('')
    setLoading(true)
    api(`/api/rooms/${id}/slots?date=${date}`, { token })
      .then(setSlots)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false))
  }, [id, date, token])

  useEffect(() => { load() }, [load])

  useEffect(() => {
    api(`/api/rooms/${id}`, { token }).then(setRoom).catch(() => {})
  }, [id, token])

  useEffect(() => {
    if (!message) return
    const timer = setTimeout(() => setMessage(''), 5000)
    return () => clearTimeout(timer)
  }, [message])

  async function book(slot) {
    setMessage('')
    setError('')
    setBookingSlot(slot)
    try {
      await api('/api/bookings', {
        method: 'POST',
        token,
        body: { roomId: Number(id), date, slot },
      })
      const info = slots.find((item) => item.slot === slot)
      setMessage(`Вы забронировали аудиторию ${room ? room.name : id} на ${info ? info.label : slot}`)
      load()
    } catch (e) {
      setError(e.message)
    } finally {
      setBookingSlot(null)
    }
  }

  return (
    <section>
      <h1>{room ? `Аудитория ${room.name}` : 'Слоты комнаты'}</h1>
      <label>
        Дата
        <input type="date" value={date} min={todayStr()} onChange={(e) => setDate(e.target.value)} />
      </label>
      {error && <p role="alert">{error}</p>}
      {message && <div className="toast" role="status">{message}</div>}
      <table className="slots">
        <thead>
          <tr><th>Слот</th><th>Время</th><th>Статус</th><th></th></tr>
        </thead>
        <tbody>
          {loading && (
            <tr>
              <td colSpan="4" className="hint">Загрузка...</td>
            </tr>
          )}
          {!loading && slots.length === 0 && (
            <tr>
              <td colSpan="4" className="hint">Нет данных</td>
            </tr>
          )}
          {slots.map((s) => (
            <tr key={s.slot} className={`slots__row ${s.status === 'busy' ? 'slots__row--busy' : 'slots__row--free'}${s.isMine ? ' slots__row--mine' : ''}`}>
              <td>{s.slot}</td>
              <td>{s.label}</td>
              <td>{s.status === 'busy' ? (s.isMine ? 'Занят (моя)' : 'Занят') : 'Свободен'}</td>
              <td>{s.status === 'free' && <button disabled={bookingSlot === s.slot} onClick={() => book(s.slot)}>{bookingSlot === s.slot ? 'Бронируем...' : 'Забронировать'}</button>}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  )
}