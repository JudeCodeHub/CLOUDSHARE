import { Link } from "react-router-dom";
import { formatBytes } from "../../assets/assets";
import { getCurrentPlan } from "../../assets/plans";
import { useApp } from "../../context/AppContext";
import { Avatar } from "../ui/Avatar";
import { ProgressBar } from "../ui/ProgressBar";

// Who is logged in, with their plan and how much space is left
const AccountSummary = () => {
  const { user } = useApp();
  const { storage_used: used, storage_limit: limit } = user;

  return (
    <div className="flex flex-col @3xl:flex-row @3xl:items-center gap-x-10 gap-y-5 p-5 @3xl:px-8 @3xl:py-7">
      <div className="flex-1 min-w-0 flex items-center gap-4">
        <Avatar user={user} className="size-16 text-2xl" />
        <div className="min-w-0">
          <h1 className="text-xl font-medium text-slate-900 truncate">
            {user.name}
          </h1>
          <p className="text-sm text-slate-500 truncate">{user.email}</p>
        </div>
      </div>
      <div className="flex items-center gap-6">
        <div className="flex-1 @3xl:w-64">
          <div className="mb-2 flex items-center justify-between gap-4 text-sm">
            <span className="font-medium text-slate-900">
              {getCurrentPlan(user).name} plan
            </span>
            <span className="text-slate-500">
              {formatBytes(used, 1)} of {formatBytes(limit)}
            </span>
          </div>
          <ProgressBar progress={(used / limit) * 100} />
        </div>
        <Link
          to="/settings/plan"
          className="px-4 py-2 rounded-lg bg-brand hover:bg-brand-hover text-sm font-medium text-white whitespace-nowrap transition-colors"
        >
          See plans
        </Link>
      </div>
    </div>
  );
};

export default AccountSummary;
