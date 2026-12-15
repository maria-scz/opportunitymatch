import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { API_URL } from '../config';

/**
 * Log in, then go to the search page.
 *
 * Sends credentials: 'include' so the browser accepts and stores the session
 * cookie. Lands on /search rather than the dashboard because a dashboard is
 * empty until you have saved something.
 */

function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const navigate = useNavigate();

  async function handleLogin(e) {
    e.preventDefault();
    setError('');

    const response = await fetch(`${API_URL}/students/login`, {
      method: 'POST',
      credentials: 'include', // sends and receives the session cookie
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });

    const data = await response.json();

    if (!response.ok) {
      setError('Correo o contraseña incorrectos');
      return;
    }

    localStorage.setItem('studentId', data.id);
    navigate('/search');
  }

  return (
    <div className="page page-form">
      <h2>Entrar</h2>

      {error && <p className="error">{error}</p>}

      <form className="form-stack" onSubmit={handleLogin}>
        <input
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="Correo"
        />
        <input
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Contraseña"
        />
        <button type="submit">Entrar</button>
      </form>

      <p className="muted">
        ¿No tienes cuenta? <Link to="/signup">Crear una</Link>
      </p>
    </div>
  );
}

export default Login;