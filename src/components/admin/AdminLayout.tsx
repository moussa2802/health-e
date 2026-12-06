import React, { useState } from "react";
import { Menu, User, LogOut } from "lucide-react";
import { useLocation } from "react-router-dom";
import AdminSidebar from "./AdminSidebar";
import { useAuth } from "../../contexts/AuthContext";
import { useLanguage } from "../../contexts/LanguageContext";
import AdminNotificationCenter from "./AdminNotificationCenter";
import "../accueil/accueil.css";

interface AdminLayoutProps {
  children: React.ReactNode;
}

const AdminLayout: React.FC<AdminLayoutProps> = ({ children }) => {
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const { currentUser, logout } = useAuth();
  const { language } = useLanguage();
  const location = useLocation();

  const handleLogout = () => {
    logout();
  };

  // Fonction pour obtenir le titre de la page basé sur l'URL
  const getPageTitle = () => {
    const path = location.pathname;

    if (path.includes("/admin/dashboard")) {
      return language === "fr" ? "Tableau de bord" : "Dashboard";
    } else if (path.includes("/admin/notifications")) {
      return "Notifications";
    } else if (path.includes("/admin/users")) {
      return language === "fr" ? "Utilisateurs" : "Users";
    } else if (path.includes("/admin/professionals")) {
      return language === "fr" ? "Professionnels" : "Professionals";
    } else if (path.includes("/admin/patients")) {
      return language === "fr" ? "Patients" : "Patients";
    } else if (path.includes("/admin/appointments")) {
      return language === "fr" ? "Consultations" : "Appointments";
    } else if (path.includes("/admin/stat")) {
      return language === "fr" ? "Statistiques" : "Statistics";
    } else if (path.includes("/admin/content")) {
      return language === "fr" ? "Contenu" : "Content";
    } else if (path.includes("/admin/messages")) {
      return language === "fr" ? "Messagerie" : "Messages";
    } else if (path.includes("/admin/support")) {
      return language === "fr" ? "Support" : "Support";
    } else if (path.includes("/admin/group-therapy")) {
      return language === "fr" ? "Thérapie de groupe" : "Group Therapy";
    } else if (path.includes("/admin/evaluations")) {
      return language === "fr" ? "Evaluations" : "Evaluations";
    } else if (path.includes("/admin/paiements")) {
      return language === "fr" ? "Paiements" : "Payments";
    } else if (path.includes("/admin/koris-credit")) {
      return language === "fr" ? "Créditer Koris" : "Credit Koris";
    } else {
      return language === "fr" ? "Administration" : "Administration";
    }
  };

  return (
    <div className="min-h-screen drl-screen drl-page">
      {/* Header Admin harmonisé avec le sidebar */}
      <header style={{ background: "rgba(24,18,13,.94)", backdropFilter: "blur(14px)" }} className="fixed top-0 left-0 right-0 h-16 border-b border-line z-40 flex items-center justify-between px-4">
        {/* Gauche : Menu + Titre */}
        <div className="flex items-center">
          <button
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className="p-2 mr-4 rounded-card hover:bg-paper transition-colors"
            aria-label="Ouvrir/fermer le menu"
          >
            <Menu className="h-6 w-6 text-ink-soft" />
          </button>

          <div className="flex items-center">
            <div className="w-8 h-8 bg-ink rounded-card flex items-center justify-center mr-3">
              <span className="font-display font-semibold text-sm">
                H
              </span>
            </div>
            <div>
              <h1 className="text-xl font-display font-semibold text-ink">
                {language === "fr" ? "Health-e Admin" : "Health-e Admin"}
              </h1>
              <p className="text-[13px] text-muted">
                {language === "fr" ? "Administration" : "Administration"}
              </p>
            </div>
          </div>
        </div>

        {/* Droite : Notifications + Profil */}
        <div className="flex items-center space-x-4">
          {/* Notifications */}
          <AdminNotificationCenter />

          {/* Profil */}
          <div className="relative">
            <button
              onClick={() => setProfileMenuOpen(!profileMenuOpen)}
              className="flex items-center space-x-2 p-2 hover:bg-paper rounded-card transition-colors"
            >
              {currentUser?.profileImage ? (
                <img
                  src={currentUser.profileImage}
                  alt={currentUser.name}
                  className="w-8 h-8 rounded-full object-cover"
                />
              ) : (
                <div className="w-8 h-8 bg-ink rounded-full flex items-center justify-center">
                  <User className="h-5 w-5 text-white" />
                </div>
              )}
              <span className="text-ink-soft font-medium">
                {currentUser?.name || "Admin"}
              </span>
            </button>

            {profileMenuOpen && (
              <div className="absolute right-0 mt-2 w-48 bg-card rounded-card shadow-lift py-1 z-50 border border-line">
                <button
                  onClick={handleLogout}
                  className="w-full flex items-center px-4 py-2 text-ink-soft hover:bg-paper transition-colors"
                >
                  <LogOut className="h-4 w-4 mr-2" />
                  {language === "fr" ? "Se déconnecter" : "Logout"}
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Sidebar */}
      <div
        style={{ background: "#1C140D" }}
        className={`fixed top-16 left-0 h-[calc(100vh-4rem)] z-30 w-64 transform transition-transform duration-200 ease-in-out border-r border-line ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <AdminSidebar />
      </div>

      {/* Main Content */}
      <div className="pt-16">
        <main
          className={`transition-all duration-200 ease-in-out ${
            sidebarOpen ? "ml-64" : "ml-0"
          }`}
        >
          {/* Page Content */}
          <div className="p-6">
            {/* Page Header */}
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-2xl font-display font-semibold text-ink">
                {getPageTitle()}
              </h2>
            </div>
            {children}
          </div>
        </main>
      </div>

      {/* Overlay for mobile */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/60 z-20 md:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}
    </div>
  );
};

export default AdminLayout;
