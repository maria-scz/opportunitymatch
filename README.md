# OpportunityMatch 🎓

Scholarships and internship programs in Mexico are scattered across dozens of
government, university and foundation sites, each with its own format and its
own idea of who qualifies. I built this so you fill in your profile once and
get back the ones you actually have a shot at, ranked by how well they fit.

**📌 Live demo:** https://opportunitymatch.vercel.app

**📝 API:** https://opportunitymatch.onrender.com

> The API runs on Render's free plan and sleeps after 15 minutes. The first
> request can take a minute to wake it up.

## What it does 🔎

- Twelve real scholarships and programs, seeded from their official pages.
- Search by field, location, deadline and your own average.
- A compatibility score per opportunity, with the reasons spelled out.
- Save the ones you want and track them in your dashboard.
- Accounts with hashed passwords and server-side sessions.

![Search results sorted by match score, with Google STEP and Microsoft Explore at 90%](docs/screenshot.png)

## The matching engine ⚖️

Each opportunity gets a weighted score against your profile:

| Factor | Weight | Matches when |
|---|---|---|
| Academic average | 20% | yours meets the minimum |
| Field of study | 25% | your field is the one they fund |
| Location | 15% | same place, or the program is remote |
| Academic level | 15% | undergrad, postgrad |
| Interests | 15% | your interest appears in their tags |
| Deadline | 10% | the call is still open |

The score comes back with a sentence listing what matched, because a bare
percentage tells you nothing about what to fix. 85% with "your average
qualifies, your field matches, the location works" is useful; 85% alone is not.

Field is the heaviest at 25% because it's the hardest requirement to work
around — you can apply from another state, you can't apply from another degree.

## Decisions I made 🧭

**Averages are 0 to 10, not a 4.0 GPA.** Every tutorial I read used the US
scale and I started that way without thinking. Then I realised nobody applying
to a Mexican scholarship knows their GPA on a 4.0 scale, and every one of these
calls states its minimum out of 10. The column is `academic_average`, not
`gpa`, so the name doesn't lie about what it holds.

**There is no endpoint that lists students.** The API can create one, log one
in and update your own profile, and that's it. There's no `GET /students`,
because an app about scholarships has no reason to let anyone enumerate the
people applying for them. The matching route also checks that the id you ask
about is your own:

```javascript
if (Number(req.params.studentId) !== req.session.studentId) {
  return res.status(403).json({ error: 'No autorizado' });
}
```

**Filtering happens through query strings, not separate routes.**
`/opportunities?field=CS&min_average=9` instead of `/opportunities/by-field/CS`.
One route composes any combination of filters; separate routes would need one
per combination.

**Average filtering uses `<=`, not equality.** Searching with an average of 9
should return everything you qualify for, not only the calls that ask for
exactly 9. That sounds obvious written down and it was not obvious while I was
writing the query.

## Three bugs worth recording 🐛

**My validation was decorative.** The signup form checked the password length
and the profile form capped the average at 10, and I assumed that settled it.
Then I ran this against my own server:

```bash
curl -X POST .../students/signup -d '{"email":"x@test.com","password":"1"}'
```

It returned `201`. The form is one way to reach the API, not the only one, and
it's the only one that respects my rules. Both checks now live in the route
handlers too. Client-side validation prevents mistakes; server-side validation
is the one that protects the data.

**The profile had free-text fields the matching engine compared exactly.** The
engine does `student.intended_field === opportunity.fields`, where the stored
values are `CS` and `General`. Anyone typing "Ciencias de la Computación" got
0% with no error and no explanation. Those fields are dropdowns now. The fix
wasn't the algorithm — it was not letting people type freely where the system
expects one of a list.

**`localStorage` and the session could disagree.** The browser remembered being
logged in while the server had dropped the session, which happens every time
Render restarts, because sessions live in memory. The dashboard then showed an
empty list — indistinguishable from "you haven't saved anything yet". It now
treats a 401 as what it is: clears the stale flag and sends you to log in.

## Auth 🔐

Passwords are hashed with bcrypt and never leave the database. Logging in calls
`req.session.regenerate()` before storing the student id, which issues a new
session id and closes off session fixation. The cookie is `httpOnly`, so page
JavaScript can't read it, and `secure` in production, so it only travels over
HTTPS.

Routes that touch your data go through a `requireAuth` middleware, and the
admin routes that create or delete opportunities go through `requireAdmin`,
which fails closed: if `ADMIN_KEY` isn't configured, nobody passes.

## Project structure 🗂️

```
server/
  routes/students.js             signup, login, logout, profile
  routes/opportunities.js        search, CRUD, the matching engine
  routes/savedOpportunities.js   save, list, update status, delete
  middleware/auth.js             requireAuth, requireAdmin
  db/database.js                 schema and the 12 seeded opportunities
  server.js                      entry point
client/
  src/pages/                     Landing, Signup, Login, Profile, Search, Dashboard
  src/components/Nav.jsx         navigation and logout
```

## Deployment 🚀

The frontend is on Vercel and the API on Render. Session cookies across two
different domains are awkward — browsers are increasingly strict about
third-party cookies — so `vercel.json` proxies `/api` through to Render, which
makes every request same-origin from the browser's point of view. That's why
`VITE_API_URL` is `/api` and not the Render URL.

## Running locally 🏡

```bash
# backend, on port 3000
cd server
npm install
# needs a .env with SESSION_SECRET, CLIENT_URL and ADMIN_KEY
node server.js

# frontend, on port 5173
cd client
npm install
npm run dev
```

## What's next 📋

**Expired calls are still listed.** Half the seeded deadlines have passed and
search shows them as if they were open. The dashboard marks them; search
should filter or flag them too.

**Reading your own profile back.** There's a `PUT` to update it but no `GET`,
so reopening the page shows empty fields even though the data is saved.

**Sessions in memory.** They're lost whenever Render restarts. A persistent
store would fix it.

**Rate limiting on login.** Right now nothing stops someone trying passwords in
a loop.