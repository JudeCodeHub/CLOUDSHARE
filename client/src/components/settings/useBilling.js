import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { toast } from "react-hot-toast";
import api from "../../config/api";
import { showError } from "../../context/showError";

// Sends people to Stripe, and picks up what changed when they come back
export const useBilling = ({ user, features, refreshUser }) => {
  const [busy, setBusy] = useState(null); // the button that is opening Stripe
  const [params, setParams] = useSearchParams();
  const hasBilling = !!features?.billing && user.has_billing;
  const justPaid = params.get("checkout") === "done";

  useEffect(() => {
    if (!hasBilling) return;
    api
      .post("/api/billing/sync")
      .then(async ({ data }) => {
        await refreshUser();
        if (!justPaid) return;
        setParams({}, { replace: true });
        if (data.user.plan !== "free") {
          toast.success("Thank you! Your plan is updated", { id: "paid" });
        }
      })
      .catch((error) => showError(error, "Failed to check your plan"));
  }, [hasBilling, justPaid, refreshUser, setParams]);

  // Pressing Back on Stripe's page can restore this one with a busy button
  useEffect(() => {
    const reset = () => setBusy(null);
    window.addEventListener("pageshow", reset);
    return () => window.removeEventListener("pageshow", reset);
  }, []);

  const open = async (button, path, body) => {
    setBusy(button);
    try {
      const { data } = await api.post(`/api/billing/${path}`, body);
      window.location.assign(data.url);
    } catch (error) {
      setBusy(null);
      showError(error, "Failed to open the payment page");
    }
  };

  return {
    busy,
    checkout: (plan, period) => open(plan, "checkout", { plan, period }),
    openPortal: (button, body = {}) => open(button, "portal", body),
  };
};
