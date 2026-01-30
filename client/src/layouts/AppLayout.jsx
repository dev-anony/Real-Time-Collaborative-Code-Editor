import { Outlet } from "react-router-dom";

import AppHeader from "../components/AppHeader.jsx";

function AppLayout() {
  return (
    <div className="app-shell">
      <AppHeader />
      <div className="app-shell__content">
        <Outlet />
      </div>
    </div>
  );
}

export default AppLayout;
