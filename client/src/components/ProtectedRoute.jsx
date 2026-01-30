import { Navigate, Outlet, useLocation } from "react-router-dom";

import LoadingScreen from "./LoadingScreen.jsx";

function ProtectedRoute({
  isAllowed,
  isLoading = false,
  redirectTo = "/login",
}) {
  const location = useLocation();

  if (isLoading) {
    return <LoadingScreen label="Checking your session" />;
  }

  if (!isAllowed) {
    return <Navigate to={redirectTo} replace state={{ from: location }} />;
  }

  return <Outlet />;
}

export default ProtectedRoute;
