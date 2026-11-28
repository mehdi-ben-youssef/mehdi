import ListeEmprunts from "../components/ListeEmprunts.jsx";

export default function LoansPage({ emprunts, erreur }) {
  let contenu;
  if (erreur) {
    contenu = <p role="alert">{erreur}</p>;
  } else if (emprunts === null) {
    contenu = <p>Chargement des emprunts…</p>;
  } else {
    contenu = <ListeEmprunts emprunts={emprunts} />;
  }

  return (
    <section>
      <h2>Emprunts</h2>
      {contenu}
    </section>
  );
}
