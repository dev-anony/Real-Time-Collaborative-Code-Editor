import { Route, Routes } from "react-router-dom";

import AppLayout from "./layouts/AppLayout.jsx";
import AuthLayout from "./layouts/AuthLayout.jsx";
import AuthPlaceholderPage from "./pages/AuthPlaceholderPage.jsx";
import EditorPlaceholderPage from "./pages/EditorPlaceholderPage.jsx";
import HomePage from "./pages/HomePage.jsx";
import NotFoundPage from "./pages/NotFoundPage.jsx";

function App() {
  return (
    <Routes>
      <Route element={<AppLayout />}>
        <Route index element={<HomePage />} />
        <Route path="editor" element={<EditorPlaceholderPage />} />
      </Route>
      <Route element={<AuthLayout />}>
        <Route path="login" element={<AuthPlaceholderPage />} />
        <Route path="register" element={<AuthPlaceholderPage />} />
      </Route>
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}

export default App;
