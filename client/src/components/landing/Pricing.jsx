import { useState } from "react";
import { CheckIcon } from "lucide-react";
import LandingButton from "./LandingButton";
import SectionHeading from "./SectionHeading";
import { useReveal } from "./useReveal";

// Payments are not built yet, so only the free plan can be chosen
const PLANS = [
  {
    name: "Free",
    text: "For your own files",
    monthly: 0,
    yearly: 0,
    features: [
      "1 GB of storage",
      "Files up to 100 MB",
      "10 AI requests a day",
      "2 open file requests",
    ],
    isAvailable: true,
  },
  {
    name: "Standard",
    text: "For people who share a lot",
    monthly: 5,
    yearly: 4,
    features: [
      "50 GB of storage",
      "Files up to 500 MB",
      "50 AI requests a day",
      "20 open file requests",
    ],
  },
  {
    name: "Pro",
    text: "For big files and daily work",
    monthly: 12,
    yearly: 10,
    features: [
      "200 GB of storage",
      "Files up to 2 GB",
      "200 AI requests a day",
      "Unlimited file requests",
    ],
  },
];

const PlanCard = ({ plan, isYearly }) => {
  const { name, text, monthly, yearly, features, isAvailable } = plan;
  const price = isYearly ? yearly : monthly;

  return (
    <li
      data-reveal
      className={`flex flex-col p-7 lg:p-8 rounded-3xl border ${isAvailable ? "bg-green-50 border-green-500" : "bg-slate-50 border-slate-200"}`}
    >
      <div className="flex items-center justify-between gap-3">
        <h3 className="text-xl font-semibold text-slate-900">{name}</h3>
        {!isAvailable && (
          <span className="px-2.5 py-1 rounded-full bg-slate-200 text-xs font-semibold text-slate-600">
            Coming soon
          </span>
        )}
      </div>
      <p className="mt-1 text-[15px] text-slate-500">{text}</p>
      <p className="mt-6 flex items-baseline gap-1.5">
        <span
          key={price}
          className="landing-pop text-5xl font-semibold tracking-tight text-slate-900 tabular-nums"
        >
          ${price}
        </span>
        <span className="text-sm text-slate-500">a month</span>
      </p>
      <ul className="my-8 space-y-3">
        {features.map((feature) => (
          <li
            key={feature}
            className="flex items-center gap-2.5 text-[15px] text-slate-700"
          >
            <CheckIcon className="size-4.5 shrink-0 text-green-600" />
            {feature}
          </li>
        ))}
      </ul>
      {isAvailable ? (
        <LandingButton to="/register" className="mt-auto w-full">
          Get started
        </LandingButton>
      ) : (
        <button
          type="button"
          disabled
          className="mt-auto h-13 rounded-full border border-slate-300 font-semibold text-slate-400 cursor-not-allowed"
        >
          Not available yet
        </button>
      )}
    </li>
  );
};

const Pricing = () => {
  const revealRef = useReveal();
  const [isYearly, setIsYearly] = useState(false);

  return (
    <section
      id="pricing"
      ref={revealRef}
      className="scroll-mt-18 py-24 lg:py-32 bg-surface border-y border-slate-200"
    >
      <div className="mx-auto max-w-7xl px-5 md:px-8">
        <div className="flex flex-wrap items-end justify-between gap-8">
          <SectionHeading
            label="Pricing"
            title="Start free. Grow when you need to."
          />
          <div
            data-reveal
            role="group"
            aria-label="Pay"
            className="p-1 flex rounded-full border border-slate-200 bg-slate-100"
          >
            {["Monthly", "Yearly"].map((label) => {
              const isChosen = (label === "Yearly") === isYearly;
              return (
                <button
                  key={label}
                  type="button"
                  aria-pressed={isChosen}
                  onClick={() => setIsYearly(label === "Yearly")}
                  className={`px-5 py-2 rounded-full text-sm font-semibold cursor-pointer transition-colors ${isChosen ? "bg-brand text-white" : "text-slate-600 hover:text-slate-900"}`}
                >
                  {label}
                </button>
              );
            })}
          </div>
        </div>
        <ul className="mt-12 lg:mt-16 grid lg:grid-cols-3 gap-5">
          {PLANS.map((plan) => (
            <PlanCard key={plan.name} plan={plan} isYearly={isYearly} />
          ))}
        </ul>
      </div>
    </section>
  );
};

export default Pricing;
