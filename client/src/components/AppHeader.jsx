import { NavLink } from "react-router-dom";

const navigationClassName = ({ isActive }) =>
  isActive ? "nav-link nav-link--active" : "nav-link";

function AppHeader() {
  return (
    <header className="app-header">
      <div className="app-header__inner">
        <NavLink className="brand" to="/" aria-label="Collaborative Editor home">
          <span className="brand__mark" aria-hidden="true">
            {"</>"}
          </span>
          <span>CollabCode</span>
        </NavLink>

        <nav className="app-nav" aria-label="Primary navigation">
          <NavLink className={navigationClassName} to="/" end>
            Home
          </NavLink>
          <NavLink className={navigationClassName} to="/editor">
            Editor
          </NavLink>
        </nav>
      </div>
    </header>
  );
}

export default AppHeader;
