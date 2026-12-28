import { useEffect, useState } from "react";
import api from "../../config/api";
import { describeError } from "../../context/showError";
import { Button } from "../ui/Button";
import { Loader } from "../ui/Loader";
import { Modal } from "../ui/Modal";

const dollars = (cents) => `$${(Math.abs(cents) / 100).toFixed(2)}`;

// Shows what switching costs before anything is charged
const ChangePlanModal = ({ choice, isBusy, onConfirm, onClose }) => {
  const { plan, period } = choice;
  const [preview, setPreview] = useState(null); // { amount, proration_date }
  const [error, setError] = useState("");
  const price = plan.price[period] * (period === "yearly" ? 12 : 1);

  useEffect(() => {
    api
      .post("/api/billing/preview", { plan: plan.id, period })
      .then(({ data }) => setPreview(data))
      .catch((e) => setError(describeError(e, "Failed to get the price")));
  }, [plan.id, period]);

  const renderPrice = () => {
    if (error) return <p className="text-sm text-red-600">{error}</p>;
    if (!preview) return <Loader className="py-4" />;
    return (
      <p className="text-sm text-slate-600 leading-relaxed">
        {preview.amount >= 0 ? (
          <>
            You pay <strong>{dollars(preview.amount)}</strong> today.
          </>
        ) : (
          <>
            Nothing to pay today. <strong>{dollars(preview.amount)}</strong> of
            credit is used for your next payments.
          </>
        )}{" "}
        After that it is ${price} a {period === "yearly" ? "year" : "month"}.
      </p>
    );
  };

  return (
    <Modal isOpen onClose={onClose} title={`${plan.name}, paid ${period}`}>
      {renderPrice()}
      <div className="mt-6 flex justify-end gap-3 pt-4 border-t border-slate-200">
        <Button variant="ghost" onClick={onClose} disabled={isBusy}>
          Cancel
        </Button>
        <Button
          disabled={!preview}
          isLoading={isBusy}
          onClick={() =>
            onConfirm({
              plan: plan.id,
              period,
              proration_date: preview.proration_date,
            })
          }
        >
          Confirm
        </Button>
      </div>
    </Modal>
  );
};

export default ChangePlanModal;
