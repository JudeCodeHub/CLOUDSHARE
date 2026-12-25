import { useState } from "react";
import { LockIcon } from "lucide-react";
import api, { getErrorMessage } from "../../config/api";
import { Button } from "../ui/Button";
import { Input } from "../ui/Input";

const UnlockForm = ({ token, onUnlock }) => {
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setIsLoading(true);
    try {
      await api.post(`/api/shares/access/${token}/unlock`, { password });
      onUnlock();
    } catch (err) {
      setError(getErrorMessage(err, "Something went wrong. Try again."));
      setIsLoading(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="w-full max-w-sm p-6 sm:p-8 bg-surface border border-slate-200 rounded-3xl animate-fade-in"
    >
      <div className="size-12 mx-auto mb-4 rounded-xl bg-green-50 border border-green-100 flex items-center justify-center text-green-600">
        <LockIcon className="size-6" />
      </div>
      <h1 className="text-xl font-medium text-slate-900 text-center">
        This link is protected
      </h1>
      <p className="mt-1 mb-6 text-sm text-slate-500 text-center">
        Enter the password you got from the owner.
      </p>
      <Input
        label="Password"
        type="password"
        autoComplete="off"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        error={error}
        autoFocus
        required
      />
      <Button type="submit" className="w-full mt-4" isLoading={isLoading}>
        Open
      </Button>
    </form>
  );
};

export default UnlockForm;
