import { useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { api } from '../api/client.js'
import { useAuth } from '../store/auth.js'

const ROOM_TYPES = {
  pc: 'ПК-аудитория',
  chill: 'Чил-зона',
  desks: 'Аудитория с партами',
}

function roomType(room) {
  const number = Number(room.name)
  if (number >= 401 && number <= 408) return 'pc'
  if (number === 409) return 'chill'
  return 'desks'
}

export function RoomsPage() {
  const token = useAuth((s) => s.token)
  const location = useLocation()
  const [rooms, setRooms] = useState([])
  const [error, setError] = useState('')
  const [q, setQ] = useState('')
  const [capacity, setCapacity] = useState('')
  const [kind, setKind] = useState('all')
  const [loading, setLoading] = useState(true)
  const [spring, setSpring] = useState(false)

  useEffect(() => {
    const params = new URLSearchParams()
    if (q.trim()) params.set('q', q.trim())
    if (capacity) params.set('capacity', capacity)
    const qs = params.toString()
    setLoading(true)
    setError('')
    api(`/api/rooms${qs ? `?${qs}` : ''}`, { token })
      .then(setRooms)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false))
  }, [token, q, capacity])

  useEffect(() => {
    if (location.hash !== '#rooms' || loading) return
    const rooms = document.getElementById('rooms')
    if (rooms) rooms.scrollIntoView({ behavior: 'instant' })
  }, [location.hash, loading])

  function resetFilters() {
    setQ('')
    setCapacity('')
    setKind('all')
  }

  const visibleRooms = rooms.filter((room) => kind === 'all' || roomType(room) === kind)

  const typeButtons = [
    ['all', 'Все'],
    ['pc', 'ПК-аудитории'],
    ['chill', 'Чил-зона'],
    ['desks', 'С партами'],
  ]

  return (
    <>
      <section className="rooms-hero">
        <p className="rooms-hero__subtitle">ИТ ХАБ</p>
        <h1>Бронирование аудиторий</h1>
        <p className="rooms-hero__text">Компьютерные классы, чил-зона и аудитории с партами</p>
        <a
          className={`rooms-hero__button${spring ? ' is-spring' : ''}`}
          href="#rooms"
          onClick={() => setSpring(true)}
          onAnimationEnd={() => setSpring(false)}
        >
          Забронировать
        </a>
      </section>
      <section id="rooms" className="rooms-section">
        <h2>Выбор аудиторий</h2>
        <div className="room-types">
          {typeButtons.map(([value, label]) => (
            <button
              key={value}
              type="button"
              className={kind === value ? 'active' : ''}
              onClick={() => setKind(value)}
            >
              {label}
            </button>
          ))}
        </div>
        <form className="filters" onSubmit={(e) => e.preventDefault()}>
          <input
            placeholder="Поиск по названию или описанию"
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
          <input
            type="number"
            min="0"
            placeholder="Мест от"
            value={capacity}
            onChange={(e) => setCapacity(e.target.value)}
          />
          <button type="button" onClick={resetFilters}>Сбросить</button>
        </form>
        {error && <p role="alert">{error}</p>}
        {loading && <p className="hint">Загрузка...</p>}
        {!loading && visibleRooms.length === 0 && <p className="hint">Ничего не найдено</p>}
        <ul className="rooms">
          {visibleRooms.map((room) => (
            <li key={room.id} className="rooms__item">
              <Link to={`/rooms/${room.id}`}>{room.name}</Link>
              <span className="rooms__meta">{ROOM_TYPES[roomType(room)]} · мест: {room.capacity}</span>
              {room.photoUrl && (
                <img className="rooms__photo" src={room.photoUrl} alt="" />
              )}
              {room.description && <p className="rooms__description">{room.description}</p>}
            </li>
          ))}
        </ul>
      </section>
    </>
  )
}