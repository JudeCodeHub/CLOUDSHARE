import { useCallback, useEffect, useState } from "react";
import { format } from "date-fns";
import { formatBytes } from "../../assets/assets";
import { getCurrentPlan, PLANS } from "../../assets/plans";
import api from "../../config/api";
import { useApp } from "../../context/AppContext";
import { Loader } from "../ui/Loader";
import { ProgressBar } from "../ui/ProgressBar";
import { SegmentedControl } from "../ui/SegmentedControl";
import BillingDetails from "./BillingDetails";
import CancelPlanModal from "./CancelPlanModal";
import CardModal from "./CardModal";
import ChangePlanModal from "./ChangePlanModal";
import LoadError from "./LoadError";
import PlanCard from "./PlanCard";
import SettingsRow from "./SettingsRow";
import { useBilling } from "./useBilling";

const PERIODS = [
  { value: "monthly", label: "Monthly" },
  { value: "yearly", label: "Yearly" },
];

const Usage = ({ label, used, limit, format = String }) => (
  <div>
    <div className="mb-2 flex items-center justify-between gap-4 text-sm">
      <span className="font-medium text-slate-900">{label}</span>
      <span className="text-slate-500">
        {format(used)} of {limit === Infinity ? "unlimited" : format(limit)}
      </span>
    </div>
    <ProgressBar progress={(used / limit) * 100} />
  </div>
);

const PlanSettings = () => {
  const { user, features, refreshUser } = useApp();
  const plan = getCurrentPlan(user);
  const billingActions = useBilling({ user, features, refreshUser });
  const { busy, billing, checkout } = billingActions;
  const [choice, setChoice] = useState(null); // the plan about to be switched to
  const [isCancelling, setIsCancelling] = useState(false);
  const [period, setPeriod] = useState(user.plan_period ?? "monthly");
  const [usage, setUsage] = useState(null); // { ai_requests_today, open_file_requests }
  const [hasError, setHasError] = useState(false);

  const loadUsage = useCallback(
    () =>
      api
        .get("/api/auth/usage")
        .then(({ data }) => {
          setUsage(data);
          setHasError(false);
        })
        .catch(() => setHasError(true)),
    [],
  );

  useEffect(() => {
    loadUsage();
  }, [loadUsage]);

  const endDate =
    user.plan_renews_at && format(new Date(user.plan_renews_at), "d MMMM yyyy");

  // What the button under a plan does
  const getAction = (item) => {
    const isCurrent = item.id === plan.id;
    const isFree = item.id === "free";
    if (isCurrent && (isFree || period === user.plan_period)) {
      return { label: "Current plan" };
    }
    if (!features?.billing) return { label: "Not available" };
    // Cancelling is done in Billing, below
    if (isFree) {
      return {
        label: user.plan_cancels ? `Starts ${endDate}` : "Free plan",
      };
    }
    if (plan.id === "free") {
      return {
        label: `Upgrade to ${item.name}`,
        variant: "primary",
        onClick: () => checkout(item.id, period),
      };
    }
    return {
      label: isCurrent ? `Pay ${period}` : `Switch to ${item.name}`,
      onClick: () => setChoice({ plan: item, period }),
    };
  };

  const renderBilling = () => {
    if (!features?.billing || !user.has_billing) {
      return (
        <p className="text-sm text-slate-500">
          Nothing to pay on the {plan.name} plan.
        </p>
      );
    }
    if (billingActions.hasError) {
      return <LoadError what="your billing" onRetry={billingActions.reload} />;
    }
    if (!billing) return <Loader className="py-6" />;
    return (
      <BillingDetails
        billing={billing}
        busy={busy}
        onCancel={() => setIsCancelling(true)}
        onCard={features.stripe_publishable_key && billingActions.changeCard}
      />
    );
  };

  const confirmCancel = async () => {
    if (await billingActions.cancel()) setIsCancelling(false);
  };

  const confirmChange = async (body) => {
    const message = `You're now on ${choice.plan.name}, paid ${choice.period}`;
    if (await billingActions.changePlan(body, message)) setChoice(null);
  };

  const renderUsage = () => {
    if (hasError) return <LoadError what="your usage" onRetry={loadUsage} />;
    if (!usage) return <Loader className="py-6" />;
    return (
      <div className="max-w-xl ml-auto space-y-5">
        <Usage
          label="Storage"
          used={user.storage_used}
          limit={user.storage_limit}
          format={formatBytes}
        />
        {features?.assistant && (
          <Usage
            label="AI requests today"
            used={usage.ai_requests_today}
            limit={plan.limits.aiRequests}
          />
        )}
        <Usage
          label="Open file requests"
          used={usage.open_file_requests}
          limit={plan.limits.requests}
        />
      </div>
    );
  };

  return (
    <>
      <SettingsRow
        title={`${plan.name} plan`}
        description="What you have used of your plan so far."
      >
        {renderUsage()}
      </SettingsRow>
      <section className="p-5 @3xl:px-8 @3xl:py-7">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-medium text-slate-900">All plans</h2>
            <p className="mt-1 text-sm text-slate-500">
              Yearly costs less per month.
            </p>
          </div>
          <div className="w-52">
            <SegmentedControl
              label="Pay"
              isLabelHidden
              options={PERIODS}
              value={period}
              onChange={setPeriod}
            />
          </div>
        </div>
        <ul className="mt-6 grid @3xl:grid-cols-3 gap-4">
          {PLANS.map((item) => (
            <PlanCard
              key={item.id}
              plan={item}
              period={period}
              isCurrent={item.id === plan.id}
              action={getAction(item)}
              isBusy={busy === item.id}
            />
          ))}
        </ul>
      </section>
      <SettingsRow title="Billing" description="Your plan, card and invoices.">
        {renderBilling()}
      </SettingsRow>
      {billingActions.cardSecret && (
        <CardModal
          publishableKey={features.stripe_publishable_key}
          clientSecret={billingActions.cardSecret}
          onSaved={billingActions.saveCard}
          onClose={billingActions.closeCard}
        />
      )}
      {choice && (
        <ChangePlanModal
          choice={choice}
          isBusy={busy === "change"}
          onConfirm={confirmChange}
          onClose={() => setChoice(null)}
        />
      )}
      {isCancelling && (
        <CancelPlanModal
          plan={plan}
          endDate={endDate}
          isBusy={busy === "cancel"}
          onConfirm={confirmCancel}
          onClose={() => setIsCancelling(false)}
        />
      )}
    </>
  );
};

export default PlanSettings;
