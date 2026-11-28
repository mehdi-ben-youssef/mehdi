# Session 8: Connecting the React app to the Express API

**Goal:** replace the fake data (the 300 ms delay) with real data from our Express API. The pages and components barely change: the work happens in the **data layer** (`client/src/data/`) and on the server.

We connect **one page together (Membres)**. You then connect the other pages yourself, using the same pattern.

```
 React (localhost:5173)                 Express (localhost:3000)            MySQL
┌──────────────────────┐   fetch     ┌─────────────────────┐   SQL     ┌─────────┐
│ MembersPage          │ ──────────▶ │ GET /api/members    │ ────────▶ │ members │
│ src/data/membres.js  │ ◀────────── │ answers with JSON   │ ◀──────── │         │
└──────────────────────┘             └─────────────────────┘           └─────────┘
```

The TP has four stages, as on the slides:

| Stage | What you do | Result |
|---|---|---|
| **A** | Prepare the API: CORS, dates, the missing routes, a JOIN | JSON in the browser |
| **B** | Connect the data layer, then see CORS break | Data from MySQL |
| **C** | Loading and error states | No endless loading |
| **D** | Add and delete a book | Writes reach MySQL |

**Rhythm for every step:** change one thing → refresh → check the Network tab (F12) → read the console if the page is blank.

---

## Before you start: run both servers

Two terminals:

```bash
# Terminal 1, in server/
npm run dev        # → API running on http://localhost:3000

# Terminal 2, in client/
npm run dev        # → http://localhost:5173
```

Open `http://localhost:3000/api/books` in the browser. You should see JSON. If you don't, fix the API first.

---

## Stage A: Prepare the API

All the changes are in `server/`. Finish Stage A before touching React.

### A1. Let the browser read the API (CORS)

```bash
npm install cors
```

**File:** `server/app.js`

```js
const express = require('express');
const cors = require('cors');                 // ← add
const { getAllBooks, getBookById, createBook } = require('./queries');

const app = express();
const PORT = 3000;

app.use(cors());                              // ← add, before the routes
app.use(express.json());
```

**Why?** React runs on port 5173 and the API on port 3000. An **origin** is protocol + host + port, so for the browser these are two different origins. A browser refuses to let JavaScript read an answer from another origin, unless the server allows it. `cors()` makes the server add the header `Access-Control-Allow-Origin: *` to its answers.

| The page comes from `http://localhost:5173` and calls… | Same origin? | Why |
|---|---|---|
| `http://localhost:5173/books` | Yes | Same protocol, host and port |
| `http://localhost:3000/api/books` | **No** | The port differs |
| `https://localhost:5173/books` | **No** | The protocol differs |

> Thunder Client and Postman never complained about this: **only browsers enforce CORS**. You will see it break with your own eyes in step B5.

### A2. Send dates as plain text

**File:** `server/db.js`: add one line to `createPool`:

```js
const pool = mysql.createPool({
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  waitForConnections: true,
  connectionLimit: 10,
  dateStrings: true,                          // ← add
});
```

**Why?** By default MySQL dates become JavaScript `Date` objects, which JSON turns into a timestamp in UTC. In Tunisia (UTC+1), a loan made on 15 September arrives as:

| Without `dateStrings` | With `dateStrings: true` |
|---|---|
| `"2025-09-14T23:00:00.000Z"` (the day before!) | `"2025-09-15"` |

### A3. Return every column of a book

**File:** `server/queries.js`: change **both** book queries:

```js
async function getAllBooks() {
  const [rows] = await pool.query('SELECT * FROM books');
  return rows;
}

async function getBookById(id) {
  const [rows] = await pool.query('SELECT * FROM books WHERE id = ?', [id]);
  return rows[0];
}
```

**Why?** Our queries only returned `id, title, available`. The React list and the book detail also need `publication_year`, `category_id`, `author_id` and `isbn`. The fake data had every field, so the API must too.

### A4. Read routes for members and categories

**File:** `server/queries.js`: add both functions, and add their names to `module.exports`:

