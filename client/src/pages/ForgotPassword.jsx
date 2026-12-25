import { useState } from "react";
import { MailCheckIcon, MailIcon } from "lucide-react";
import { Link } from "react-router-dom";
import api, { getErrorMessage } from "../config/api";
import { usePageTitle } from "../hooks/usePageTitle";
import AuthLayout from "../components/auth/AuthLayout";
import { Button } from "../components/ui/Button";
import { Input } from "../components/ui/Input";

const ForgotPassword = () => {
  usePageTitle("Forgot password");
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [isSent, setIsSent] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setIsSending(true);
    try {
      await api.post("/api/auth/forgot-password", { email });
      setIsSent(true);
    } catch (err) {
      setError(getErrorMessage(err, "Something went wrong. Try again."));
    } finally {
      setIsSending(false);
    }
  };

  return (
    <AuthLayout
      title={isSent ? "Check your email" : "Forgot your password?"}
      description={
        isSent
          ? "The link works once, for one hour"
          : "We'll email you a link to choose a new one"
      }
    >
      {isSent ? (
        <div className="flex items-start gap-3 p-4 rounded-xl bg-green-50 border border-green-100">
          <MailCheckIcon className="size-5 shrink-0 text-green-600" />
          <p className="text-sm text-zinc-700 wrap-anywhere">
            If <span className="font-medium">{email.trim()}</span> has an
            account, a link is on its way. Look in your spam folder too.
          </p>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          <Input
            label="Email Address"
            type="email"
            autoComplete="email"
            icon={MailIcon}
            placeholder="you@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            error={error}
            autoFocus
            required
          />
          <Button type="submit" className="w-full py-3" isLoading={isSending}>
            <span className="font-medium text-base">Send link</span>
          </Button>
        </form>
      )}
      <p className="text-center">
        <Link
          to="/login"
          className="text-green-600 font-medium hover:underline"
        >
          Back to sign in
        </Link>
      </p>
    </AuthLayout>
  );
};

export default ForgotPassword;
