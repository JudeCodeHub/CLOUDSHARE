import { useState } from "react";
import {
  Elements,
  PaymentElement,
  useElements,
  useStripe,
} from "@stripe/react-stripe-js";
import { loadStripe } from "@stripe/stripe-js/pure";
import { Button } from "../ui/Button";
import { Loader } from "../ui/Loader";
import { Modal } from "../ui/Modal";

let stripePromise;
// Stripe's script is only loaded once someone changes their card
const getStripe = (key) => (stripePromise ??= loadStripe(key));

// The fields live in Stripe's own frame, so they get the theme this way
const getAppearance = () => {
  const isDark = document.documentElement.classList.contains("dark");
  return {
    theme: isDark ? "night" : "stripe",
    variables: { colorPrimary: "#27c45e", borderRadius: "8px" },
  };
};

const CardForm = ({ onSaved, onClose }) => {
  const stripe = useStripe();
  const elements = useElements();
  const [isReady, setIsReady] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState("");

  const save = async (event) => {
    event.preventDefault();
    setIsSaving(true);
    setError("");
    const result = await stripe.confirmSetup({
      elements,
      confirmParams: { return_url: window.location.href },
      // A bank's extra check opens in a window on top
      redirect: "if_required",
    });
    if (result.error) setError(result.error.message);
    else await onSaved(result.setupIntent.id);
    setIsSaving(false);
  };

  return (
    <form onSubmit={save}>
      {!isReady && <Loader className="py-6" />}
      <PaymentElement
        onReady={() => setIsReady(true)}
        onLoadError={() => setError("Stripe's card form could not load")}
      />
      {error && <p className="mt-3 text-sm text-red-600">{error}</p>}
      <div className="mt-6 flex justify-end gap-3">
        <Button variant="secondary" onClick={onClose} disabled={isSaving}>
          Cancel
        </Button>
        <Button type="submit" disabled={!isReady} isLoading={isSaving}>
          Save card
        </Button>
      </div>
    </form>
  );
};

const CardModal = ({ publishableKey, clientSecret, onSaved, onClose }) => (
  <Modal isOpen onClose={onClose} title="Change your card">
    <Elements
      stripe={getStripe(publishableKey)}
      options={{ clientSecret, appearance: getAppearance() }}
    >
      <CardForm onSaved={onSaved} onClose={onClose} />
    </Elements>
  </Modal>
);

export default CardModal;
