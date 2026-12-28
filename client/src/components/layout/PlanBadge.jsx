import { getCurrentPlan } from "../../assets/plans";

const LABELS = { free: "FREE", standard: "STD", pro: "PRO" };

// A small tag after the app name. On paid plans a shine crosses the letters.
const PlanBadge = ({ user }) => {
  const { id, name } = getCurrentPlan(user);

  return (
    <span
      title={`${name} plan`}
      className={`shrink-0 text-[10px] leading-4 font-bold tracking-wider ${id === "free" ? "text-slate-400" : "plan-shine"}`}
    >
      {LABELS[id]}
    </span>
  );
};

export default PlanBadge;