```js
async function getAllMembers() {
  const [rows] = await pool.query('SELECT * FROM members');
  return rows;
}

async function getAllCategories() {
  const [rows] = await pool.query('SELECT * FROM categories');
  return rows;
}
```

**File:** `server/app.js`: add the two names to the `require('./queries')`, then add the routes:

```js
app.get('/api/members', async (req, res) => {
  try {
    res.json(await getAllMembers());
  } catch (error) {
    res.status(500).json({ error: 'Failed to load members' });
  }
});

app.get('/api/categories', async (req, res) => {
  try {
    res.json(await getAllCategories());
  } catch (error) {
    res.status(500).json({ error: 'Failed to load categories' });
  }
});
```

### A5. Loans: your first JOIN

Start with the same pattern as the members. Add this to `queries.js` (and to `module.exports`):

```js
async function getAllLoans() {
  const [rows] = await pool.query('SELECT * FROM loans');
  return rows;
}
```

And the route in `app.js` (add `getAllLoans` to the `require` too):

```js
app.get('/api/loans', async (req, res) => {
  try {
    res.json(await getAllLoans());
  } catch (error) {
    res.status(500).json({ error: 'Failed to load loans' });
  }
});
```

Now open `http://localhost:3000/api/loans` and look closely:

```json
{ "id": 1, "member_id": 1, "book_id": 4, "loan_date": "2025-09-15", "return_date": null }
```

**The problem:** the loans table only stores **ids**. But our `ListeEmprunts` component displays `e.book_title` and `e.member_name`. With this answer, the "Livre" and "Membre" columns would be empty. The title lives in `books`, and the name lives in `members`.

**The fix:** a `JOIN` asks MySQL to glue each loan to its book and to its member, in a single query. Replace the query:

```js
async function getAllLoans() {
  const [rows] = await pool.query(`
    SELECT loans.*,
           books.title AS book_title,
           CONCAT(members.first_name, ' ', members.last_name) AS member_name
    FROM loans
    JOIN books   ON books.id   = loans.book_id
    JOIN members ON members.id = loans.member_id
    ORDER BY loans.id
  `);
  return rows;
}
```

| Piece | Role |
|---|---|
| `JOIN books ON books.id = loans.book_id` | For each loan, find the book whose `id` equals the loan's `book_id` |
| `JOIN members ON members.id = loans.member_id` | Same thing for the member |
| `loans.*` | Keep every column of the loan |
| `books.title AS book_title` | Take the title, and rename it in the answer to the name React expects |
| `CONCAT(…) AS member_name` | Build one string "First Last" from two columns |
| `` `…` `` (backticks) | A JavaScript template string, so the SQL can span several lines |

Refresh `/api/loans`:

```json
{ "id": 1, "member_id": 1, "book_id": 4, "loan_date": "2025-09-15", "return_date": null,
  "book_title": "The Left Hand of Darkness", "member_name": "Amine Trabelsi" }
```

> **Rule:** when the page needs data from several tables, join on the **server**. One request, one SQL query, instead of three requests and a merge in React.

### A6. Books: handle errors and an unknown id

Two problems with our book routes:
- They have no `try/catch`, unlike the new routes.
- `getBookById(999)` returns `undefined`, and `res.json(undefined)` answers **200 with an empty body**. React would then crash on `Unexpected end of JSON input`. An unknown book must answer **404**.

**File:** `server/app.js`: replace the two `GET` book routes:

```js
app.get('/api/books', async (req, res) => {
  try {
    res.json(await getAllBooks());
  } catch (error) {
    res.status(500).json({ error: 'Failed to load books' });
  }
});

app.get('/api/books/:id', async (req, res) => {
  try {
    const book = await getBookById(req.params.id);
    if (!book) {
      return res.status(404).json({ error: 'Book not found' });
    }
    res.json(book);
  } catch (error) {
    res.status(500).json({ error: 'Failed to load the book' });
  }
});
```

### Stage A checkpoint

`nodemon` restarts the server by itself. Open each address:

