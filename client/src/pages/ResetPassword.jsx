import { useState } from "react";
import { LockIcon } from "lucide-react";
import { toast } from "react-hot-toast";
import { Link, useLocation, useNavigate } from "react-router-dom";
import api, { getErrorMessage } from "../config/api";
import { useApp } from "../context/AppContext";
import { usePageTitle } from "../hooks/usePageTitle";
import AuthLayout from "../components/auth/AuthLayout";
import { Button } from "../components/ui/Button";
import { Input } from "../components/ui/Input";

// Opened from the link in the email, which has its secret after the #
const ResetPassword = () => {
  usePageTitle("Choose a new password");
  const { hash } = useLocation();
  const navigate = useNavigate();
  const { setUser } = useApp();
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setIsSaving(true);
    try {
      await api.post("/api/auth/reset-password", {
        token: hash.slice(1),
        password,
      });
      toast.success("Password changed. Please sign in.");
      // The server logged out every device, including this one
      setUser(null);
      navigate("/login", { replace: true });
    } catch (err) {
      setError(getErrorMessage(err, "Something went wrong. Try again."));
      setIsSaving(false);
    }
  };

  return (
    <AuthLayout
      title="Choose a new password"
      description="You will be logged out on all devices"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <Input
          label="New password (at least 8 characters)"
          type="password"
          autoComplete="new-password"
          minLength={8}
          icon={LockIcon}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          error={error}
          autoFocus
          required
        />
        <Button type="submit" className="w-full py-3" isLoading={isSaving}>
          <span className="font-medium text-base">Save password</span>
        </Button>
      </form>
      <p className="text-center">
        <Link
          to="/forgot-password"
          className="text-green-600 font-medium hover:underline"
        >
          Send a new link
        </Link>
      </p>
    </AuthLayout>
  );
};

export default ResetPassword;
