# Capstone Step 3: Frontend Specifications

This document plans the **front-end control flow** and **UI components** for Save File, a Letterboxd-style tracker for video games.

Save File is built with **Next.js (App Router)**, so the pages and the API live in one project. Pages are **Server Components** by default and load data on the server. Parts that need state, effects or click handlers are **Client Components** (marked `"use client"`).

---

## 1. User flow diagram

GitHub draws this diagram automatically from the Mermaid code below.

```mermaid
flowchart TD
    Start([Visitor opens Save File]) --> Home["/ Home"]
    Home --> Search["/search<br/>Search games"]
    Home --> LoggedIn{Logged in?}

    Search --> Game["/games/:rawgId<br/>Game details"]

    Game --> PanelCheck{Logged in?}
    PanelCheck -- No --> LoginNext["/login?next=/games/:rawgId"]
    PanelCheck -- Yes --> InLib{Already in library?}
    InLib -- No --> AddGame["Pick a status<br/>Add to library"]
    InLib -- Yes --> EditLink["Edit button"]
    AddGame --> InLib

    LoggedIn -- No --> Login["/login"]
    LoggedIn -- No --> Signup["/signup"]
    Login <--> Signup
    LoginNext --> Login
    Login -- success --> Redirect["Go to ?next<br/>or /dashboard"]
    Signup -- success --> Redirect

    LoggedIn -- Yes --> Dashboard["/dashboard<br/>My Library"]
    Redirect --> Dashboard
    Dashboard --> Filter["Filter tabs<br/>All, Want to Play, Playing,<br/>Completed, Dropped"]
    Filter --> Dashboard
    Dashboard --> Edit["/dashboard/:rawgId<br/>Edit a saved game"]
    EditLink --> Edit

    Edit --> Save["Save changes<br/>status, rating, hours,<br/>favorite, review, notes"]
    Edit --> Remove["Remove from library<br/>(confirm first)"]
    Save --> Dashboard
    Remove --> Dashboard
    Edit --> Game

    Dashboard -. Log out .-> Home
```

### Route protection

```mermaid
flowchart LR
    Req[Request] --> Proxy{"proxy.ts<br/>valid JWT cookie?"}
    Proxy -- "/dashboard/* and no cookie" --> ToLogin["Redirect to<br/>/login?next=..."]
    Proxy -- "/login or /signup with cookie" --> ToDash["Redirect to /dashboard"]
    Proxy -- otherwise --> Page[Render the page]
    Page --> Check{"Page checks the user again<br/>getCurrentUserId()"}
    Check -- "no user" --> ToLogin
    Check -- "user found" --> Data["Load only that<br/>user's data"]
```

Private pages are checked **twice**: once in `proxy.ts` before the page runs, and again inside the page before it loads any data. The API routes do their own check too, so the data stays safe even if someone calls the API directly.

---

## 2. Pages

| Route | Rendered as | Login needed? | Purpose |
|---|---|---|---|
| `/` | Server | No | Home page: what Save File is, with links to search and sign up |
| `/search` | Client | No | Debounced search box, results grid, "Load more" |
| `/games/[rawgId]` | Server + client panel | No (adding needs login) | Game details from RAWG plus the save panel |
| `/login` | Server page + client form | No (logged-in users are redirected) | Log in, then return to `?next` |
| `/signup` | Server page + client form | No (logged-in users are redirected) | Create an account, then return to `?next` |
| `/dashboard` | Server | **Yes** | My Library: saved games with status filter tabs |
| `/dashboard/[rawgId]` | Server page + client form | **Yes** | Edit or remove one saved game |

Each data-loading route also has a loading state (`loading.tsx` or `<Suspense>`), and the game page has an error page (`error.tsx`) with a retry button.

---

## 3. Component tree

```mermaid
flowchart TD
    Layout["RootLayout<br/>(app/layout.tsx)"] --> Provider["AuthProvider<br/>(client, React Context)"]
    Provider --> Navbar["Navbar (client)"]
    Provider --> Pages[Current page]

    Pages --> SearchPage["SearchPage (client)"]
    SearchPage --> GameCard1[GameCard]

    Pages --> GamePage["GamePage (server)"]
    GamePage --> SavePanel["SaveGamePanel (client)"]

    Pages --> LoginPage["LoginPage (server)"]
    LoginPage --> LoginForm["LoginForm (client)"]
    Pages --> SignupPage["SignupPage (server)"]
    SignupPage --> SignupForm["SignupForm (client)"]

    Pages --> DashPage["DashboardPage (server)"]
    DashPage --> Tabs[Status filter tabs]
    DashPage --> LibraryCard[LibraryCard]

    Pages --> EditPage["EditGamePage (server)"]
    EditPage --> EditForm["EditGameForm (client)"]
```

| Component | Type | What it does |
|---|---|---|
| `AuthProvider` | Client (Context) | Holds the logged-in user for the whole app. Loads it from `GET /api/auth/me`, and offers `setUser` and `logout` |
| `Navbar` | Client | Shows Search, My Library and the username when logged in, or Log in and Sign up when logged out |
| `GameCard` | Shared | A search result: cover, title, year, genres. Links to the game page |
| `LibraryCard` | Shared | A saved game: cover, title, status, rating. Links to the edit page |
| `SaveGamePanel` | Client | On the game page: asks guests to log in, offers a status picker and "Add to library", or shows the saved status with an Edit link |
| `LoginForm` / `SignupForm` | Client | Controlled forms with browser validation, error messages and a safe redirect afterwards |
| `EditGameForm` | Client | Edits status, rating (half stars), hours, favorite, review (with a character counter) and private notes, or removes the game |

---

## 4. State management

| State | Where it lives | Why |
|---|---|---|
| Logged-in user | **React Context** (`AuthProvider`) | Many components need it (Navbar, save panel, forms). Context avoids passing it through every level |
| Search text and results | `useState` in the search page | Only that page uses it |
| Form fields | `useState` in each form | Controlled inputs, reset when the page changes |
| Library filter | **The URL** (`/dashboard?status=Playing`) | Filters can be bookmarked and shared, and the Back button works |
| Saved games | Loaded on the server for each request | The page always shows current data, with no client cache to keep in sync |

---

## 5. Planned additions

These are planned for after the core features. See [Step 5](5-api-plan.md#planned-endpoints) for their API routes.

- **`/explore`**: a global dashboard of the most-saved games, top-rated games and recent reviews from all players.
- **Admin moderation**: users with the `admin` role can hide a review that breaks the rules.