| Open | You should see |
|---|---|
| `localhost:3000/api/books` | The 12 books, each with `publication_year` |
| `localhost:3000/api/books/999` | `{"error":"Book not found"}` (status 404 in the Network tab) |
| `localhost:3000/api/members` | The 5 members |
| `localhost:3000/api/loans` | 5 loans with `book_title`, `member_name`, dates like `"2025-09-15"`, and `"return_date": null` for the active ones |
| `localhost:3000/api/categories` | The 5 categories |

**Don't open React before this works.**

---

## Stage B: Connect the data layer

### B1. Step one: from static data to API functions

**Where is the data loaded today?** In a `useEffect`. Open `client/src/App.jsx`:

```jsx
useEffect(() => {
  listerMembres().then(setMembres);
}, []);
```

After the first render, this `useEffect` calls `listerMembres()` and puts the result in the `membres` state. But look inside `data/membres.js`: `listerMembres()` returns the **static data** we prepared (the `MEMBRES` array, after a fake 300 ms delay). Nothing comes from the database.

**Today's idea:** the `useEffect` calls **stay where they are**. Only the data functions change: instead of returning static data, they will call **our API**, so the data comes from MySQL.

| | Before | After |
|---|---|---|
| The `useEffect` | Calls a data function | **Still calls a data function, at the same place** |
| The data function | Returns a static array written in a JS file | Calls the API with `fetch` |
| Where the data comes from | The JS file | MySQL, through Express |

The journey of one page load: the page mounts → the `useEffect` calls the data function → `fetch` sends the request → Express runs the SQL → the JSON comes back → `setState` re-renders the page.

**First, rename the data functions.** We give them the English names of an API (`get`, `create`), the same names as on the slides. Rename each function **where it is defined**, then **everywhere it is called** (the `import` and the call):

| Old name (static) | New name (API) | Defined in | Called in |
|---|---|---|---|
| `listerMembres` | `getMembres` | `data/membres.js` | `App.jsx` |
| `listerEmprunts` | `getEmprunts` | `data/emprunts.js` | `App.jsx` |
| `listerLivres` | `getLivres` | `data/livres.js` | `pages/BooksPage.jsx` |
| `obtenirLivre` | `getLivre` | `data/livres.js` | `components/FicheLivre.jsx` |
| `ajouterLivre` | `createLivre` | `data/livres.js` | `pages/BooksPage.jsx` |

For example, in `pages/BooksPage.jsx`:

```jsx
// Before
import { ajouterLivre, listerLivres } from "../data/livres.js";
// …
listerLivres({ categorieId, disponibles }).then((donnees) =>

// After
import { createLivre, getLivres } from "../data/livres.js";
// …
getLivres({ categorieId, disponibles }).then((donnees) =>
```

And in `App.jsx`:

```jsx
// Before
listerMembres().then(setMembres);
// After
getMembres().then(setMembres);
```

> **VS Code tip:** put the cursor on the function name where it is defined, press **F2** (Rename Symbol), type the new name: VS Code also updates the imports and the calls. Then check each file in the table.

**Checkpoint:** refresh every page. Everything works **exactly as before**, still with the static data, and the console has no red error. If a page is blank, a call still uses an old name: the console tells you which one (`… is not defined` or `does not provide an export named …`).

Now we can change what these functions do inside, one at a time.

### B2. Create one helper for all the requests

**File:** `client/src/data/api.js` (new)

```js
const API_URL = "http://localhost:3000/api";

export async function request(path, options) {
  const response = await fetch(`${API_URL}${path}`, options);

  if (!response.ok) {
    const error = new Error(`Request failed (${response.status})`);
    error.status = response.status;
    throw error;
  }

  if (response.status === 204) return null;   // DELETE: no body to read

  return response.json();
}
```

**Why?** Every data function will call `request`, so the checks are written **once**.

