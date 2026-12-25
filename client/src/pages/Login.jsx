import { useState } from "react";
import { Link, Navigate, useLocation } from "react-router-dom";
import { Input } from "../components/ui/Input";
import { UserIcon, MailIcon, LockIcon } from "lucide-react";
import { Button } from "../components/ui/Button";
import { useApp } from "../context/AppContext";
import { GoogleButton } from "../components/auth/GoogleButton";
import AuthLayout from "../components/auth/AuthLayout";
import { useGoogleResult } from "../hooks/useGoogleResult";
import { usePageTitle } from "../hooks/usePageTitle";

const Login = ({ mode = "login" }) => {
  const isRegister = mode === "register";
  const location = useLocation();
  const { login, register, isAuthenticated, features } = useApp();
  usePageTitle(isRegister ? "Create account" : "Sign in");
  useGoogleResult();

  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
  });

  const [isLoading, setIsLoading] = useState(false);

  const updateField = (key, value) =>
    setForm((prev) => ({ ...prev, [key]: value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    if (isRegister) await register(form.name, form.email, form.password);
    else await login(form.email, form.password);
    setIsLoading(false);
  };

  // Covers both a finished login and opening this page while logged in
  if (isAuthenticated) {
    return <Navigate to={location.state?.from ?? "/"} replace />;
  }

  return (
    <AuthLayout
      title={isRegister ? "Create an account" : "Welcome back"}
      description={
        isRegister
          ? "Sign up to get started"
          : "Enter your credentials to access your Drive"
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {isRegister && (
          <Input
            label="Name"
            autoComplete="name"
            icon={UserIcon}
            placeholder="Your name"
            value={form.name}
            onChange={(e) => updateField("name", e.target.value)}
            required
          />
        )}

        <Input
          label="Email Address"
          type="email"
          autoComplete="email"
          icon={MailIcon}
          placeholder="you@example.com"
          value={form.email}
          onChange={(e) => updateField("email", e.target.value)}
          required
        />

        <Input
          label="Password"
          type="password"
          autoComplete={isRegister ? "new-password" : "current-password"}
          minLength={isRegister ? 8 : undefined}
          icon={LockIcon}
          placeholder="•••••••••"
          value={form.password}
          onChange={(e) => updateField("password", e.target.value)}
          required
        />

        {!isRegister && features?.password_reset && (
          <p className="text-right text-sm">
            <Link
              to="/forgot-password"
              className="text-green-600 font-medium hover:underline"
            >
              Forgot password?
            </Link>
          </p>
        )}

        <Button
          type="submit"
          variant="primary"
          className="w-full py-3"
          isLoading={isLoading}
        >
          <span className="font-medium text-base">
            {isRegister ? "Create Account" : "Sign In"}
          </span>
        </Button>
      </form>
      {features?.google_login && (
        <>
          <div className="flex items-center gap-3 text-sm text-zinc-500">
            <span className="flex-1 h-px bg-zinc-200" />
            or
            <span className="flex-1 h-px bg-zinc-200" />
          </div>
          <GoogleButton from={location.state?.from} />
        </>
      )}
      <div className="text-md text-zinc-500 text-center pt-1">
        {isRegister ? "Already have an account?" : "Don't have an account?"}{" "}
        <Link
          to={isRegister ? "/login" : "/register"}
          state={location.state}
          className="text-green-600 font-medium hover:underline"
        >
          {isRegister ? "Sign In" : "Create Account"}
        </Link>
      </div>
    </AuthLayout>
  );
};

export default Login;
