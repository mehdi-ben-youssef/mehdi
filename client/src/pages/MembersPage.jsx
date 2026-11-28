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