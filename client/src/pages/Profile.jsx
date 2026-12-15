import { useState } from 'react';
import { API_URL } from '../config';

/**
 * The profile the matching engine reads.
 *
 * The fields with a fixed vocabulary are <select>, not free text, because the
 * engine compares strings exactly: someone typing "Ciencias de la Computación"
 * where the data says "CS" would score 0% with no error and no explanation.
 */

function Profile() {
  const [academicLevel, setAcademicLevel] = useState('');
  const [academicAverage, setAcademicAverage] = useState('');
  const [intendedField, setIntendedField] = useState('');
  const [location, setLocation] = useState('');
  const [eligibility, setEligibility] = useState('');
  const [interests, setInterests] = useState('');
  const [extracurricularActs, setExtracurricularActs] = useState('');
  const [universityType, setUniversityType] = useState('');
  const [message, setMessage] = useState('');

  async function handleSubmit(e) {
    e.preventDefault();
    setMessage('');

    const studentId = localStorage.getItem('studentId');
    if (!studentId) {
      setMessage('Inicia sesión primero');
      return;
    }

    const response = await fetch(`${API_URL}/students/${studentId}`, {
      method: 'PUT',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        academic_level: academicLevel,
        academic_average: academicAverage,
        intended_field: intendedField,
        location: location,
        eligibility: eligibility,
        interests: interests,
        extracurricular_acts: extracurricularActs,
        university_type: universityType
      })
    });

    const data = await response.json();
    setMessage(data.message || data.error);
  }

  return (
    <div className="page">
      <h2>Mi perfil</h2>

      <p className="lede">
        Con estos datos calculamos qué tanto encaja cada convocatoria contigo.
      </p>

      {message && <p className="muted">{message}</p>}

      <form className="form-grid" onSubmit={handleSubmit}>
        <select value={academicLevel} onChange={(e) => setAcademicLevel(e.target.value)}>
          <option value="">Nivel académico</option>
          <option value="undergrad">Licenciatura</option>
          <option value="grad">Posgrado</option>
        </select>

        <input
          type="number"
          step="0.1"
          min="0"
          max="10"
          value={academicAverage}
          onChange={(e) => setAcademicAverage(e.target.value)}
          placeholder="Promedio (0 a 10)"
        />

        <select value={intendedField} onChange={(e) => setIntendedField(e.target.value)}>
          <option value="">Campo de estudio</option>
          <option value="CS">Computación</option>
          <option value="General">General</option>
        </select>

        <select value={location} onChange={(e) => setLocation(e.target.value)}>
          <option value="">Ubicación</option>
          <option value="CDMX">CDMX</option>
          <option value="Guadalajara">Guadalajara</option>
          <option value="Querétaro">Querétaro</option>
          <option value="México">México (nacional)</option>
          <option value="Estados Unidos">Estados Unidos</option>
          <option value="Remote">Remoto</option>
        </select>

        <select value={eligibility} onChange={(e) => setEligibility(e.target.value)}>
          <option value="">Tipo de apoyo</option>
          <option value="open">Abierta</option>
          <option value="merit">Por mérito</option>
          <option value="local">Local</option>
        </select>

        <input
          value={interests}
          onChange={(e) => setInterests(e.target.value)}
          placeholder="Intereses (tech, investigación, educación)"
        />

        <input
          value={extracurricularActs}
          onChange={(e) => setExtracurricularActs(e.target.value)}
          placeholder="Actividades extracurriculares"
        />

        <select value={universityType} onChange={(e) => setUniversityType(e.target.value)}>
          <option value="">Tipo de universidad</option>
          <option value="publica">Pública</option>
          <option value="privada">Privada</option>
        </select>

        <button type="submit" className="full">Guardar perfil</button>
      </form>
    </div>
  );
}

export default Profile;