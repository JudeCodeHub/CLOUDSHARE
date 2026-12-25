import { Navigate, Route, Routes } from "react-router-dom";
import { Toaster } from "react-hot-toast";
import Login from "./pages/Login";
import Drive from "./pages/Drive";
import ProtectedRoute from "./components/auth/ProtectedRoute";
import DashboardLayout from "./components/layout/DashboardLayout";
import SharedFile from "./pages/SharedFile";
import Trash from "./pages/Trash";
import SharedWithMe from "./pages/SharedWithMe";
import AskAi from "./pages/AskAi";
import FileRequests from "./pages/FileRequests";
import ForgotPassword from "./pages/ForgotPassword";
import ResetPassword from "./pages/ResetPassword";
import SendFiles from "./pages/SendFiles";

const App = () => {
  return (
    <>
      <Toaster position="bottom-right" />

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
            <Route path="/ask" element={<AskAi />} />
            <Route path="/drive/:folderId" element={<Drive />} />
            <Route path="/trash" element={<Trash />} />
          </Route>
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </>
  );
};

export default App;
