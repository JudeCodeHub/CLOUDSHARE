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
      <div className="@3xl:w-64 @3xl:text-right">
        <p className="flex items-baseline gap-2 @3xl:justify-end">
          <span className="text-2xl font-semibold tracking-tight text-green-600">
            {getCurrentPlan(user).name}
          </span>
          <span className="text-xs font-medium uppercase tracking-[0.2em] text-slate-400">
            Plan
          </span>
        </p>
        <p className="mt-1 mb-2.5 text-sm text-slate-500">
          {formatBytes(used, 1)} of {formatBytes(limit)} used
        </p>
        <ProgressBar progress={(used / limit) * 100} />
      </div>
    </div>
  );
};

export default AccountSummary;
