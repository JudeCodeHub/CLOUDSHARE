import { lazy, Suspense } from "react";
import { useApp } from "../../context/AppContext";
import { Navigate, Outlet, useLocation } from "react-router-dom";
import { Spinner } from "../ui/Spinner";

// Apart from the app, so the 3D parts only load for visitors
const Landing = lazy(() => import("../../pages/Landing"));

const LoadingPage = () => (
  <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center gap-3">
    <Spinner size="lg" className="text-brand" />
    <p className="text-sm text-slate-500 font-medium">Loading CloudShare...</p>
  </div>
);

const ProtectedRoute = ({ children }) => {
  const { isAuthenticated, isLoading, didLogOut } = useApp();
  const location = useLocation();

  if (isLoading) return <LoadingPage />;

  if (!isAuthenticated) {
    if (location.pathname === "/") {
      return (
        <Suspense fallback={<LoadingPage />}>
          <Landing />
        </Suspense>
      );
    }
    // After an expired session, logging in returns to the same page
    const state = didLogOut ? null : { from: location.pathname };
    return <Navigate to="/login" state={state} replace />;
  }
  return children ? <>{children}</> : <Outlet />;
};

export default ProtectedRoute;
