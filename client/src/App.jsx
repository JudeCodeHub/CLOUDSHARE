import { Navigate, Route, Routes } from "react-router-dom";
import { Toaster } from "react-hot-toast";
import { useApp } from "./context/AppContext";
import Login from "./pages/Login";
import Drive from "./pages/Drive";
import ProtectedRoute from "./components/auth/ProtectedRoute";
import DashboardLayout from "./components/layout/DashboardLayout";
import Settings from "./pages/Settings";
import SharedFile from "./pages/SharedFile";
import Trash from "./pages/Trash";
import SharedWithMe from "./pages/SharedWithMe";
import FileRequests from "./pages/FileRequests";
import ForgotPassword from "./pages/ForgotPassword";
import ResetPassword from "./pages/ResetPassword";
import SendFiles from "./pages/SendFiles";

const TOAST_STYLE = "text-white! font-semibold";

const TOAST_OPTIONS = {
  success: {
    className: `${TOAST_STYLE} bg-brand!`,
    iconTheme: { primary: "#ffffff", secondary: "var(--color-brand)" },
  },
  error: {
    className: `${TOAST_STYLE} bg-danger!`,
    iconTheme: { primary: "#ffffff", secondary: "var(--color-danger)" },
  },
};

const App = () => {
  const { isAuthenticated } = useApp();

  return (
    <>
      <Toaster
        position="top-center"
        // Below the top bar, so the search stays usable
        containerStyle={{ top: 76 }}
        // Centered over the content, without the sidebar
        containerClassName={isAuthenticated ? "md:left-64!" : ""}
        toastOptions={TOAST_OPTIONS}
      />

      <Routes>
        <Route path="/login" element={<Login mode="login" />} />
        <Route path="/register" element={<Login mode="register" />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/reset-password" element={<ResetPassword />} />
        <Route path="/s/:token" element={<SharedWithMe />} />
        <Route path="/r/:token" element={<SendFiles />} />

        <Route element={<ProtectedRoute />}>
          <Route element={<DashboardLayout />}>
            <Route path="/" element={<Drive />} />
            <Route path="/shared" element={<SharedFile />} />
            <Route path="/requests" element={<FileRequests />} />
            <Route path="/drive/:folderId" element={<Drive />} />
            <Route path="/trash" element={<Trash />} />
            <Route path="/settings/:section?" element={<Settings />} />
          </Route>
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </>
  );
};

export default App;
