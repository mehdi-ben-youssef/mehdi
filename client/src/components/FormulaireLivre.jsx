import { useState } from "react";
import { valider } from "../utils/validation.js";
import { AUTEURS, CATEGORIES } from "../data/livres.js";

const VIDE = {
  title: "",
  isbn: "",
  author_id: String(AUTEURS[0].id),
  category_id: String(CATEGORIES[0].id),
  publication_year: "",
  available: true,
};

function valeursDuLivre(livre) {
  if (!livre) return VIDE;
  return {
    title: livre.title,
    isbn: livre.isbn ?? "",
    author_id: String(livre.author_id ?? AUTEURS[0].id),
    category_id: String(livre.category_id ?? CATEGORIES[0].id),
    publication_year: String(livre.publication_year ?? ""),
    available: Boolean(livre.available),
  };
}

export default function FormulaireLivre({
  onSubmit,
  livreInitial = null,
  onAnnuler,
}) {
  const [form, setForm] = useState(() => valeursDuLivre(livreInitial));
  const [erreurs, setErreurs] = useState({});
  const [erreurEnregistrement, setErreurEnregistrement] = useState("");
  const [message, setMessage] = useState("");
  const [envoi, setEnvoi] = useState(false);

  function handleChange(e) {
    const { name, type, value, checked } = e.target;
    setForm((f) => ({ ...f, [name]: type === "checkbox" ? checked : value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    const nouvellesErreurs = valider(form);
    setErreurs(nouvellesErreurs);
    setMessage("");
    setErreurEnregistrement("");
    if (Object.keys(nouvellesErreurs).length > 0) return;

    setEnvoi(true);
    try {
      await onSubmit({
        title: form.title.trim(),
        isbn: form.isbn.trim() || null,
        author_id: Number(form.author_id),
        category_id: Number(form.category_id),
        publication_year: Number(form.publication_year),
        available: form.available,
      });
      if (livreInitial) {
        setMessage("Livre modifié.");
      } else {
        setForm(VIDE);
        setMessage("Livre ajouté.");
      }
    } catch (error) {
      setErreurEnregistrement(error.message);
    } finally {
      setEnvoi(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate>
      <div className="form-group">
        <label htmlFor="title">Titre</label>
        <input
          id="title"
          name="title"
          value={form.title}
          onChange={handleChange}
        />
        {erreurs.title && <p className="erreur">{erreurs.title}</p>}
      </div>
      <div className="form-group">
        <label htmlFor="isbn">ISBN</label>
        <input
          id="isbn"
          name="isbn"
          value={form.isbn}
          onChange={handleChange}
        />
      </div>
      <div className="form-group">
        <label htmlFor="author_id">Auteur</label>
        <select
          id="author_id"
          name="author_id"
          value={form.author_id}
          onChange={handleChange}
        >
          {AUTEURS.map((auteur) => (
            <option key={auteur.id} value={auteur.id}>
              {auteur.first_name} {auteur.last_name}
            </option>
          ))}
        </select>
      </div>
      <div className="form-group">
        <label htmlFor="category_id">Catégorie</label>
        <select
          id="category_id"
          name="category_id"
          value={form.category_id}
          onChange={handleChange}
        >
          {CATEGORIES.map((categorie) => (
            <option key={categorie.id} value={categorie.id}>
              {categorie.name}
            </option>
          ))}
        </select>
      </div>
      <div className="form-group">
        <label htmlFor="publication_year">Année de publication</label>
        <input
          id="publication_year"
          name="publication_year"
          type="number"
          step="1"
          value={form.publication_year}
          onChange={handleChange}
        />
        {erreurs.publication_year && (
          <p className="erreur">{erreurs.publication_year}</p>
        )}
      </div>
      <div className="form-group">
        <label>
          <input
            name="available"
            type="checkbox"
            checked={form.available}
            onChange={handleChange}
          />{" "}
          Disponible
        </label>
      </div>
      <button type="submit" disabled={envoi}>
        {envoi
          ? "Envoi…"
          : livreInitial
            ? "Enregistrer les modifications"
            : "Ajouter le livre"}
      </button>
      {onAnnuler && (
        <button type="button" onClick={onAnnuler} disabled={envoi}>
          Annuler
        </button>
      )}
      {erreurEnregistrement && (
        <p role="alert" className="erreur">
          Échec de l'enregistrement : {erreurEnregistrement}
        </p>
      )}
      {message && <p className="succes">{message}</p>}
    </form>
  );
}
