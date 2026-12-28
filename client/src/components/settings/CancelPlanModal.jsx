import { formatBytes } from "../../assets/assets";
import { describeLimits, PLANS } from "../../assets/plans";
import { Button } from "../ui/Button";
import { Modal } from "../ui/Modal";

const FREE = PLANS[0];

// Says what changes, and when, before a plan is cancelled
const CancelPlanModal = ({ plan, endDate, isBusy, onConfirm, onClose }) => (
  <Modal isOpen onClose={onClose} title={`Cancel your ${plan.name} plan?`}>
    <p className="text-sm text-slate-600 leading-relaxed">
      You can keep using {plan.name} until{" "}
      <strong className="font-semibold text-slate-900">{endDate}</strong>. You
      won't be charged again.
    </p>

    <div className="mt-5 p-4 rounded-xl border border-slate-200 bg-slate-50">
      <p className="text-sm font-medium text-slate-900">
        After that, you're on the Free plan
      </p>
      <ul className="mt-2 space-y-1.5 text-sm text-slate-600 list-disc pl-4">
        {describeLimits(FREE.limits).map((limit) => (
          <li key={limit}>{limit}</li>
        ))}
      </ul>
    </div>

    <p className="mt-4 text-sm text-slate-500 leading-relaxed">
      Your files are not deleted. If they take more than{" "}
      {formatBytes(FREE.limits.storage)}, you can't upload until you free up
      space.
    </p>

    <div className="mt-6 flex justify-end gap-3">
      <Button variant="secondary" onClick={onClose} disabled={isBusy}>
        Keep my plan
      </Button>
      <Button variant="danger" onClick={onConfirm} isLoading={isBusy}>
        Cancel plan
      </Button>
    </div>
  </Modal>
);

export default CancelPlanModal;
