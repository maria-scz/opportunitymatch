import { Link } from 'react-router-dom';

function Landing() {
  return (
    <div className="page">
      <h1>Becas que sí<br />te tocan</h1>

      <p className="lede">
        Encontrar becas y programas no debería significar revisar cien sitios
        distintos. Llena tu perfil una vez y busca por campo, ubicación,
        promedio y fecha límite.
      </p>

      <div className="actions">
        <Link to="/search"><button>Ver oportunidades</button></Link>
        <Link to="/signup"><button className="btn-ghost">Crear cuenta</button></Link>
      </div>
    </div>
  );
}

export default Landing;