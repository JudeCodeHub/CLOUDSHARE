import { SparklesIcon } from "lucide-react";
import { Link } from "react-router-dom";
import { getCurrentPlan } from "../../assets/plans";
import { useApp } from "../../context/AppContext";

// Only for people on Free, while payments are on
const UpgradeCard = ({ onClick }) => {
  const { user, features } = useApp();
  if (!features?.billing || getCurrentPlan(user).id !== "free") return null;

  return (
    <div className="mb-3 p-4 rounded-2xl border border-green-200 bg-green-50">
      <p className="flex items-center gap-2 text-sm font-semibold text-slate-900">
        <SparklesIcon className="size-4 text-green-600" />
        Upgrade your plan
      </p>
      <p className="mt-1.5 text-xs leading-relaxed text-slate-500">
        More storage, bigger files and more AI requests with Standard or Pro.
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
