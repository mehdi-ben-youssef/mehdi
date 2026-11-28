import { useEffect, useState } from "react";
import { nomAuteur, nomCategorie, getLivre } from "../data/livres.js";
import FormulaireLivre from "./FormulaireLivre.jsx";

export default function FicheLivre({
  livreId,
  onFermer,
  onSupprimer,
  onModifier,
}) {
  const [resultat, setResultat] = useState(null);
  const [edition, setEdition] = useState(false);
  const [echecSuppression, setEchecSuppression] = useState(null);

  useEffect(() => {
    let actif = true;
    getLivre(livreId)
      .then((livre) => {
        if (actif) setResultat({ id: livreId, livre });
      })
      .catch((error) => {
        if (actif) setResultat({ id: livreId, erreur: error.message });
      });

    return () => {
      actif = false;
    };
  }, [livreId]);

  const chargement = resultat?.id !== livreId;

  if (chargement) return <p>Chargement du livre…</p>;
  if (resultat.erreur) {
    return <p role="alert" className="erreur">{resultat.erreur}</p>;
  }

  const { livre } = resultat;

  async function handleSupprimer() {
    try {
      await onSupprimer(livreId);
    } catch {
      setEchecSuppression(livreId);
    }
  }

  async function handleModifier(changements) {
    const livreModifie = await onModifier(livreId, {
      ...livre,
      ...changements,
    });
    setResultat({ id: livreId, livre: livreModifie });
    setEdition(false);
  }

  if (edition) {
    return (
      <div>
        <h3>Modifier le livre</h3>
        <FormulaireLivre
          key={livre.id}
          livreInitial={livre}
          onSubmit={handleModifier}
          onAnnuler={() => setEdition(false)}
        />
      </div>
    );
  }

  return (
    <div>
      <h3>{livre.title}</h3>
      <p>Auteur : {nomAuteur(livre.author_id)}</p>
      <p>Catégorie : {nomCategorie(livre.category_id)}</p>
      <p>Année de publication : {livre.publication_year}</p>
      <p>ISBN : {livre.isbn ?? "—"}</p>
      <p>
        État :{" "}
        {livre.available ? (
          <span className="succes">disponible</span>
        ) : (
          <span className="erreur">emprunté</span>
        )}
      </p>
      <button onClick={() => setEdition(true)}>Modifier</button>
      <button onClick={handleSupprimer}>Supprimer</button>
      <button onClick={onFermer}>Fermer</button>
      {echecSuppression === livreId && (
        <p role="alert" className="erreur">
          Suppression impossible.
        </p>
      )}
    </div>
  );
}
