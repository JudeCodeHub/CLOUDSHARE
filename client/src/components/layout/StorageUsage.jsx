import { formatBytes } from "../../assets/assets";
import { useApp } from "../../context/AppContext";
import { ProgressBar } from "../ui/ProgressBar";

const getBarColor = (percentage) => {
  if (percentage > 90) return "bg-red-500";
  if (percentage > 75) return "bg-amber-600";
  return "bg-green-500";
};

const StorageUsage = () => {
  const { user } = useApp();
  const { storage_used: used, storage_limit: limit } = user;
  const percentage = Math.min(100, Math.round((used / limit) * 100));

  return (
    <div className="p-4 border-t border-slate-200 bg-slate-50">
      <div className="flex items-center justify-between text-xs mb-2">
        <span className="text-slate-600 font-medium">Storage</span>
        <span className="text-slate-900 font-semibold">{percentage}%</span>
      </div>
      <ProgressBar progress={percentage} color={getBarColor(percentage)} />
      <p className="text-[11px] text-slate-500 mt-2">
        {formatBytes(used)} of {formatBytes(limit)} used
      </p>
    </div>
  );
};

export default StorageUsage;
