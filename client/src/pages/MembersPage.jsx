import ListeMembres from "../components/ListeMembres.jsx";

export default function MembersPage({ membres }) {
  return (
    <section>
      <h2>Membres</h2>
      {membres === null ? (
        <p>Chargement des membres…</p>
      ) : (
        <ListeMembres membres={membres} />
      )}
    </section>
  );
}
