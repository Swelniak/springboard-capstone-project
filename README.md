# > Save File

**Track the games you play, rate them, and see what everyone else is playing.**

Save File is a Letterboxd-style diary for video games. Search over 500,000 games, save them to your library with a status, rate and review them, and see the most saved and top rated games across all players. It has a retro green CRT-monitor look.

**Live site:** https://savefile-rzki.onrender.com

> The site runs on Render's free plan, so the first visit after a quiet period can take about a minute while the server wakes up.

![Save File home page](docs/screenshots/home.png)

---

## Demo account

You can sign up with any email, or log in with the demo account:

| Email | Password |
|---|---|
| `demo@savefile.test` | `Demo_password` |

---

## Features

- **Sign up, log in and log out.** Passwords are hashed with bcrypt and the session is a JWT in an httpOnly cookie.
- **Search** the RAWG game database by title, with "Load more" paging.
- **Game pages** with cover art, release year, developer, genres, platforms, Metacritic score, playtime and description.
- **Save a game** to your library as *Want to Play*, *Playing*, *Completed* or *Dropped*.
- **My Library** page with a tab for each status.
- **Edit a saved game:** change the status, give it a 0.5–5★ rating, log hours played, mark it a favorite, write a public review, and keep private notes. You can also remove it.
- **Explore** page that shows what everyone is doing: the most saved games, the top rated games (at least 2 ratings), and the latest reviews.
- **Admin moderation.** Admins see a "Hide review" button on Explore. Hidden reviews disappear from Explore, and the admin role is checked in the database on every request.
- **Protected pages.** Logged-out visitors are sent to login and then back to the page they wanted.
- **Responsive design** from phone to desktop, styled to look like an old green-screen terminal.

| Search | Game page |
|---|---|
| ![Search page](docs/screenshots/search.png) | ![Game page](docs/screenshots/game.png) |

| My Library | Explore |
|---|---|
| ![My Library page](docs/screenshots/library.png) | ![Explore page](docs/screenshots/explore.png) |

---

## Tech stack

