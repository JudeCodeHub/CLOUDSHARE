import { CheckIcon } from "lucide-react";
import { describeLimits } from "../../assets/plans";
import { Button } from "../ui/Button";

const PlanCard = ({ plan, period, isCurrent, action, isBusy }) => (
  <li
    className={`flex flex-col p-6 rounded-2xl border ${isCurrent ? "border-green-500 bg-green-50" : "border-slate-200"}`}
  >
    <div className="flex items-center justify-between gap-3">
      <h3 className="text-base font-semibold text-slate-900">{plan.name}</h3>
      {isCurrent && (
        <span className="px-2.5 py-1 rounded-full bg-brand text-xs font-medium text-white">
          Your plan
        </span>
      )}
    </div>
    <p className="mt-1 text-sm text-slate-500">{plan.text}</p>
    <p className="mt-5 flex items-baseline gap-1.5">
      <span className="text-3xl font-semibold text-slate-900 tabular-nums">
        ${plan.price[period]}
      </span>
      <span className="text-sm text-slate-500">
        a month{period === "yearly" && plan.price.yearly > 0 && ", paid yearly"}
      </span>
    </p>
    <ul className="my-6 space-y-2.5">
      {describeLimits(plan.limits).map((limit) => (
        <li
          key={limit}
          className="flex items-center gap-2.5 text-sm text-slate-700"
        >
          <CheckIcon className="size-4 shrink-0 text-green-600" />
          {limit}
        </li>
      ))}
    </ul>
    <Button
      variant={action.variant ?? "secondary"}
      disabled={!action.onClick}
      isLoading={isBusy}
      onClick={action.onClick}
      className="mt-auto w-full"
    >
      {action.label}
    </Button>
  </li>
);

export default PlanCard;
