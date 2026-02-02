import { NavLink } from "react-router-dom";

import { useAuth } from "../auth/AuthContext.jsx";

const navigationClassName = ({ isActive }) =>
  isActive ? "nav-link nav-link--active" : "nav-link";

function AppHeader() {
  const { isAuthenticated, isLoading, logout, user } = useAuth();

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
          {!isLoading && isAuthenticated ? (
            <>
              <span className="app-nav__user" title={user.email}>
                {user.name}
              </span>
              <button className="nav-button" type="button" onClick={logout}>
                Log out
              </button>
            </>
          ) : null}
          {!isLoading && !isAuthenticated ? (
            <NavLink className={navigationClassName} to="/login">
              Sign in
            </NavLink>
          ) : null}
        </nav>
      </div>
    </header>
  );
}

export default AppHeader;
