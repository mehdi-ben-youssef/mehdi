import { useEffect, useState } from "react";
import { Navigate, Route, Routes } from "react-router";
import Layout from "./components/Layout.jsx";
import BooksPage from "./pages/BooksPage.jsx";
import MembersPage from "./pages/MembersPage.jsx";
import LoansPage from "./pages/LoansPage.jsx";
import NotFoundPage from "./pages/NotFoundPage.jsx";
import { listerMembres } from "./data/membres.js";
import { listerEmprunts } from "./data/emprunts.js";

export default function App() {
  // --- Members and loans ---
  const [membres, setMembres] = useState(null); // null = not loaded yet
  const [emprunts, setEmprunts] = useState(null);

  // Empty dependency array: these effects only run on the first render.
  useEffect(() => {
    listerMembres().then(setMembres);
  }, []);

  useEffect(() => {
    listerEmprunts().then(setEmprunts);
  }, []);

  return (
    <Routes>
      <Route path="/" element={<Layout />}>
        <Route index element={<Navigate to="/members" replace />} />
        <Route path="books" element={<BooksPage />} />
        <Route path="members" element={<MembersPage membres={membres} />} />
        <Route path="loans" element={<LoansPage emprunts={emprunts} />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}
