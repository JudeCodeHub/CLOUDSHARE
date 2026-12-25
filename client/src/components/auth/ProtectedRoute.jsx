import { useApp } from "../../context/AppContext";
import { Navigate, Outlet, useLocation } from "react-router-dom";
import { Spinner } from "../ui/Spinner";

const ProtectedRoute = ({ children }) => {
  const { isAuthenticated, isLoading, didLogOut } = useApp();
  const location = useLocation();

  if (isLoading) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center gap-3">
        <Spinner size="lg" className="text-[#27c45e]" />
        <p className="text-sm text-slate-500 font-medium">
          Loading CloudShare...
        </p>
      </div>
    );
  }

  if (!isAuthenticated) {
    // After an expired session, logging in returns to the same page
    const state = didLogOut ? null : { from: location.pathname };
    return <Navigate to="/login" state={state} replace />;
  }
  return children ? <>{children}</> : <Outlet />;
};

export default ProtectedRoute;
