import FicheLivre from "../components/FicheLivre.jsx";
import FiltresLivres from "../components/FiltresLivres.jsx";
import FormulaireLivre from "../components/FormulaireLivre.jsx";
import ListeLivres from "../components/ListeLivres.jsx";

export default function BooksPage({
  categorieId,
  disponibles,
  onCategorieId,
  onDisponibles,
  enCours,
  livres,
  livreSelectionne,
  onSelectionner,
  onFermer,
  onAjouter,
}) {
  return (
    <>
      <section>
        <h2>Filtres</h2>
        <FiltresLivres
          categorieId={categorieId}
          disponibles={disponibles}
          onCategorieId={onCategorieId}
          onDisponibles={onDisponibles}
        />
      </section>

      <section>
        <h2>Catalogue</h2>
        {enCours && <p>Mise à jour de la liste…</p>}
        <p>{livres.length} livre(s) trouvé(s).</p>
        <ListeLivres livres={livres} onSelectionner={onSelectionner} />
      </section>

      {livreSelectionne !== null && (
        <section className="fiche">
          <h2>Fiche du livre</h2>
          <FicheLivre livreId={livreSelectionne} onFermer={onFermer} />
        </section>
      )}

      <section>
        <h2>Ajouter un livre</h2>
        <FormulaireLivre onAjouter={onAjouter} />
      </section>
    </>
  );
}
