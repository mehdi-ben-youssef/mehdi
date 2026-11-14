import { useEffect, useState } from "react";
import { ajouterLivre, listerLivres } from "./data/livres.js";
import { listerMembres } from "./data/membres.js";
import { listerEmprunts } from "./data/emprunts.js";
import { Navigate, Route, Routes } from "react-router";
import Layout from "./components/Layout.jsx";
import BooksPage from "./pages/BooksPage.jsx";
import MembersPage from "./pages/MembersPage.jsx";
import LoansPage from "./pages/LoansPage.jsx";

function cleDe(categorieId, disponibles, rafraichir) {
  return `${categorieId}|${disponibles}|${rafraichir}`;
}

export default function App() {
  // --- Catalog ---
  const [categorieId, setCategorieId] = useState(""); // "" = all categories
  const [disponibles, setDisponibles] = useState(false);
  const [rafraichir, setRafraichir] = useState(0); // counter: incremented after each add
  const [resultat, setResultat] = useState(null); // { cle, donnees }
  const [livreSelectionne, setLivreSelectionne] = useState(null); // id of the displayed book, or null

  // --- Members and loans ---
  const [membres, setMembres] = useState(null); // null = not loaded yet
  const [emprunts, setEmprunts] = useState(null);

  // A filter change OR an add reloads the list.
  useEffect(() => {
    const cle = cleDe(categorieId, disponibles, rafraichir);
    listerLivres({ categorieId, disponibles }).then((donnees) =>
      setResultat({ cle, donnees }),
    );
  }, [categorieId, disponibles, rafraichir]);

  // Empty dependency array: these effects only run on the first render.
  useEffect(() => {
    listerMembres().then(setMembres);
  }, []);

  useEffect(() => {
    listerEmprunts().then(setEmprunts);
  }, []);

  const enCours = resultat?.cle !== cleDe(categorieId, disponibles, rafraichir);
  const livres = resultat?.donnees ?? [];

  async function handleAjouter(livre) {
    await ajouterLivre(livre);
    setRafraichir((n) => n + 1); // the list updates thanks to the effect
  }

  return (
    <Routes>
      <Route path="/" element={<Layout />}>
        <Route index element={<Navigate to="/members" replace />} />
        <Route
          path="books"
          element={
            <BooksPage
              categorieId={categorieId}
              disponibles={disponibles}
              onCategorieId={setCategorieId}
              onDisponibles={setDisponibles}
              enCours={enCours}
              livres={livres}
              livreSelectionne={livreSelectionne}
              onSelectionner={setLivreSelectionne}
              onFermer={() => setLivreSelectionne(null)}
              onAjouter={handleAjouter}
            />
          }
        />
        <Route path="members" element={<MembersPage membres={membres} />} />
        <Route path="loans" element={<LoansPage emprunts={emprunts} />} />
      </Route>
    </Routes>
  );
}