| Line | Role |
|---|---|
| `fetch(url, options)` | Sends the HTTP request. Returns a **Promise** of a `Response`. |
| `response.ok` | `true` for 200 to 299. |
| `throw error` | `fetch` does **not** fail on a 404 or a 500: it only fails when the network fails (server down). So we throw ourselves. |
| `error.status` | We keep the status, so the caller can react (for example, to a 404). |
| `status === 204` | "No Content": there is nothing to parse. |
| `response.json()` | Reads the body and turns the JSON text into JavaScript. It is a Promise too. |

### B3. Rewrite the members function

**File:** `client/src/data/membres.js`: replace the **whole file** (the fake `MEMBRES` array and the 300 ms delay go away):

```js
import { request } from "./api.js";

export function getMembres() {
  return request("/members");
}
```

**Why?** Since step B1, `App.jsx` imports `getMembres`, so we keep that **name**. It still returns a Promise of an array of members, exactly like before, so the `useEffect` in `App.jsx`, `MembersPage` and `ListeMembres` don't change: only where the data **comes from** does.

### B4. Try it

Open `http://localhost:5173/members`.

| Do this | You should see |
|---|---|
| Refresh the page | "Chargement des membres…" for a moment, then the 5 members |
| In MySQL, run `UPDATE members SET first_name = 'Test' WHERE id = 1;` then press F5 | The first member is now called **Test**: the data really comes from MySQL |
| Press F12, open the **Network** tab, refresh | A request named `members`, status **200**. Click it, then **Response**: the JSON |

> In development, React runs `useEffect` **twice** (StrictMode). You may see the `members` request twice in the Network tab. That's normal.

Put the name back: `UPDATE members SET first_name = 'Amine' WHERE id = 1;`

### B5. See CORS break (3 minutes)

You added `cors()` in step A1 without ever seeing the problem it solves. Let's see it.

1. In `server/app.js`, comment out the line: `// app.use(cors());` and save. `nodemon` restarts.
2. Refresh `/members`. The page stays on "Chargement des membres…" (we fix that in Stage C). Open the **Console**: a red error says
   `Access to fetch at 'http://localhost:3000/api/members' from origin 'http://localhost:5173' has been blocked by CORS policy`.
3. Open the **Network** tab: the `members` request is marked as a **CORS error**.
4. Now open `http://localhost:3000/api/members` directly in a new tab. **The JSON is there.** The server works perfectly.
5. Put `app.use(cors());` back, save, and refresh `/members`: the members are back. In the Network tab, click `members`, then **Headers** → **Response Headers**. Find the line:
   ```
   Access-Control-Allow-Origin: *
   ```
   That is the line `cors()` adds.

**What you just proved:**

| Observation | Meaning |
|---|---|
| The API works in its own tab (step 4) | The server never refused anything |
| `fetch` from port 5173 is blocked (step 2) | The **browser** refuses to hand the answer to JavaScript from another origin |
| The header appears with `cors()` (step 5) | The server's header is what tells the browser "this origin may read me" |

That is also why Postman never showed the error: Postman is not a browser.

### B6. Your turn: books and loans

Connect the other data functions with the same pattern. Keep the **names** from step B1: only the inside changes.

| Function | File | Call to write |
|---|---|---|
| `getEmprunts()` | `data/emprunts.js` | `request("/loans")` |
| `getLivres(filtres)` | `data/livres.js` | `request("/books")`, then filter (see below) |
| `getLivre(id)` | `data/livres.js` | ``request(`/books/${id}`)`` (see below) |

In `livres.js`, **keep** `CATEGORIES`, `AUTEURS`, `nomCategorie`, `nomAuteur` and `filtrerLivres`. **Remove** `LIVRES_INITIAUX`, `DELAI_MS`, `attendre` and the `let livres` list. Add `import { request } from "./api.js";` at the top.

> **Hint for `getLivres`:** our API does not filter. Get every book, then reuse your own `filtrerLivres`, exactly as before:
> ```js
> export async function getLivres({ categorieId = "", disponibles = false } = {}) {
>   const livres = await request("/books");
>   return filtrerLivres(livres, { categorieId, disponibles });
> }
> ```

