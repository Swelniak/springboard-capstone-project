# Capstone Step 4: Database Model

Save File stores its data in **MongoDB Atlas** and uses **Mongoose** for schemas and validation.

Game information (titles, covers, descriptions, platforms) comes from the **RAWG API** and is **not** copied into its own collection. The database stores only what belongs to Save File's users: their accounts and their saved games.

---

## 1. Diagram

```mermaid
erDiagram
    USER ||--o{ SAVED_GAME : "saves"
    SAVED_GAME }o--|| RAWG_GAME : "refers to (by rawgId)"

    USER {
        ObjectId _id PK
        string username UK "3 to 30 characters"
        string email UK "stored lowercase"
        string password "bcrypt hash, never returned"
        string role "player, developer or admin"
        boolean isPublic "default true"
        string avatarUrl
        string bio "up to 300 characters"
        date createdAt
        date updatedAt
    }

    SAVED_GAME {
        ObjectId _id PK
        ObjectId user FK "the owner"
        number rawgId "RAWG game id"
        string title "copied from RAWG"
        string coverUrl "copied from RAWG"
        string_list genres "copied from RAWG"
        string_list platforms "copied from RAWG"
        string status "Want to Play, Playing, Completed or Dropped"
        boolean isFavorite
        number rating "0.5 to 5 in half steps, or null"
        string review "up to 2000 characters"
        string notes "private, up to 5000 characters"
        boolean reviewHidden "set by admin, default false"
        number hoursPlayed "0 or more"
        date startedAt "set when first Playing"
        date completedAt "set when Completed"
        date createdAt
        date updatedAt
    }

    RAWG_GAME {
        number id "external, not stored"
        string name
        string background_image
        string released
        string description_raw
    }
```

**One user has many saved games.** Each saved game belongs to exactly one user and points to one RAWG game by its `rawgId`.

`RAWG_GAME` is shown for context only. It lives in the external RAWG API, not in this database.

---

## 2. Collections

### `users`

| Field | Type | Rules |
|---|---|---|
| `username` | String | Required, **unique**, trimmed, 3–30 characters |
| `email` | String | Required, **unique**, trimmed, lowercase, must look like an email |
| `password` | String | Required. A **bcrypt hash** (12 rounds), never the real password. `select: false`, so queries leave it out unless they ask for it |
| `role` | String | `player` (default), `developer` or `admin` |
| `isPublic` | Boolean | Default `true`. For public profiles later |
| `avatarUrl` | String | Default `""` |
| `bio` | String | Up to 300 characters |
| `createdAt`, `updatedAt` | Date | Added automatically (`timestamps: true`) |

### `savedgames`

| Field | Type | Rules |
|---|---|---|
| `user` | ObjectId → `users` | Required. The owner |
| `rawgId` | Number | Required. The game's ID in RAWG |
| `title`, `coverUrl`, `genres`, `platforms` | String / String[] | Copied from RAWG when the game is saved (see "Design decisions") |
| `status` | String | One of `Want to Play` (default), `Playing`, `Completed`, `Dropped` |
| `isFavorite` | Boolean | Default `false` |
| `rating` | Number or null | 0.5–5 in **half-star steps**, or `null` for no rating |
| `review` | String | Up to 2000 characters |
| `notes` | String | Private notes, up to 5000 characters |
| `hoursPlayed` | Number | 0 or more |
| `startedAt` | Date or null | Set the first time the status becomes Playing or Completed |
| `completedAt` | Date or null | Set when the status becomes Completed, cleared if it changes again |
| `createdAt`, `updatedAt` | Date | Added automatically. The library is sorted by `updatedAt`, newest first |

### Indexes

| Index | Why |
|---|---|
| `users.username` (unique) | No two users can share a username |
| `users.email` (unique) | No two accounts can share an email |
| `savedgames { user, rawgId }` (unique) | A user can save each game **only once**. The API returns 409 if they try again |
| `savedgames { user, status }` | Fast filtering for the dashboard tabs (`/dashboard?status=Playing`) |

---

## 3. Design decisions

**Saved games are their own collection, not an array inside the user.**
A user's library can grow to hundreds of games. A separate collection keeps user documents small, lets each saved game be updated on its own, and makes "all games in my library with status X" a simple indexed query. It will also make cross-user queries easy later, such as "most-saved games" for the Explore page.

**Some RAWG data is copied into each saved game.**
`title`, `coverUrl`, `genres` and `platforms` are stored when the game is saved. That way the dashboard can show a whole library from **one database query**, without calling RAWG once per game, which would be slow and would use up the API's rate limit. Full details such as the description are always loaded live from RAWG on the game page.

**The server fetches game data itself.**
When a game is saved, the client sends only the `rawgId` and status. The server looks up the title and cover from RAWG, so a user can't save a fake title or a harmful image URL.

**The owner always comes from the login cookie.**
The `user` field is set from the JWT cookie on the server, never from the request body. Every query includes `{ user: userId }`, so users can only read or change their own saved games.

---

## 4. Challenges and shortcomings

| Issue | Impact | Possible fix |
|---|---|---|
| Copied RAWG data can go out of date | If RAWG changes a game's cover or title, the library shows the old one | Refresh a saved game's copied fields when its game page is visited |
| One review per saved game | A user can't keep separate reviews for replays | A separate `reviews` collection with one entry per playthrough |
| `role` and `isPublic` aren't used yet | No admin tools or public profiles yet | Planned: admin moderation and an Explore page (see [Step 5](5-api-plan.md#planned-endpoints)) |
| Depends on the RAWG API | If RAWG is down, search and game pages fail. The library still works because of the copied data | Already handled: those pages show a friendly error with a retry button |
