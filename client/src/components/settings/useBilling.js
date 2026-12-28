import { useCallback, useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { toast } from "react-hot-toast";
import api from "../../config/api";
import { showError } from "../../context/showError";

// The billing details, and everything that changes them
export const useBilling = ({ user, features, refreshUser }) => {
  const [busy, setBusy] = useState(null); // the button that is working
  const [billing, setBilling] = useState(null); // { subscription, card, invoices }
  const [hasError, setHasError] = useState(false);
  const [params, setParams] = useSearchParams();
  const hasBilling = !!features?.billing && user.has_billing;
  // Set when the person comes back from Stripe's payment page
  const justPaid = params.get("checkout") === "done";
  const [cardSecret, setCardSecret] = useState(null); // opens the card window

  const load = useCallback(
    () =>
      api
        .get("/api/billing")
        .then(({ data }) => {
          setBilling(data);
          setHasError(false);
        })
        .catch(() => setHasError(true)),
    [],
  );

  useEffect(() => {
    if (!hasBilling) return;
    const sync = async () => {
      const { data } = await api.post("/api/billing/sync");
      await refreshUser();
      if (justPaid && data.user.plan !== "free") {
        toast.success("Thank you! Your plan is updated", { id: "paid" });
      }
      if (justPaid) setParams({}, { replace: true });
    };
    sync()
      .catch((error) => showError(error, "Failed to check your plan"))
      .finally(load);
  }, [hasBilling, justPaid, refreshUser, setParams, load]);

  // Pressing Back on Stripe's page can restore this one with a busy button
  useEffect(() => {
    const reset = () => setBusy(null);
    window.addEventListener("pageshow", reset);
    return () => window.removeEventListener("pageshow", reset);
  }, []);

  const goToStripe = async (button, path, body) => {
    setBusy(button);
    try {
      const { data } = await api.post(`/api/billing/${path}`, body);
      window.location.assign(data.url);
    } catch (error) {
      setBusy(null);
      showError(error, "Failed to open the payment page");
    }
  };

  const changeCard = async () => {
    setBusy("card");
    try {
      const { data } = await api.post("/api/billing/card");
      setCardSecret(data.client_secret);
    } catch (error) {
      showError(error, "Failed to open the card form");
    } finally {
      setBusy(null);
    }
  };

  // Changes made without leaving the app. Returns whether it worked.
  const change = async (button, path, body, message) => {
    setBusy(button);
    try {
      await api.post(`/api/billing/${path}`, body);
      await Promise.all([refreshUser(), load()]);
      toast.success(message);
      return true;
    } catch (error) {
      showError(error, "Failed to change your plan");
      return false;
    } finally {
      setBusy(null);
    }
  };

  return {
    busy,
    billing,
    hasError,
    reload: load,
    checkout: (plan, period) => goToStripe(plan, "checkout", { plan, period }),
    cardSecret,
    changeCard,
    closeCard: () => setCardSecret(null),
    saveCard: async (setupIntent) => {
      const body = { setup_intent: setupIntent };
      if (await change("card", "card/apply", body, "Your card was changed")) {
        setCardSecret(null);
      }
    },
    changePlan: (body, message) => change("change", "change", body, message),
    cancel: () =>
      change("cancel", "cancel", undefined, "Your plan was cancelled"),
  };
};
