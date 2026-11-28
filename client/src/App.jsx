import { useEffect, useState } from "react";
import { Navigate, Route, Routes } from "react-router";
import { getEmprunts } from "./data/emprunts.js";
import { getMembres } from "./data/membres.js";
import Layout from "./components/Layout.jsx";
import BooksPage from "./pages/BooksPage.jsx";
import LoansPage from "./pages/LoansPage.jsx";
import MembersPage from "./pages/MembersPage.jsx";
import NotFoundPage from "./pages/NotFoundPage.jsx";

export default function App() {
  const [membres, setMembres] = useState(null);
  const [emprunts, setEmprunts] = useState(null);
  const [erreur, setErreur] = useState(null);

  useEffect(() => {
    let actif = true;
    const echec = () => {
      if (actif) setErreur("Impossible de charger les données.");
    };

    getMembres()
      .then((donnees) => {
        if (actif) setMembres(donnees);
      })
      .catch(echec);

    getEmprunts()
      .then((donnees) => {
        if (actif) setEmprunts(donnees);
      })
      .catch(echec);

    return () => {
      actif = false;
    };
  }, []);

  return (
    <Routes>
      <Route path="/" element={<Layout />}>
        <Route index element={<Navigate to="/members" replace />} />
        <Route path="books" element={<BooksPage />} />
        <Route
          path="members"
          element={<MembersPage membres={membres} erreur={erreur} />}
        />
        <Route
          path="loans"
          element={<LoansPage emprunts={emprunts} erreur={erreur} />}
        />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}
