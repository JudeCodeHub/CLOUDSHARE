import { SparklesIcon } from "lucide-react";
import { Link } from "react-router-dom";
import { formatBytes } from "../../assets/assets";
import { getCurrentPlan, PLANS } from "../../assets/plans";
import { useApp } from "../../context/AppContext";

// Offers the next plan up; hidden on Pro and when payments are off
const UpgradeCard = ({ onClick }) => {
  const { user, features } = useApp();
  const next = PLANS[PLANS.indexOf(getCurrentPlan(user)) + 1];
  if (!features?.billing || !next) return null;

  return (
    <div className="mb-3 p-4 rounded-2xl border border-green-200 bg-green-50">
      <p className="flex items-center gap-2 text-sm font-semibold text-slate-900">
        <SparklesIcon className="size-4 text-green-600" />
        Get {next.name}
      </p>
      <p className="mt-1.5 text-xs leading-relaxed text-slate-500">
        {formatBytes(next.limits.storage)} of storage and{" "}
        {next.limits.aiRequests} AI requests a day.
      </p>
      <Link
        to="/settings/plan"
        onClick={onClick}
        className="mt-3 block py-2 rounded-lg bg-brand hover:bg-brand-hover text-center text-sm font-medium text-white transition-colors"
      >
        Upgrade
      </Link>
    </div>
  );
};

export default UpgradeCard;
