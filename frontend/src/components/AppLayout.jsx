import { Outlet, Link, useLocation } from "react-router-dom";
import { useEffect } from "react";
import Sidebar from "./Sidebar.jsx";
import MobileNav from "./MobileNav.jsx";
import AIChat from "./AIChat.jsx";

export default function AppLayout() {
  const { pathname } = useLocation();
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);
  return (
    <div className="app-shell">
      <a href="#main-content" className="sr-only focus:not-sr-only focus:fixed focus:z-[100] focus:top-2 focus:left-2 btn-primary">Skip to content</a>
      <Sidebar />
      <MobileNav />
      <main id="main-content" className="app-main">
        <div className="app-content">
          <Outlet />
          <footer className="app-footer">
            <span>Developed by Akshay · AI Habit Tracker</span>
            <Link to="/about">About &amp; technology stack</Link>
          </footer>
        </div>
      </main>
      <AIChat />
    </div>
  );
}
