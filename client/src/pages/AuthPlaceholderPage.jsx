import { Link, useLocation } from "react-router-dom";

import FormCard from "../components/forms/FormCard.jsx";
import FormField from "../components/forms/FormField.jsx";

function AuthPlaceholderPage() {
  const { pathname } = useLocation();
  const isLogin = pathname === "/login";

  return (
    <FormCard
      eyebrow={isLogin ? "Welcome back" : "Create account"}
      title={isLogin ? "Sign in to your workspace" : "Start your workspace"}
      description="Authentication behavior will be connected in the next commit."
      footer={
        <Link className="text-link" to={isLogin ? "/register" : "/login"}>
          {isLogin ? "Need an account?" : "Already have an account?"}
        </Link>
      }
    >
      <form className="form-stack">
        {!isLogin ? (
          <FormField
            id="name"
            label="Name"
            name="name"
            autoComplete="name"
            disabled
          />
        ) : null}
        <FormField
          id="email"
          label="Email"
          name="email"
          type="email"
          autoComplete="email"
          disabled
        />
        <FormField
          id="password"
          label="Password"
          name="password"
          type="password"
          autoComplete={isLogin ? "current-password" : "new-password"}
          disabled
        />
        <button className="button button--full" type="button" disabled>
          {isLogin ? "Sign in" : "Create account"}
        </button>
      </form>
    </FormCard>
  );
}

export default AuthPlaceholderPage;
