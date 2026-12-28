import { format } from "date-fns";
import { CreditCardIcon, DownloadIcon } from "lucide-react";
import { PLANS } from "../../assets/plans";
import { Button } from "../ui/Button";

const day = (date) => format(new Date(date), "d MMM yyyy");
const dollars = (cents) => `$${(cents / 100).toFixed(2)}`;
const capitalize = (word) => word.charAt(0).toUpperCase() + word.slice(1);

const describeCard = (card) => {
  if (!card) {
    return { title: "No card saved", text: "Add one for the next payment." };
  }
  if (card.brand === "link") {
    return { title: "Paid with Link", text: card.email };
  }
  const month = String(card.exp_month).padStart(2, "0");
  return {
    title: `${capitalize(card.brand)} •••• ${card.last4}`,
    text: `Expires ${month}/${card.exp_year}`,
  };
};

const Line = ({ title, text, children }) => (
  <div className="flex flex-wrap items-center justify-between gap-3 py-4 first:pt-0">
    <div className="min-w-0">
      <p className="text-sm font-medium text-slate-900">{title}</p>
      <p className="text-sm text-slate-500">{text}</p>
    </div>
    {children}
  </div>
);

const Invoices = ({ invoices }) => (
  <div className="pt-4">
    <p className="text-sm font-medium text-slate-900">Invoices</p>
    <ul className="mt-2 divide-y divide-slate-200">
      {invoices.map((invoice) => (
        <li
          key={invoice.id}
          className="flex items-center gap-4 py-2.5 text-sm text-slate-600"
        >
          <span className="flex-1">{day(invoice.date)}</span>
          <span className="tabular-nums">{dollars(invoice.amount)}</span>
          <span className="w-14">{capitalize(invoice.status)}</span>
          {invoice.url && (
            <a
              href={invoice.url}
              target="_blank"
              rel="noreferrer"
              className="font-medium text-green-600 hover:underline"
            >
              View
            </a>
          )}
          {invoice.pdf && (
            <a
              href={invoice.pdf}
              aria-label={`Download the invoice of ${day(invoice.date)}`}
              className="text-slate-400 hover:text-slate-700"
            >
              <DownloadIcon className="size-4" />
            </a>
          )}
        </li>
      ))}
    </ul>
  </div>
);

// The plan, the card and the past payments
const BillingDetails = ({ billing, busy, onCancel, onCard }) => {
  const { subscription, card, invoices } = billing;
  const plan = PLANS.find((item) => item.id === subscription?.plan);

  return (
    <div className="max-w-xl ml-auto divide-y divide-slate-200">
      {subscription ? (
        <Line
          title={`${plan.name} plan, ${dollars(subscription.amount)} ${subscription.period}`}
          text={
            subscription.cancels
              ? `Ends on ${day(subscription.renews_at)}. Your files stay.`
              : `Next payment on ${day(subscription.renews_at)}`
          }
        >
          {!subscription.cancels && (
            <Button variant="secondary" onClick={onCancel}>
              Cancel plan
            </Button>
          )}
        </Line>
      ) : (
        <Line title="Free plan" text="Nothing to pay." />
      )}
      {subscription && (
        <Line {...describeCard(card)}>
          {onCard && (
            <Button
              variant="secondary"
              icon={CreditCardIcon}
              isLoading={busy === "card"}
              onClick={onCard}
            >
              Change card
            </Button>
          )}
        </Line>
      )}
      {invoices.length > 0 && <Invoices invoices={invoices} />}
    </div>
  );
};

export default BillingDetails;