> **Hint for `getLivre`:** `FicheLivre` displays `err.message` when the promise fails. A 404 gives the message "Request failed (404)", which is not very friendly. Turn it into a clear message:
> ```js
> export function getLivre(id) {
>   return request(`/books/${id}`).catch((error) => {
>     if (error.status === 404) throw new Error(`Livre ${id} introuvable.`);
>     throw error;
>   });
> }
> ```

> **Categories and authors:** the filters and the form still read the fixed `CATEGORIES` and `AUTEURS` lists in `livres.js`. They match the database, so we keep them for now. **Bonus:** load the categories from `/api/categories` instead (you will need a state in the components that use them).

Check: the loans show their dates like `2025-09-15`, and each book in the detail has its year.

> MySQL sends `available` as `1` or `0`, not `true` / `false`. Our code only tests `if (l.available)`, so both work.

---

## Stage C: Loading and error states

Stop the server (Ctrl+C in terminal 1), then refresh `/members`.

The page says "Chargement des membres…" **forever**. In the console, a red error appears (for example `Failed to fetch`). The Promise failed and **nobody caught it**.

Restart the server, then fix this.

### C1. Catch the errors in App.jsx

**File:** `client/src/App.jsx`

```jsx
const [erreur, setErreur] = useState(null);                    // ← add

useEffect(() => {
  const echec = () => setErreur("Impossible de charger les données.");
  getMembres().then(setMembres).catch(echec);
  getEmprunts().then(setEmprunts).catch(echec);
}, []);
```

(You can merge your two `useEffect` into this one.)

In the routes, pass the new prop:

```jsx
<Route path="members" element={<MembersPage membres={membres} erreur={erreur} />} />
<Route path="loans" element={<LoansPage emprunts={emprunts} erreur={erreur} />} />
```

### C2. Give MembersPage its three states

**File:** `client/src/pages/MembersPage.jsx`

```jsx
import ListeMembres from "../components/ListeMembres.jsx";

export default function MembersPage({ membres, erreur }) {
  let contenu;
  if (erreur) {
    contenu = <p role="alert">{erreur}</p>;
  } else if (membres === null) {
    contenu = <p>Chargement des membres…</p>;
  } else {
    contenu = <ListeMembres membres={membres} />;
  }

  return (
    <section>
      <h2>Membres</h2>
      {contenu}
    </section>
  );
}
```

**Why?** A request always has **three states**:

| State | How we know | What the page shows |
|---|---|---|
| Loading | `membres === null` | "Chargement des membres…" |
| Error | `erreur` is set | The error message |
| Success | `membres` is an array | The list |

The order matters: error first, then loading, then success. `role="alert"` lets screen readers announce the error.

### C3. Your turn: LoansPage and BooksPage

- **`LoansPage`**: same pattern as `MembersPage`.
- **`BooksPage`** is different: it loads its books **itself** (because of the filters), not in `App.jsx`. So it needs its own `erreur` state and its own `.catch`:

```jsx
const [erreur, setErreur] = useState(null);

useEffect(() => {
  const cle = cleDe(categorieId, disponibles, rafraichir);
  getLivres({ categorieId, disponibles })
    .then((donnees) => setResultat({ cle, donnees }))
    .catch(() => setErreur("Impossible de charger les livres."));
}, [categorieId, disponibles, rafraichir]);
```

Then, in the "Catalogue" section, show `<p role="alert">{erreur}</p>` **instead of** the list when `erreur` is set.

**Test:** stop the server and refresh each page. You get the error message instead of an endless loading message. Restart the server and refresh: the data is back.

---

## Stage D: Add and delete a book

### D1. Prepare the server: a full POST, and a DELETE

Two problems on the server:
- `createBook` only saves `title` and `available`. Our form also sends `author_id`, `category_id` and `publication_year`: they would be lost.
- There is no `DELETE` route yet.

**File:** `server/queries.js`: replace `createBook`, add `deleteBook` (and add it to `module.exports`):

