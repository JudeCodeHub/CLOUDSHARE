import { Link } from "react-router-dom";
import { useApp } from "../../context/AppContext";

// The frame of pages that work without an account
const PublicLayout = ({ children }) => {
  const { isAuthenticated } = useApp();

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <header className="h-16 shrink-0 px-4 md:px-6 flex items-center justify-between bg-surface border-b border-slate-200">
        <Link to="/" className="flex items-center gap-3">
          <img src="/logo.svg" alt="" className="size-8" />
          <span className="text-xl font-medium text-slate-900">CloudShare</span>
        </Link>
        <Link
          to={isAuthenticated ? "/" : "/login"}
          className="text-xs font-semibold text-green-600 hover:text-green-700 transition"
        >
          {isAuthenticated ? "My Drive" : "Sign In"}
        </Link>
      </header>
      <main className="flex-1 flex items-center justify-center p-4 md:p-6">
        {children}
      </main>
    </div>
  );
};

export default PublicLayout;
