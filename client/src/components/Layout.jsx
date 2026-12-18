import { useState } from 'react'
import { Link, Outlet, useNavigate, useLocation } from 'react-router-dom'
import { useAuth } from '../store/auth.js'

export function Layout() {
  const user = useAuth((s) => s.user)
  const logout = useAuth((s) => s.logout)
  const navigate = useNavigate()
  const location = useLocation()
  const [menuOpen, setMenuOpen] = useState(false)

  function closeMenu() {
    setMenuOpen(false)
  }

  function goToRooms(event) {
    event.preventDefault()
    closeMenu()
    if (location.pathname === '/') {
      const rooms = document.getElementById('rooms')
      if (rooms) rooms.scrollIntoView({ behavior: 'smooth' })
    } else {
      navigate('/#rooms')
    }
  }

  return (
    <div className="layout">
      <header className="header">
        <button
          className="header__menu-button"
          type="button"
          aria-label="Открыть меню"
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen(!menuOpen)}
        >
          ☰ Меню
        </button>
        <span className="header__title">ITBook - бронирование аудиторий ИТ ХАБ</span>
        <span className="header__user">{user?.email} ({user?.role})</span>
        <button
          className="header__logout"
          onClick={() => {
            logout()
            navigate('/login')
          }}
        >
          Выйти
        </button>
        {menuOpen && (
          <nav className="header__menu">
            <Link to="/#rooms" onClick={goToRooms}>Комнаты</Link>
            <Link to="/my" onClick={closeMenu}>Мои брони</Link>
            {user?.role === 'admin' && (
              <>
                <Link to="/admin/rooms" onClick={closeMenu}>Админ: комнаты</Link>
                <Link to="/admin/bookings" onClick={closeMenu}>Админ: брони</Link>
              </>
            )}
          </nav>
        )}
      </header>
      <main className={location.pathname === '/' ? 'content content--home' : 'content'}>
        <Outlet />
      </main>
    </div>
  )
}