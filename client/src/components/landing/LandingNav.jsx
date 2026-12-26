import { useEffect, useState } from "react";
import { MenuIcon, XIcon } from "lucide-react";
import { Link } from "react-router-dom";
import ThemeToggle from "../layout/ThemeToggle";
import LandingButton from "./LandingButton";

const LINKS = [
  { label: "Features", href: "#features" },
  { label: "How it works", href: "#how-it-works" },
  { label: "Pricing", href: "#pricing" },
  { label: "FAQ", href: "#faq" },
];

const LandingNav = () => {
  const [isScrolled, setIsScrolled] = useState(false);
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    const handleScroll = () => setIsScrolled(window.scrollY > 12);
    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  return (
    <header
      className={`sticky top-0 z-40 border-b transition-colors duration-300 ${isScrolled || isOpen ? "bg-slate-50/85 backdrop-blur-lg border-slate-200" : "border-transparent"}`}
    >
      <nav
        aria-label="Main"
        className="mx-auto max-w-7xl h-18 px-5 md:px-8 flex items-center justify-between gap-6"
      >
        <a href="#top" className="flex items-center gap-2.5">
          <img src="/logo.svg" alt="" className="size-9" />
          <span className="text-xl font-semibold tracking-tight text-slate-900">
            CloudShare
          </span>
        </a>
        <ul className="hidden lg:flex items-center gap-9">
          {LINKS.map(({ label, href }) => (
            <li key={href}>
              <a
                href={href}
                className="py-2 text-[15px] font-medium text-slate-600 hover:text-green-600 transition-colors"
              >
                {label}
              </a>
            </li>
          ))}
        </ul>
        <div className="flex items-center gap-2 sm:gap-3">
          <ThemeToggle />
          <Link
            to="/login"
            className="hidden sm:block px-3 py-2 text-[15px] font-medium text-slate-900 hover:text-green-600 transition-colors"
          >
            Log in
          </Link>
          <LandingButton to="/register" size="sm">
            Get started
          </LandingButton>
          <button
            type="button"
            aria-label={isOpen ? "Close menu" : "Open menu"}
            aria-expanded={isOpen}
            onClick={() => setIsOpen(!isOpen)}
            className="lg:hidden size-10 -mr-2 flex items-center justify-center text-slate-700"
          >
            {isOpen ? (
              <XIcon className="size-5" />
            ) : (
              <MenuIcon className="size-5" />
            )}
          </button>
        </div>
      </nav>
      {isOpen && (
        <ul className="lg:hidden px-5 md:px-8 pb-4 animate-slide-up">
          {LINKS.map(({ label, href }) => (
            <li key={href} className="border-t border-slate-200">
              <a
                href={href}
                onClick={() => setIsOpen(false)}
                className="block py-3.5 font-medium text-slate-900"
              >
                {label}
              </a>
            </li>
          ))}
          <li className="sm:hidden border-t border-slate-200">
            <Link
              to="/login"
              className="block py-3.5 font-medium text-slate-900"
            >
              Log in
            </Link>
          </li>
        </ul>
      )}
    </header>
  );
};

export default LandingNav;