| Layer | Tools |
|---|---|
| Framework | [Next.js 16](https://nextjs.org) (App Router), React 19, TypeScript |
| API | Next.js route handlers (REST, JSON) |
| Database | MongoDB Atlas with Mongoose |
| Auth | bcryptjs for passwords, [jose](https://github.com/panva/jose) for JWTs, httpOnly cookies, Next.js `proxy.ts` for page protection |
| State | React Context (`AuthProvider`) for the logged-in user |
| Styling | CSS Modules and the VT323 font from `next/font` |
| Game data | [RAWG Video Games Database API](https://rawg.io/apidocs) |
| Testing | Vitest, React Testing Library, mongodb-memory-server |
| Hosting | Render (web service) and MongoDB Atlas |

---

## How the project meets the Step 6 requirements

| Requirement | Where it is |
|---|---|
| Next.js project structure | `app/` (pages and API routes), `components/`, `lib/`, `models/`, `tests/` |
| CRUD with MongoDB | `app/api/library`: create (POST), read (GET), update (PATCH), delete (DELETE) |
| REST API | 12 endpoints under `app/api/`, listed in [docs/5-api-plan.md](docs/5-api-plan.md) |
| Authentication | Signup, login and logout routes, bcrypt, signed JWT cookie (`lib/auth.ts`) |
| Authorization | Library routes only touch the logged-in user's games. `proxy.ts` guards private pages. Only admins can hide reviews (`lib/admin.ts`), with 401 vs 403 responses |
| React UI components | `components/` (Navbar, GameCard, SaveGamePanel, EditGameForm and more) |
| UI connected to the API | Search, save, edit and remove all call the API with `fetch` |
| State management | React Context in `components/AuthProvider.tsx`, plus component state |
| CSS styling | CSS Modules for every page and component, `app/globals.css` for the theme |
| Unit and integration tests | 63 tests in 8 files (see [Testing](#testing)) |
| Deployment | Render, auto-deploys from the `dev` branch |
| Documentation | This README and the planning docs below |

---

## Planning documents

Every capstone step is in the [`docs`](docs) folder:

1. [Initial project ideas](docs/1-project-ideas.md)
2. [Project proposal](docs/2-proposal.md)
3. [Front-end flow](docs/3-frontend-flow.md): user flow diagram, pages and component tree
4. [Data model](docs/4-data-model.md): database diagram and collections
5. [API plan](docs/5-api-plan.md): every endpoint, with its auth, body and status codes

### Changes from the proposal

- **Name:** the working title was *GameLog*. It became *Save File* during the build.
- **Stack:** the proposal planned React + Vite with an Express server. I switched to **Next.js** to follow the course's Step 6 instructions, so the front end and API live in one app and deploy as one service.

---

## API overview

| Method | Path | Login needed | What it does |
|---|---|---|---|
| POST | `/api/auth/signup` | No | Create an account and log in |
| POST | `/api/auth/login` | No | Log in |
| POST | `/api/auth/logout` | No | Log out |
| GET | `/api/auth/me` | No | Get the logged-in user, or `null` |
| GET | `/api/games/search?q=` | No | Search RAWG |
| GET | `/api/games/:rawgId` | No | Get one game's details |
| GET | `/api/library` | Yes | List your saved games (optional `?status=`) |
| POST | `/api/library` | Yes | Save a game |
| GET | `/api/library/:rawgId` | Yes | Get one saved game |
| PATCH | `/api/library/:rawgId` | Yes | Update status, rating, hours, favorite, review or notes |
| DELETE | `/api/library/:rawgId` | Yes | Remove a game from your library |
| PATCH | `/api/admin/reviews/:id` | Admin | Hide or unhide a review |

Full details, including request bodies and error codes, are in [docs/5-api-plan.md](docs/5-api-plan.md).

---

## Project structure

```
app/
  api/            REST API route handlers
  dashboard/      My Library and the edit page
  explore/        Explore page
  games/[rawgId]/ Game details page
  login/ signup/ search/
  layout.tsx      Root layout, font and Navbar
  page.tsx        Home page
components/       React components and their CSS Modules
lib/              Auth, database connection, RAWG client and query helpers
models/           Mongoose models: User and SavedGame
tests/            Unit, component and integration tests
docs/             Capstone planning documents
proxy.ts          Redirects logged-out users away from private pages
```

---

## Running it locally

You need **Node.js 22** or newer, a **MongoDB** database (a free [Atlas](https://www.mongodb.com/atlas) cluster works) and a free **[RAWG API key](https://rawg.io/apidocs)**.

1. Clone the repo and install packages:

   ```bash
   git clone https://github.com/Swelniak/springboard-capstone-project.git
   cd springboard-capstone-project
   npm install
   ```

2. Copy the example environment file and fill in your own values:

   ```bash
   cp .env.example .env.local
   ```

   | Variable | What to put |
   |---|---|
   | `MONGODB_URI` | Your MongoDB connection string |
   | `JWT_SECRET` | Any long random string |
   | `RAWG_API_KEY` | Your RAWG API key |

3. Start the dev server and open http://localhost:3000:

   ```bash
   npm run dev
   ```

To make an account an admin, set its `role` to `"admin"` in the `users` collection.

---

## Testing

```bash
npm test
```

The tests don't need a real database or a RAWG key. Integration tests start a throwaway in-memory MongoDB with mongodb-memory-server.

| Type | File | What it checks |
|---|---|---|
| Unit | `tests/unit/gameStatuses.test.ts` | The list of valid game statuses |
| Unit | `tests/unit/libraryUpdates.test.ts` | Checking and cleaning PATCH input for a saved game |
| Unit | `tests/unit/redirects.test.ts` | Only safe, same-site redirects after login |
| Component | `tests/components/LoginForm.test.tsx` | Login form sends the right request, shows server errors and only follows safe redirects |
| Component | `tests/components/LibraryCard.test.tsx` | Library card shows the cover, status and rating |
| Integration | `tests/integration/auth.test.ts` | Signup, login, logout and `/me` against a real database |
| Integration | `tests/integration/library.test.ts` | Library CRUD, and that users can't see or change each other's games |
| Integration | `tests/integration/explore.test.ts` | Explore queries and the admin-only hide review route |

Other checks:

```bash
npm run lint
```

```bash
npx tsc --noEmit
```

---

## Deployment

The live site is a Render **Web Service** connected to this repo's `dev` branch:

- **Build command:** `npm install && npm run build`
- **Start command:** `npm start`
- **Environment variables:** `MONGODB_URI`, `JWT_SECRET`, `RAWG_API_KEY` and `NODE_VERSION=22`
- MongoDB Atlas allows connections from Render.

---

## Future features

Ideas from my mentor and the proposal that I'd like to add next:

- **For You page** with game recommendations based on the genres you rate highly
- **New releases** page
- **Public profiles** where you can see another player's library and reviews, with comments
- **Custom lists** such as "Best co-op games"
- **Stats page** with hours played, games completed per year and favorite genres
- **Weekly email digest** of new reviews and releases
- **Developer accounts** that can submit their games, with admin approval

---

## AI use

I used Claude (Anthropic) as a tutor during this project. It helped me plan, explained concepts, reviewed my code and helped me find bugs, and helped draft the planning documents and this README. I typed and tested the application code myself.

---

## Credits

- Game data and images from [RAWG](https://rawg.io).
- Built by **Michael Welniak** for the Springboard Software Engineering capstone.
