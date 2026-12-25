import { useState } from "react";
import { Outlet } from "react-router-dom";
import CreateFolderModal from "./CreateFolderModal";
import Header from "./Header";
import Sidebar from "./Sidebar";
import UploadProgress from "./UploadProgress";

const DashboardLayout = () => {
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const [isCreateFolderOpen, setIsCreateFolderOpen] = useState(false);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex-col">
      <Sidebar
        isMobileOpen={isMobileOpen}
        setIsMobileOpen={setIsMobileOpen}
        onCreateFolderClick={() => setIsCreateFolderOpen(true)}
      />
      <div className="md:pl-64 flex flex-col flex-1">
        <Header onMobileMenuToggle={() => setIsMobileOpen(!isMobileOpen)} />
        <main className="flex-1 p-4 md:p-6 overflow-y-auto">
          <Outlet />
        </main>
      </div>
      <UploadProgress />
      <CreateFolderModal
        isOpen={isCreateFolderOpen}
        onClose={() => setIsCreateFolderOpen(false)}
      />
    </div>
  );
};

export default DashboardLayout;
