import { request } from "./api.js";

export const CATEGORIES = [
  { id: 1, name: "Science Fiction" },
  { id: 2, name: "Fantasy" },
  { id: 3, name: "Classic Literature" },
  { id: 4, name: "Mystery" },
  { id: 5, name: "Non-Fiction" },
];

export const AUTEURS = [
  { id: 1, first_name: "Isaac", last_name: "Asimov" },
  { id: 2, first_name: "Ursula", last_name: "Le Guin" },
  { id: 3, first_name: "Agatha", last_name: "Christie" },
  { id: 4, first_name: "George", last_name: "Orwell" },
  { id: 5, first_name: "Jane", last_name: "Austen" },
  { id: 6, first_name: "Yuval Noah", last_name: "Harari" },
];

export function nomCategorie(id) {
  return CATEGORIES.find((c) => c.id === Number(id))?.name ?? "—";
}

export function nomAuteur(id) {
  const auteur = AUTEURS.find((a) => a.id === Number(id));
  return auteur ? `${auteur.first_name} ${auteur.last_name}` : "—";
}

export function filtrerLivres(
  liste,
  { categorieId = "", disponibles = false } = {},
) {
  return liste.filter(
    (livre) =>
      (categorieId === "" || livre.category_id === Number(categorieId)) &&
      (!disponibles || Boolean(livre.available)),
  );
}

export async function getLivres({
  categorieId = "",
  disponibles = false,
} = {}) {
  const livres = await request("/books");
  return filtrerLivres(livres, { categorieId, disponibles });
}

export function getLivre(id) {
  return request(`/books/${id}`).catch((error) => {
    if (error.status === 404) throw new Error(`Livre ${id} introuvable.`);
    throw error;
  });
}

const JSON_HEADERS = { "Content-Type": "application/json" };

export function createLivre(livre) {
  return request("/books", {
    method: "POST",
    headers: JSON_HEADERS,
    body: JSON.stringify(livre),
  });
}

export function updateLivre(id, livre) {
  return request(`/books/${id}`, {
    method: "PUT",
    headers: JSON_HEADERS,
    body: JSON.stringify(livre),
  });
}

export function deleteLivre(id) {
  return request(`/books/${id}`, { method: "DELETE" });
}
