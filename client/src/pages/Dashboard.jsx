import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { API_URL } from '../config';

/**
 * The opportunities you saved.
 *
 * Three different kinds of empty are kept apart on purpose: no local login
 * sends you to the login page, a 401 means the server dropped the session
 * while localStorage still claimed otherwise (which happens whenever Render
 * restarts, since sessions live in memory), and a genuinely empty list says so
 * and offers somewhere to go.
 */

function isExpired(deadline) {
  return new Date(deadline) < new Date();
}

function Dashboard() {
  const [saved, setSaved] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    async function loadSaved() {
      const studentId = localStorage.getItem('studentId');

      if (!studentId) {
        navigate('/login');
        return;
      }

      const response = await fetch(`${API_URL}/saved-opportunities`, {
        credentials: 'include',
      });

      // The real session lives on the server and can expire while localStorage
      // still claims we are logged in. A 401 means exactly that, so clear the
      // stale flag instead of showing an empty list that looks like real data.
      if (response.status === 401) {
        localStorage.removeItem('studentId');
        navigate('/login');
        return;
      }

      const data = await response.json();
      setSaved(data);
      setLoading(false);
    }

    loadSaved();
  }, [navigate]);

  if (loading) {
    return (
      <div className="page">
        <p className="muted">Cargando…</p>
      </div>
    );
  }

  return (
    <div className="page">
      <h2>Mis guardadas</h2>

      {saved.length === 0 ? (
        <p className="muted">
          Todavía no guardas ninguna convocatoria.{' '}
          <Link to="/search">Busca la primera</Link>.
        </p>
      ) : (
        <>
          <p className="lede">
            {saved.length} {saved.length === 1 ? 'convocatoria guardada' : 'convocatorias guardadas'}.
          </p>

          {saved.map((item) => (
            <div className="card" key={item.id}>
              <p className="card-title">{item.name}</p>
              <p className="card-meta">
                {item.organization} · cierra el {item.deadline}
              </p>
              <div className="actions">
                <span className="pill">{item.status}</span>
                {isExpired(item.deadline) && (
                  <span className="pill pill-warn">Vencida</span>
                )}
              </div>
            </div>
          ))}
        </>
      )}
    </div>
  );
}

export default Dashboard;