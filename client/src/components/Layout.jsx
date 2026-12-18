import { Link, Outlet, useNavigate, useLocation } from 'react-router-dom'
import { useAuth } from '../store/auth.js'

export function Layout() {
  const user = useAuth((s) => s.user)
  const logout = useAuth((s) => s.logout)
  const navigate = useNavigate()
  const location = useLocation()

  return (
    <div className="layout">
      <header className="header">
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
      </header>
      <div className="layout__body">
        <nav className="sidebar">
          <Link to="/">Комнаты</Link>
          <Link to="/my">Мои брони</Link>
          {user?.role === 'admin' && (
            <>
          <Link to="/admin/rooms">Админ: комнаты</Link>
          <Link to="/admin/bookings">Админ: брони</Link>
            </>
          )}
        </nav>
        <main className={location.pathname === '/' ? 'content content--home' : 'content'}>
          <Outlet />
        </main>
      </div>
    </div>
  )
}
