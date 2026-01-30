import { Link, Outlet } from "react-router-dom";

function AuthLayout() {
  return (
    <main className="auth-layout">
      <Link className="brand auth-layout__brand" to="/">
        <span className="brand__mark" aria-hidden="true">
          {"</>"}
        </span>
        <span>CollabCode</span>
      </Link>
      <Outlet />
    </main>
  );
}

export default AuthLayout;
