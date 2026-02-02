import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";

import { useAuth } from "../auth/AuthContext.jsx";
import FormCard from "../components/forms/FormCard.jsx";
import FormField from "../components/forms/FormField.jsx";

const initialForm = {
  name: "",
  email: "",
  password: "",
};

const getRedirectTarget = (location) => {
  const previousLocation = location.state?.from;

  if (!previousLocation?.pathname) {
    return "/editor";
  }

  return `${previousLocation.pathname}${previousLocation.search || ""}${
    previousLocation.hash || ""
  }`;
};

function AuthPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const { login, register } = useAuth();
  const isLogin = location.pathname === "/login";
  const [form, setForm] = useState(initialForm);
  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    setForm(initialForm);
    setFieldErrors({});
    setFormError("");
  }, [isLogin]);

  const updateField = (event) => {
    const { name, value } = event.target;

    setForm((current) => ({ ...current, [name]: value }));
    setFieldErrors((current) => ({ ...current, [name]: undefined }));
    setFormError("");
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setIsSubmitting(true);
    setFieldErrors({});
    setFormError("");

    try {
      if (isLogin) {
        await login({
          email: form.email,
          password: form.password,
        });
      } else {
        await register(form);
      }

      navigate(getRedirectTarget(location), { replace: true });
    } catch (error) {
      setFieldErrors(error.details || {});
      setFormError(error.message || "Authentication failed. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <FormCard
      eyebrow={isLogin ? "Welcome back" : "Create account"}
      title={isLogin ? "Sign in to your workspace" : "Start your workspace"}
      description={
        isLogin
          ? "Use your account to continue to the editor."
          : "Create an account to save and manage your code."
      }
      footer={
        <Link className="text-link" to={isLogin ? "/register" : "/login"}>
          {isLogin ? "Need an account? Register" : "Already registered? Sign in"}
        </Link>
      }
    >
      <form className="form-stack" onSubmit={handleSubmit} noValidate>
        {!isLogin ? (
          <FormField
            id="name"
            label="Name"
            name="name"
            value={form.name}
            onChange={updateField}
            autoComplete="name"
            error={fieldErrors.name}
            disabled={isSubmitting}
            required
          />
        ) : null}
        <FormField
          id="email"
          label="Email"
          name="email"
          type="email"
          value={form.email}
          onChange={updateField}
          autoComplete="email"
          error={fieldErrors.email}
          disabled={isSubmitting}
          required
        />
        <FormField
          id="password"
          label="Password"
          name="password"
          type="password"
          value={form.password}
          onChange={updateField}
          autoComplete={isLogin ? "current-password" : "new-password"}
          hint={
            isLogin
              ? undefined
              : "Use at least 8 characters with one letter and one number."
          }
          error={fieldErrors.password}
          disabled={isSubmitting}
          required
        />
        {formError ? (
          <div className="form-alert" role="alert">
            {formError}
          </div>
        ) : null}
        <button
          className="button button--full"
          type="submit"
          disabled={isSubmitting}
        >
          {isSubmitting
            ? "Please wait..."
            : isLogin
              ? "Sign in"
              : "Create account"}
        </button>
      </form>
    </FormCard>
  );
}

export default AuthPage;
