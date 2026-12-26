import { lazy, Suspense, useState } from "react";
import { Outlet } from "react-router-dom";
import Header from "./Header";
import Sidebar from "./Sidebar";
import { useApp } from "../../context/AppContext";
import UploadPanel from "../upload/UploadPanel";

// Loaded when it is opened for the first time, to keep the app small
const AssistantPanel = lazy(() => import("../assistant/AssistantPanel"));

const DashboardLayout = () => {
  const { isAssistantOpen } = useApp();
  const [isMobileOpen, setIsMobileOpen] = useState(false);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex-col">
      <Sidebar isMobileOpen={isMobileOpen} setIsMobileOpen={setIsMobileOpen} />
      <div className="md:pl-64 flex flex-col flex-1">
        <Header onMobileMenuToggle={() => setIsMobileOpen(!isMobileOpen)} />
        {/* The pages follow the width of main, which shrinks beside the assistant */}
        <main
          className={`flex-1 p-4 md:p-6 pt-4 md:pt-4 ${isAssistantOpen ? "xl:pr-105" : ""}`}
        >
          <div className="@container">
            <Outlet />
          </div>
        </main>
      </div>
      <UploadPanel />
      {isAssistantOpen !== null && (
        <Suspense>
          <AssistantPanel />
        </Suspense>
      )}
    </div>
  );
};

export default DashboardLayout;