```js
async function createBook(book) {
  const { title, isbn, publication_year, available = true, category_id, author_id } = book;
  const [result] = await pool.query(
    'INSERT INTO books (title, isbn, publication_year, available, category_id, author_id) VALUES (?, ?, ?, ?, ?, ?)',
    [title, isbn, publication_year, available, category_id, author_id]
  );
  return getBookById(result.insertId);
}

async function deleteBook(id) {
  const [result] = await pool.query('DELETE FROM books WHERE id = ?', [id]);
  return result.affectedRows;      // 0 if no book had this id
}
```

> A field missing from the body is `undefined`, and `mysql2` saves it as `NULL`.

**File:** `server/app.js`: replace the POST route, and add the DELETE route (add `deleteBook` to the `require`):

```js
app.post('/api/books', async (req, res) => {
  if (!req.body.title) {
    return res.status(400).json({ error: 'Title is required' });
  }
  try {
    res.status(201).json(await createBook(req.body));
  } catch (error) {
    res.status(500).json({ error: 'Failed to create the book' });
  }
});

app.delete('/api/books/:id', async (req, res) => {
  try {
    const deleted = await deleteBook(req.params.id);
    if (deleted === 0) {
      return res.status(404).json({ error: 'Book not found' });
    }
    res.status(204).end();         // 204 No Content: success, no body
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete the book' });
  }
});
```

### D2. Two data functions

**File:** `client/src/data/livres.js`: replace the fake `createLivre`, and add `deleteLivre`:

```js
const JSON_HEADERS = { "Content-Type": "application/json" };

export function createLivre(livre) {
  return request("/books", {
    method: "POST",
    headers: JSON_HEADERS,
    body: JSON.stringify(livre),
  });
}

export function deleteLivre(id) {
  return request(`/books/${id}`, { method: "DELETE" });
}
```

**Why?**

| Option | Role |
|---|---|
| `method` | `fetch` sends a GET by default. |
| `headers` | `Content-Type: application/json` tells Express to parse the body. **Without it, `req.body` is empty and the API answers 500.** |
| `body` | Must be text: `JSON.stringify` turns the object into JSON. |

### D3. Adding a book: already wired

Look at what you already have:
- `BooksPage.handleAjouter` waits for `createLivre`, then increments `rafraichir`: the effect **reloads the list from the server**.
- `FormulaireLivre` waits for `onAjouter` inside a `try/catch` and shows "Échec de l'ajout" if it fails.

So nothing else changes: since `createLivre` now sends a real POST, the form writes to MySQL.

**Why reload the list instead of using the POST answer?** The server is the source of truth. The list must also respect the current filters, and MySQL may fill in columns itself (for example `available`, which defaults to `1`). Reloading gives the exact rows of the database.

### D4. Delete a book (bonus)

**File:** `client/src/pages/BooksPage.jsx`: import `deleteLivre`, then add a handler and pass it to `FicheLivre`:

```jsx
async function handleSupprimer(id) {
  await deleteLivre(id);
  setLivreSelectionne(null);       // close the detail
  setRafraichir((n) => n + 1);     // reload the list from the server
}
```

```jsx
<FicheLivre
  livreId={livreSelectionne}
  onFermer={() => setLivreSelectionne(null)}
  onSupprimer={handleSupprimer}
/>
```

**File:** `client/src/components/FicheLivre.jsx`: receive `onSupprimer`, add a button, and show an error if the deletion fails:

```jsx
export default function FicheLivre({ livreId, onFermer, onSupprimer }) {
  const [resultat, setResultat] = useState(null);
  const [echecSuppression, setEchecSuppression] = useState(null); // id of the book that failed

  async function handleSupprimer() {
    try {
      await onSupprimer(livreId);
    } catch {
      setEchecSuppression(livreId);
    }
  }

  // … the rest of the component, then next to the "Fermer" button:
  //   <button onClick={handleSupprimer}>Supprimer</button>
  //   {echecSuppression === livreId && (
  //     <p role="alert" className="erreur">Suppression impossible.</p>
  //   )}
}
```

