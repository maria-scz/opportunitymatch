import { useState } from 'react';
import { API_URL } from '../config';

/**
 * Search, with a compatibility score per result.
 *
 * The matching engine is one request per opportunity, so they go out together
 * through Promise.all instead of one after another. Scores only load for a
 * logged-in student; without a session the list still works, just unscored.
 *
 * Results are sorted by score at render time rather than when they arrive,
 * because the scores land after the list does.
 */

function Search() {
  const [field, setField] = useState('');
  const [location, setLocation] = useState('');
  const [deadline, setDeadline] = useState('');
  const [minAverage, setMinAverage] = useState('');
  const [results, setResults] = useState([]);
  const [matches, setMatches] = useState({});
  const [message, setMessage] = useState('');
  const [searched, setSearched] = useState(false);

  const studentId = localStorage.getItem('studentId');

  async function handleSearch(e) {
    e.preventDefault();
    setMessage('');

    const params = new URLSearchParams();
    if (field) params.append('field', field);
    if (location) params.append('location', location);
    if (deadline) params.append('deadline', deadline);
    if (minAverage) params.append('min_average', minAverage);

    const response = await fetch(`${API_URL}/opportunities?${params.toString()}`);
    const data = await response.json();

    setResults(data);
    setMatches({});
    setSearched(true);

    if (studentId) loadMatches(data);
  }

  // The matching engine runs on the server, one call per opportunity.
  // Promise.all fires them all at once instead of waiting for each in turn.
  async function loadMatches(opportunities) {
    const entries = await Promise.all(
      opportunities.map(async (opportunity) => {
        const response = await fetch(
          `${API_URL}/opportunities/${opportunity.id}/match/${studentId}`,
          { credentials: 'include' }
        );

        if (!response.ok) return [opportunity.id, null];

        const match = await response.json();
        return [opportunity.id, match];
      })
    );

    setMatches(Object.fromEntries(entries));
  }

  async function handleSave(opportunityId) {
    if (!studentId) {
      setMessage('Inicia sesión para guardar oportunidades');
      return;
    }

    const response = await fetch(`${API_URL}/saved-opportunities`, {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ opportunity_id: opportunityId, status: 'saved' }),
    });

    const data = await response.json();
    setMessage(response.ok ? 'Guardada en tu dashboard' : data.error);
  }

  // Best matches first. Opportunities without a match keep their place at the
  // end, which is what happens when nobody is logged in.
  const ordered = [...results].sort(
    (a, b) =>
      (matches[b.id]?.match_percentage ?? -1) -
      (matches[a.id]?.match_percentage ?? -1)
  );

  return (
    <div className="page">
      <h2>Buscar oportunidades</h2>

      <form onSubmit={handleSearch}>
        <input
          value={field}
          onChange={(e) => setField(e.target.value)}
          placeholder="Campo (CS, General)"
        />
        <input
          value={location}
          onChange={(e) => setLocation(e.target.value)}
          placeholder="Ubicación"
        />
        <input
          type="date"
          value={deadline}
          onChange={(e) => setDeadline(e.target.value)}
        />
        <input
          type="number"
          step="0.1"
          min="0"
          max="10"
          value={minAverage}
          onChange={(e) => setMinAverage(e.target.value)}
          placeholder="Tu promedio"
        />
        <button type="submit">Buscar</button>
      </form>

      {message && <p className="error">{message}</p>}

      {searched && results.length === 0 && (
        <p className="muted">Ninguna oportunidad coincide con esos filtros.</p>
      )}

      {ordered.map((opportunity) => (
        <div className="card" key={opportunity.id}>
          <p className="card-title">{opportunity.name}</p>
          <p className="card-meta">
            {opportunity.organization} · {opportunity.location} · cierra el{' '}
            {opportunity.deadline}
          </p>

          {matches[opportunity.id] && (
            <p>
              <span className="pill">
                {matches[opportunity.id].match_percentage}% compatible
              </span>{' '}
              <span className="muted">{matches[opportunity.id].reasoning}</span>
            </p>
          )}

          <div className="actions">
            <button onClick={() => handleSave(opportunity.id)}>Guardar</button>
            <a href={opportunity.url} target="_blank" rel="noreferrer">
              <button className="btn-ghost">Ver convocatoria</button>
            </a>
          </div>
        </div>
      ))}
    </div>
  );
}

export default Search;