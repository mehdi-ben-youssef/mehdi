import { Link } from "react-router";

export default function NotFoundPage() {
  return (
    <section>
      <h2>Page introuvable</h2>
      <p>Cette adresse n'existe pas.</p>
      <Link to="/books">Retour au catalogue</Link>
    </section>
  );
}
