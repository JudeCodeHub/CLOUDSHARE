import { MenuIcon } from "lucide-react";
import { useLocation } from "react-router-dom";
import AskAiButton from "../assistant/AskAiButton";
import AccountMenu from "./AccountMenu";
import SearchBox from "./SearchBox";
import SortMenu from "./SortMenu";
import ThemeToggle from "./ThemeToggle";

const Header = ({ onMobileMenuToggle }) => {
  const { pathname } = useLocation();
  // These pages have their own sort button, next to the view buttons
  const hasOwnSort =
    pathname === "/" || pathname === "/trash" || pathname.startsWith("/drive/");

  return (
    <header className="sticky top-0 z-30 h-16 bg-surface/90 backdrop-blur-md border-b border-slate-200 px-4 md:px-6 flex items-center justify-between gap-4">
      <div className="flex items-center gap-3 flex-1">
        <button
          type="button"
          onClick={onMobileMenuToggle}
          aria-label="Open menu"
          className="p-2 rounded-xl text-slate-500 hover:text-slate-900 hover:bg-slate-100 md:hidden"
        >
          <MenuIcon className="size-5" />
        </button>
        <SearchBox />
      </div>
      <div className="flex items-center gap-2">
        {!hasOwnSort && <SortMenu />}
        <AskAiButton />
        <ThemeToggle />
        <AccountMenu />
      </div>
    </header>
  );
};

export default Header;
