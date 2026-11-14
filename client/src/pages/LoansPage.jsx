import ListeEmprunts from "../components/ListeEmprunts.jsx";

export default function LoansPage({ emprunts }) {
  return (
    <section>
      <h2>Emprunts</h2>
      {emprunts === null ? (
        <p>Chargement des emprunts…</p>
      ) : (
        <ListeEmprunts emprunts={emprunts} />
      )}
    </section>
  );
}
