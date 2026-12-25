import React, { useState } from "react";
import { Outlet } from "react-router-dom";
import Sidebar from "./Sidebar";
import Header from "./Header";
import CreateFolderModal from "./CreateFolderModal";

const DashboardLayout = () => {
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const [isCreateFolderOpen, setIsCreateFolderOpen] = useState(false);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex-col">
      {/* sidebar */}
     <Sidebar isMobileOpen={isMobileOpen} setIsMobileOpen={setIsMobileOpen} onCreateFolderClick={() => setIsCreateFolderOpen(true)} />
      
      {/* main content workspace */}
      <div className="md:pl-64 flex flex-col flex-1">

        {/* header */}
        <Header onMobileMenuToggle={() => setIsMobileOpen(!isMobileOpen)} />

        {/* main content */}
        <main className="flex-1 p-4 md:p-6 overflow-y-auto">
          <Outlet />
        </main>
      </div>

      <CreateFolderModal
        isOpen={isCreateFolderOpen}
        onClose={() => setIsCreateFolderOpen(false)}
      />
    </div>
  );
};

export default DashboardLayout;
