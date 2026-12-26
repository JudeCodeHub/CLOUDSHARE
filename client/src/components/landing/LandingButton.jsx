import { Link } from "react-router-dom";

const VARIANTS = {
  primary: "bg-brand hover:bg-brand-hover text-white",
  secondary:
    "bg-surface/70 border border-slate-300 hover:border-green-500 text-slate-900",
  light: "bg-white hover:bg-green-50 text-green-900 dark:hover:bg-green-700",
};

const SIZES = {
  sm: "h-10 px-5 text-sm",
  lg: "h-13 px-7 text-base",
};

// A link of the landing page. to is a page of the app, href a section or website.
const LandingButton = ({
  to,
  href,
  variant = "primary",
  size = "lg",
  className = "",
  children,
}) => {
  const Tag = to ? Link : "a";
  const target = to ? { to } : { href };

  return (
    <Tag
      {...target}
      className={`landing-flip inline-flex items-center justify-center rounded-full font-semibold whitespace-nowrap transition-colors outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-500 active:scale-[0.98] ${VARIANTS[variant]} ${SIZES[size]} ${className}`}
    >
      <span className="landing-flip-box">
        <span className="landing-flip-face">{children}</span>
        <span
          aria-hidden="true"
          className="landing-flip-face landing-flip-back"
        >
          {children}
        </span>
      </span>
    </Tag>
  );
};

export default LandingButton;
