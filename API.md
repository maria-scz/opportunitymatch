# API

Base URL in production: `https://opportunitymatch.onrender.com`

All request and response bodies are JSON. Routes marked **auth** require a
session cookie; routes marked **admin** require an `x-admin-key` header
matching the server's `ADMIN_KEY`.

## Students

### `POST /students/signup`
Creates an account.

```json
{ "email": "ana@example.com", "password": "atleast8chars" }
```

`201` → `{ "id": 1, "email": "ana@example.com" }`
`400` → missing fields, password under 8 characters, or email already registered.

### `POST /students/login`
Starts a session. The session id is regenerated on login to prevent session
fixation, and comes back as an `httpOnly` cookie.

```json
{ "email": "ana@example.com", "password": "atleast8chars" }
```

`200` → `{ "id": 1, "email": "ana@example.com" }`
`401` → wrong email or password. The message is identical either way, so it
doesn't reveal which emails are registered.

### `POST /students/logout`
Destroys the session and clears the cookie. `200`.

### `PUT /students/:id` — **auth**
Updates your own profile. Editing someone else's returns `403`.

```json
{
  "academic_level": "undergrad",
  "academic_average": 9.1,
  "intended_field": "CS",
  "location": "México",
  "eligibility": "open",
  "interests": "tech",
  "extracurricular_acts": "danza",
  "university_type": "privada"
}
```

`200` → `{ "message": "Perfil actualizado exitosamente." }`
`400` → average outside 0–10.

There is deliberately no route that lists students, and no route that reads
another student's profile. An app about scholarships has no reason to let
anyone enumerate the people applying for them.

## Opportunities

### `GET /opportunities`
Full list, or filtered. All filters are optional and combine.

| Query | Meaning |
|---|---|
| `field` | exact match on field of study |
| `location` | exact match on location |
| `deadline` | closing on or before this date |
| `min_average` | opportunities you qualify for with that average |

`min_average` and `deadline` use `<=`, not equality: searching with an average
of 9 returns everything you qualify for, not only the calls asking for exactly 9.

### `GET /opportunities/:id`
One opportunity. `404` if it doesn't exist.

### `GET /opportunities/:id/match/:studentId` — **auth**
The matching engine. Only works for your own student id; anything else is `403`.

```json
{
  "match_percentage": 90,
  "reasoning": "tu promedio califica, tu campo de estudio coincide, la ubicación es compatible, tu nivel académico coincide, tus intereses coinciden"
}
```

Weights: field 25%, average 20%, location 15%, academic level 15%,
interests 15%, deadline still open 10%.

### `POST /opportunities` — **admin**
Creates one. `201` → `{ "id": 13 }`.

### `PUT /opportunities/:id` — **admin**
Updates `min_average` only. Scoped down on purpose.

### `DELETE /opportunities/:id` — **admin**

## Saved opportunities

All of these require **auth**, and all of them are scoped to the logged-in
student: the `student_id` comes from the session, never from the request body,
so nobody can save or edit entries under someone else's name.

### `POST /saved-opportunities`

```json
{ "opportunity_id": 4, "status": "saved" }
```

`201` → `{ "id": 1 }`
`400` → the opportunity id doesn't exist (foreign key rejection).

### `GET /saved-opportunities`
Your saved list, joined with each opportunity's name, organization and deadline.

### `PUT /saved-opportunities/:id`
Updates the status. `404` if the record isn't yours.

### `DELETE /saved-opportunities/:id`
`404` if the record isn't yours.