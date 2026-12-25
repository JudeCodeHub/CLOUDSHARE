import { ChevronRightIcon, HardDriveIcon } from "lucide-react";
import { Link } from "react-router-dom";

const Breadcrumbs = ({ items }) => (
  <nav
    aria-label="Breadcrumb"
    className="inline-flex max-w-full flex-wrap items-center gap-1.5 px-2.5 py-1.5 bg-surface border border-slate-200 rounded-lg text-sm"
  >
    {items.map((crumb, index) => {
      const isLast = index === items.length - 1;
      const label = (
        <>
          {!crumb.id && <HardDriveIcon className="size-4 text-green-600" />}
          {crumb.name}
        </>
      );
      return (
        <span key={crumb.id ?? "root"} className="flex items-center gap-1.5">
          {index > 0 && (
            <ChevronRightIcon className="size-3.5 text-slate-400" />
          )}
          {isLast ? (
            <span
              aria-current="page"
              className="flex items-center gap-1.5 font-medium text-slate-900"
            >
              {label}
            </span>
          ) : (
            <Link
              to={crumb.id ? `/drive/${crumb.id}` : "/"}
              className="flex items-center gap-1.5 text-slate-500 hover:text-green-600 transition"
            >
              {label}
            </Link>
          )}
        </span>
      );
    })}
  </nav>
);

export default Breadcrumbs;
