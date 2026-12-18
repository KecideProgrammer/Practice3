import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api/client.js';
import { useAuth } from '../store/auth.js';

export function RoomsPage() {
  const token = useAuth((s) => s.token);
  const [rooms, setRooms] = useState([]);
  const [error, setError] = useState('');
  const [q, setQ] = useState('')
  const [capacity, setCapacity] = useState('')
  const [floor, setFloor] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const params = new URLSearchParams()
    if (q.trim()) params.set('q', q.trim())
    if (capacity) params.set('capacity', capacity)
    if (floor) params.set('floor', floor)
    const qs = params.toString()
    setLoading(true)
    setError('')
    api(`/api/rooms${qs ? `?${qs}` : ''}`, { token })
      .then(setRooms)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false))
  }, [token, q, capacity, floor])

  function resetFilters() {
    setQ('')
    setCapacity('')
    setFloor('')
  }

  return (
    <section>
      <h1>Аудитории и переговорные</h1>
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
        <input
          type="number"
          min="0"
          placeholder="Этаж"
          value={floor}
          onChange={(e) => setFloor(e.target.value)}
        />
        <button type="button" onClick={resetFilters}>Сбросить</button>
      </form>
      {error && <p role="alert">{error}</p>}
      {loading && <p className="hint">Загрузка...</p>}
      {!loading && rooms.length === 0 && <p className="hint">Ничего не найдено</p>}
      <ul className="rooms">
        {rooms.map((room) => (
          <li key={room.id} className="rooms__item">
            <Link to={`/rooms/${room.id}`}>{room.name}</Link>
            {' '}- этаж {room.floor}, мест {room.capacity}
            {room.photoUrl && (
              <img className="rooms__photo" src={room.photoUrl} alt={room.name} />
            )}
            {room.description && <p className="rooms__description">{room.description}</p>}
          </li>
        ))}
      </ul>
      {/* TODO(нед 2, день 5): форма поиска и фильтров q/capacity/floor
          (сервер умеет их с дня 5 недели 1) + карточки вместо списка */}
    </section>
  );
}