import { Link } from "react-router-dom";

const GITHUB_URL = "https://github.com/JudeCodeHub/CLOUDSHARE";

const COLUMNS = [
  {
    title: "Product",
    links: [
      { label: "Features", href: "#features" },
      { label: "How it works", href: "#how-it-works" },
      { label: "Pricing", href: "#pricing" },
      { label: "FAQ", href: "#faq" },
    ],
  },
  {
    title: "Account",
    links: [
      { label: "Create account", to: "/register" },
      { label: "Log in", to: "/login" },
      { label: "Forgot password", to: "/forgot-password" },
    ],
  },
  {
    title: "Project",
    links: [{ label: "Code on GitHub", href: GITHUB_URL }],
  },
];

const LINK_STYLE =
  "text-[15px] text-slate-500 hover:text-green-600 transition-colors";

const FooterLink = ({ label, to, href }) =>
  to ? (
    <Link to={to} className={LINK_STYLE}>
      {label}
    </Link>
  ) : (
    <a
      href={href}
      {...(href.startsWith("http") && { target: "_blank", rel: "noreferrer" })}
      className={LINK_STYLE}
    >
      {label}
    </a>
  );

const LandingFooter = () => (
  <footer className="pt-16 overflow-hidden">
    <div className="mx-auto max-w-7xl px-5 md:px-8">
      <div className="grid gap-10 md:grid-cols-[1.6fr_repeat(3,1fr)]">
        <div>
          <div className="flex items-center gap-2.5">
            <img src="/logo.svg" alt="" className="size-9" />
            <span className="text-xl font-semibold tracking-tight text-slate-900">
              CloudShare
            </span>
          </div>
          <p className="mt-4 max-w-xs text-[15px] leading-relaxed text-slate-500">
            Store, organize, share and collect files in one place.
          </p>
        </div>
        {COLUMNS.map(({ title, links }) => (
          <div key={title}>
            <h3 className="mb-4 text-[15px] font-semibold text-slate-900">
              {title}
            </h3>
            <ul className="space-y-3">
              {links.map((link) => (
                <li key={link.label}>
                  <FooterLink {...link} />
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <p className="mt-14 pt-6 border-t border-slate-200 text-sm text-slate-500">
        © {new Date().getFullYear()} CloudShare. A portfolio project.
      </p>
    </div>
    <p
      aria-hidden="true"
      className="mt-6 -mb-[0.28em] text-center text-[17.5vw] leading-none font-bold tracking-tighter text-slate-200 select-none"
    >
      CloudShare
    </p>
  </footer>
);

export default LandingFooter;
