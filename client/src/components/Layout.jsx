import { NavLink, Outlet } from "react-router";

export default function Layout() {
  return (
    <main>
      <header>
        <h1>Bibliothèque</h1>
        <nav>
          <NavLink to="/books">Livres</NavLink>
          <NavLink to="/members">Membres</NavLink>
          <NavLink to="/loans">Emprunts</NavLink>
        </nav>
      </header>

      <Outlet />  {/* the current page appears here */}
    </main>
  );
}