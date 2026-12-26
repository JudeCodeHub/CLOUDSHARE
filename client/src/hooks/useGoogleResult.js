import { useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import { toast } from "react-hot-toast";

const ERRORS = {
  cancelled: "Google login was cancelled",
  failed: "Google login didn't work. Please try again.",
  use_password: "This email already has an account. Log in with your password.",
};

// Shows how a Google login ended, which the server puts in the address
export const useGoogleResult = () => {
  const [searchParams] = useSearchParams();
  const result = searchParams.get("google");

  useEffect(() => {
    const options = { id: "google", duration: 8000 };
    if (result === "linked") {
      toast.success(
        "Google is connected. To be safe we removed your old password. You can set a new one in Settings, under Security.",
        options,
      );
    } else if (Object.hasOwn(ERRORS, result ?? "")) {
      toast.error(ERRORS[result], options);
    }
  }, [result]);
};
