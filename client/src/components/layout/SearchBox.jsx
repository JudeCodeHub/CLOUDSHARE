import { SearchIcon } from "lucide-react";
import { useLocation, useNavigate } from "react-router-dom";
import { useApp } from "../../context/AppContext";

const SearchBox = () => {
  const { searchQuery, setSearchQuery } = useApp();
  const { pathname } = useLocation();
  const navigate = useNavigate();

  const handleChange = (e) => {
    setSearchQuery(e.target.value);
    // The settings have nothing to search, so show the results in My Drive
    if (pathname.startsWith("/settings")) navigate("/");
  };

  return (
    <div className="relative flex-1">
      <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
        <SearchIcon className="size-4" />
      </div>
      <input
        type="text"
        value={searchQuery}
        onChange={handleChange}
        placeholder="Search files and folders..."
        aria-label="Search files and folders"
        className="w-full bg-slate-100 border border-slate-200 focus:bg-surface focus:border-green-600 focus:ring-1 focus:ring-green-600 rounded-xl text-sm text-slate-900 placeholder-slate-400 pl-10 pr-4 py-2 transition outline-none"
      />
      {searchQuery && (
        <button
          type="button"
          onClick={() => setSearchQuery("")}
          className="absolute inset-y-0 right-0 pr-3 flex items-center text-xs text-slate-400 hover:text-slate-600 font-medium"
        >
          Clear
        </button>
      )}
    </div>
  );
};

export default SearchBox;