> We store the **id** of the book that failed, not just `true`: if you then open another book, its detail doesn't show the old error.

### Stage D test

| Do this | You should see |
|---|---|
| Add a book with the form | "Livre ajouté." and the new book is in the list |
| Press F5 | It is **still there** (before today, F5 erased it) |
| In MySQL: `SELECT * FROM books ORDER BY id DESC LIMIT 1;` | The new book is in the database, with its year, author and category |
| Open that book, click "Supprimer" | The detail closes and the book disappears from the list |
| Open "The Left Hand of Darkness" (id 4, on loan), click "Supprimer" | "Suppression impossible.": MySQL's foreign key refuses, because a loan still points to this book |

---

## Final test plan

| Do this | Expected |
|---|---|
| Open `/members` | "Chargement…", then the 5 members from MySQL |
| Change a member in MySQL, press F5 | The page shows the change |
| Open `/books` | The 12 books from the database; the filters still work |
| Click a book | Its detail, with its year |
| Open `/loans` | Book titles, member names, and dates like `2025-09-15`, not a timestamp |
| Stop the server and refresh | An error message, not an endless loading |
| Add a book, press F5, then delete a book on loan | The book stays after F5; the deletion shows an error |

---

## Something's wrong?

| Symptom | Cause | Fix |
|---|---|---|
| Console: `blocked by CORS policy` | `cors()` is missing, or the server wasn't restarted | A1 |
| `Failed to fetch`, or the request is red in the Network tab | The server is not running, or the port is wrong | Before you start |
| Status **404** on `/api/members` | The route doesn't exist on the server | A4 |
| `Unexpected token '<', "<!doctype "... is not valid JSON` | The URL points at the React page instead of the API: wrong port, or `/api` missing | Check `API_URL` in `api.js` |
| A loan date is one day early, or contains `T23:00` | `dateStrings: true` is missing | A2 |
| The year is blank on a book | The query doesn't return every column | A3 |
| The "Livre" and "Membre" columns of the loans are empty | `getAllLoans` has no JOIN | A5 |
| `Unexpected end of JSON input` on an unknown book | The route answers 200 with no body instead of 404 | A6 |
| Stuck on "Chargement…" | The error isn't caught | Stage C |
| Adding a book answers **500** | `Content-Type: application/json` is missing | D2 |
| A new book has no author, category or year | `createBook` only saves the title | D1 |
| Deleting answers **404** for every book | The `DELETE` route is missing | D1 |

---

## Homework: edit a book

Work on a branch: `git checkout -b homework/session-8`. We validate it at the start of Session 9.

**1. The server route** (`server/queries.js` and `server/app.js`):

```js
async function updateBook(id, book) {
  const { title, isbn, publication_year, available, category_id, author_id } = book;
  const [result] = await pool.query(
    'UPDATE books SET title = ?, isbn = ?, publication_year = ?, available = ?, category_id = ?, author_id = ? WHERE id = ?',
    [title, isbn, publication_year, available, category_id, author_id, id]
  );
  return result.affectedRows;
}
```

Write the `app.put('/api/books/:id', …)` route yourself: 400 without a title, 404 if no row changed, otherwise answer with the updated book (`getBookById`).

**2. The data function** (`client/src/data/livres.js`):

```js
export function updateLivre(id, livre) {
  return request(`/books/${id}`, {
    method: "PUT",
    headers: JSON_HEADERS,
    body: JSON.stringify(livre),
  });
}
```

**3. The interface:** a "Modifier" button in `FicheLivre` that shows a form filled with the book's current data. On success, reload the list; on failure, show a message.

> **PUT replaces the whole book.** If you send only `{ title: "New title" }`, MySQL sets `isbn`, `publication_year` and `available` to `NULL`. Always send the **whole** book, with only one field changed:
> ```js
> updateLivre(livre.id, { ...livre, title: nouveauTitre });
> ```

---

**When it works:** commit.

```bash
git add .
git commit -m "Session 8: React connected to the API"
git push origin main
```

Check `git status` first: `.env` and `node_modules` must not appear.
