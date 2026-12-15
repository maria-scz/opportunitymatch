/**
 * Navigation shown on every page.
 *
 * Which links appear depends on whether someone is logged in, and that can
 * change without this component re-rendering on its own. Reading useLocation()
 * subscribes it to route changes, which is exactly when the login state can
 * have changed.
 *
 * Logging out hits the server first and only then clears localStorage: the
 * real session is the server's, and clearing only the local flag would leave a
 * valid cookie behind.
 */
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { API_URL } from '../config';

function Nav() {
  const navigate = useNavigate();

  // Reading the location makes this component re-render on every page change,
  // which is exactly when the login state may have changed.
  useLocation();

  const isLoggedIn = Boolean(localStorage.getItem('studentId'));

  async function handleLogout() {
    await fetch(`${API_URL}/students/logout`, {
      method: 'POST',
      credentials: 'include',
    });

    localStorage.removeItem('studentId');
    navigate('/');
  }

  return (
    <nav className="nav">
      <Link className="nav-brand" to="/">OpportunityMatch</Link>

      <div className="nav-links">
        <Link to="/search">Buscar</Link>

        {isLoggedIn && <Link to="/dashboard">Guardadas</Link>}
        {isLoggedIn && <Link to="/profile">Mi perfil</Link>}

        {isLoggedIn ? (
          <button className="nav-logout" onClick={handleLogout}>Salir</button>
        ) : (
          <>
            <Link to="/login">Entrar</Link>
            <Link to="/signup">Crear cuenta</Link>
          </>
        )}
      </div>
    </nav>
  );
}

export default Nav;