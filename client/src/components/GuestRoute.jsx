import { Navigate, Outlet } from "react-router-dom";

import { useAuth } from "../auth/AuthContext.jsx";
import LoadingScreen from "./LoadingScreen.jsx";

function GuestRoute() {
  const { isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return <LoadingScreen label="Checking your session" />;
  }

  return isAuthenticated ? <Navigate to="/editor" replace /> : <Outlet />;
}

export default GuestRoute;
