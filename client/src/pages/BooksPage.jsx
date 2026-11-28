import { useEffect, useState } from "react";
import FicheLivre from "../components/FicheLivre.jsx";
import FiltresLivres from "../components/FiltresLivres.jsx";
import FormulaireLivre from "../components/FormulaireLivre.jsx";
import ListeLivres from "../components/ListeLivres.jsx";
import {
  createLivre,
  deleteLivre,
  getLivres,
  updateLivre,
} from "../data/livres.js";

function cleDe(categorieId, disponibles, rafraichir) {
  return `${categorieId}|${disponibles}|${rafraichir}`;
}

export default function BooksPage() {
  const [categorieId, setCategorieId] = useState("");
  const [disponibles, setDisponibles] = useState(false);
  const [rafraichir, setRafraichir] = useState(0);
  const [resultat, setResultat] = useState(null);
  const [livreSelectionne, setLivreSelectionne] = useState(null);
  const [erreur, setErreur] = useState(null);

  useEffect(() => {
    let actif = true;
    const cle = cleDe(categorieId, disponibles, rafraichir);

    getLivres({ categorieId, disponibles })
      .then((donnees) => {
        if (actif) setResultat({ cle, donnees });
      })
      .catch(() => {
        if (actif) {
          setErreur({ cle, message: "Impossible de charger les livres." });
        }
      });

    return () => {
      actif = false;
    };
  }, [categorieId, disponibles, rafraichir]);

  const cleCourante = cleDe(categorieId, disponibles, rafraichir);
  const enCours = resultat?.cle !== cleCourante;
  const livres = resultat?.cle === cleCourante ? resultat.donnees : [];
  const erreurCourante =
    erreur?.cle === cleCourante ? erreur.message : null;

  async function handleAjouter(livre) {
    await createLivre(livre);
    setRafraichir((n) => n + 1);
  }

  async function handleSupprimer(id) {
    await deleteLivre(id);
    setLivreSelectionne(null);
    setRafraichir((n) => n + 1);
  }

  async function handleModifier(id, livre) {
    const livreModifie = await updateLivre(id, livre);
    setRafraichir((n) => n + 1);
    return livreModifie;
  }

  return (
    <>
      <section>
        <h2>Filtres</h2>
        <FiltresLivres
          categorieId={categorieId}
          disponibles={disponibles}
          onCategorieId={setCategorieId}
          onDisponibles={setDisponibles}
        />
      </section>

      <section>
        <h2>Catalogue</h2>
        {enCours && <p>Mise à jour de la liste…</p>}
        {erreurCourante ? (
          <p role="alert">{erreurCourante}</p>
        ) : (
          <>
            <p>{livres.length} livre(s) trouvé(s).</p>
            <ListeLivres
              livres={livres}
              onSelectionner={setLivreSelectionne}
            />
          </>
        )}
      </section>

      {livreSelectionne !== null && (
        <section className="fiche">
          <h2>Fiche du livre</h2>
          <FicheLivre
            livreId={livreSelectionne}
            onFermer={() => setLivreSelectionne(null)}
            onSupprimer={handleSupprimer}
            onModifier={handleModifier}
          />
        </section>
      )}

      <section>
        <h2>Ajouter un livre</h2>
        <FormulaireLivre onSubmit={handleAjouter} />
      </section>
    </>
  );
}
