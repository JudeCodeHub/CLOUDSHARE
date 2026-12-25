// From Uiverse.io by Creatlydev - https://uiverse.io/Creatlydev/silly-cat-86
// MIT License, Copyright (c) Creatlydev (Samir Yangua Ruiz)
import { Link } from "react-router-dom";

const Arrow = ({ className }) => (
  <svg
    viewBox="0 0 14 15"
    width="8"
    fill="currentColor"
    aria-hidden="true"
    className={`group-hover:transition-transform group-hover:duration-300 group-hover:ease-in-out ${className}`}
  >
    <path d="M13.376 11.552l-.264-10.44-10.44-.24.024 2.28 6.96-.048L.2 12.56l1.488 1.488 9.432-9.432-.048 6.912 2.304.024z" />
  </svg>
);

export function ArrowLink({ to, children }) {
  return (
    <Link
      to={to}
      className="group inline-flex items-center gap-1.5 py-1 pl-1 pr-2.5 rounded-full bg-brand hover:bg-brand-hover text-white text-[11px] leading-none font-semibold whitespace-nowrap transition-colors duration-300"
    >
      <span className="relative grid place-items-center shrink-0 size-4.5 overflow-hidden rounded-full bg-white text-brand group-hover:text-brand-hover">
        <Arrow className="group-hover:translate-x-[150%] group-hover:translate-y-[-150%]" />
        <Arrow className="absolute translate-x-[-150%] translate-y-[150%] group-hover:translate-x-0 group-hover:translate-y-0 group-hover:delay-100" />
      </span>
      {children}
    </Link>
  );
}
