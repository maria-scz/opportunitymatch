import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { API_URL } from '../config';

/**
 * Account creation.
 *
 * Chains two requests on purpose: /signup creates the account but does not
 * open a session, so without the second call to /login the person would
 * register and still be locked out of their own profile.
 *
 * The password length check here is for convenience only. The one that
 * protects the database lives in the route handler.
 */

function Signup() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const navigate = useNavigate();

  async function handleSignup(e) {
    e.preventDefault();
    setError('');

    if (password.length < 8) {
      setError('La contraseña debe tener al menos 8 caracteres');
      return;
    }

    const signupResponse = await fetch(`${API_URL}/students/signup`, {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });

    const signupData = await signupResponse.json();

    if (!signupResponse.ok) {
      setError(signupData.error);
      return;
    }

    // Creating the account does not start a session, so log in right away
    // instead of making the person type the same thing twice.
    const loginResponse = await fetch(`${API_URL}/students/login`, {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });

    const loginData = await loginResponse.json();

    if (!loginResponse.ok) {
      navigate('/login');
      return;
    }

    localStorage.setItem('studentId', loginData.id);
    navigate('/profile');
  }

  return (
    <div className="page page-form">
      <h2>Crear cuenta</h2>

      {error && <p className="error">{error}</p>}

      <form className="form-stack" onSubmit={handleSignup}>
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
          placeholder="Contraseña (mínimo 8 caracteres)"
        />
        <button type="submit">Crear cuenta</button>
      </form>

      <p className="muted">
        ¿Ya tienes cuenta? <Link to="/login">Entrar</Link>
      </p>
    </div>
  );
}

export default Signup;