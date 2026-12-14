# Capstone Step 5: API Specifications

Save File's back end is a **RESTful JSON API** built with Next.js route handlers (`app/api/**/route.ts`). The front end and the API run in the same app, so requests go to relative URLs like `/api/library`.

Game data comes from the external **RAWG API**. The RAWG key stays on the server: the browser only ever talks to Save File's own API.

---

## 1. Authentication

| Item | How it works |
|---|---|
| Passwords | Hashed with **bcrypt** (12 rounds) |
| Session | A **JWT** (signed with HS256, expires in 7 days) stored in an **httpOnly cookie** named `savefile_token` |
| Cookie settings | `httpOnly` (JavaScript can't read it), `sameSite: lax`, `secure` in production |
| Who is the user? | Routes read the user ID from the cookie with `getCurrentUserId()`. The client never sends a user ID |

**Auth column below:** "Public" means anyone can call it. "Logged in" means the route returns **401** without a valid cookie.

---

## 2. Endpoints

### Auth

| Method | Path | Auth | Body | Success | Errors |
|---|---|---|---|---|---|
| POST | `/api/auth/signup` | Public | `{ username, email, password }` | **201** `{ user }` and sets the cookie | 400 missing or invalid fields, password not 8–72 characters · 409 username or email taken |
| POST | `/api/auth/login` | Public | `{ email, password }` | **200** `{ user }` and sets the cookie | 400 missing fields · 401 wrong email or password (same message for both) |
| POST | `/api/auth/logout` | Public | none | **200** `{ message }` and clears the cookie | none |
| GET | `/api/auth/me` | Logged in | none | **200** `{ user }` | 401 |

`user` is always `{ id, username, email, avatarUrl, bio, role }`. The password hash is never returned.

### Games (from RAWG)

| Method | Path | Auth | Query / params | Success | Errors |
|---|---|---|---|---|---|
| GET | `/api/games/search` | Public | `?q=hades&page=1` | **200** `{ games, total, hasMore }` | 400 empty search or bad page · 502 RAWG unavailable |
| GET | `/api/games/:rawgId` | Public | `rawgId` = positive whole number | **200** `{ game }` | 400 bad ID · 404 no such game · 502 RAWG unavailable |

Each game in search results is `{ rawgId, title, coverUrl, released, genres, platforms }`. Game details add `description, metacritic, averagePlaytime, website, developers, publishers, esrbRating`.

### Library (the user's saved games)

| Method | Path | Auth | Body / query | Success | Errors |
|---|---|---|---|---|---|
| GET | `/api/library` | Logged in | optional `?status=Playing` | **200** `{ games }`, newest change first | 400 invalid status |
| POST | `/api/library` | Logged in | `{ rawgId, status? }` (status defaults to "Want to Play") | **201** `{ savedGame }` | 400 bad rawgId or status · 404 game not in RAWG · 409 already saved · 502 RAWG unavailable |
| GET | `/api/library/:rawgId` | Logged in | none | **200** `{ savedGame }` or `{ savedGame: null }` if not saved | 400 bad ID |
| PATCH | `/api/library/:rawgId` | Logged in | any of `{ status, rating, review, notes, hoursPlayed, isFavorite }` | **200** `{ savedGame }` | 400 invalid field or nothing to update · 404 not in your library |
| DELETE | `/api/library/:rawgId` | Logged in | none | **204** (no body) | 400 bad ID · 404 not in your library |

---

## 3. Validation rules

The server checks every field, even though the forms check them too, because anyone can send requests without using the website.

| Field | Rule |
|---|---|
| `username` | 3–30 characters, unique |
| `email` | Valid format, unique, stored lowercase |
| `password` | 8–72 characters (bcrypt only reads the first 72 bytes) |
| `rawgId` | Positive whole number |
| `status` | `Want to Play`, `Playing`, `Completed` or `Dropped` |
| `rating` | `null`, or 0.5–5 in half steps (4.5 is allowed, 4.3 is not) |
| `review` | Text, up to 2000 characters |
| `notes` | Text, up to 5000 characters |
| `hoursPlayed` | Number from 0 to 100000 |
| `isFavorite` | `true` or `false` |

**PATCH only changes allowed fields.** The server copies only the fields above into the update, so a request can't change `user`, `title` or anything else.

---

## 4. Business rules

- **Ownership:** every library query includes the logged-in user's ID. A game saved by someone else returns **404**, so users can't read, edit or even confirm the existence of other people's entries.
- **No duplicates:** a unique index on `{ user, rawgId }` means each game can be saved once per user (**409** otherwise).
- **Trusted game data:** when saving, the server looks up the title, cover, genres and platforms from RAWG itself instead of trusting values from the client.
- **Dates follow the status:**
  - Changing to **Playing** or **Completed** sets `startedAt` if it isn't set yet.
  - Changing to **Completed** sets `completedAt` to now.
  - Changing to any other status clears `completedAt`.
  - Saving the same status again changes no dates.

---

## 5. Example

Rate a game and mark it completed:

```http
PATCH /api/library/274755
Content-Type: application/json
Cookie: savefile_token=...

{ "status": "Completed", "rating": 4.5, "hoursPlayed": 32, "review": "Best roguelike I've played." }
```

Response **200**:

```json
{
  "savedGame": {
    "_id": "6750f1...",
    "rawgId": 274755,
    "title": "Hades",
    "status": "Completed",
    "rating": 4.5,
    "hoursPlayed": 32,
    "review": "Best roguelike I've played.",
    "startedAt": "2026-12-09T18:02:11.000Z",
    "completedAt": "2026-12-09T18:02:11.000Z",
    "updatedAt": "2026-12-09T18:02:11.000Z"
  }
}
```

An invalid rating (`"rating": 4.3`) returns **400**:

```json
{ "error": "Rating must be from 0.5 to 5 in half-star steps, or null" }
```

---

## 6. Error format

Every error response uses the same shape, so the front end can always show `data.error`:

```json
{ "error": "A message that is safe to show the user" }
```

| Code | Meaning in Save File |
|---|---|
| 400 | The request is invalid (bad field, missing field, bad ID) |
| 401 | Not logged in, or wrong email or password |
| 404 | Not found, or not yours |
| 409 | Already exists (username, email or saved game) |
| 502 | RAWG is unavailable. Server logs record the details, but the RAWG key and URL are never logged or returned |

---

## Planned endpoints

These are planned for after the core features:

| Method | Path | Auth | Purpose |
|---|---|---|---|
| GET | `/api/explore` | Public | *Not built as a route: the Explore page reads the database on the server with `lib/explore.ts`.* Most-saved games, top-rated games and recent reviews |
| PATCH | `/api/admin/reviews/:savedGameId` | **Admin only** (403 for other roles) | Hide a review that breaks the rules |
