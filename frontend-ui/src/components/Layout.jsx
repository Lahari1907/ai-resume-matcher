import { NavLink, Outlet } from "react-router-dom";
import {
  LayoutDashboard,
  FileSearch,
  Map,
  Sparkles,
  History,
  LogOut,
  ShieldCheck,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";

const navItems = [
  { to: "/dashboard", label: "Overview", icon: LayoutDashboard },
  { to: "/matcher", label: "Resume Matcher", icon: FileSearch },
  { to: "/roadmap", label: "4-Week Roadmap", icon: Map },
  { to: "/rewriter", label: "ATS Bullet Studio", icon: Sparkles },
  { to: "/history", label: "Scan History", icon: History },
];

export default function Layout() {
  const { userEmail, logout } = useAuth();

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col md:flex-row">
      {/* Sidebar */}
      <aside className="w-full md:w-64 bg-slate-900/90 border-b md:border-b-0 md:border-r border-slate-800/80 flex flex-col justify-between shrink-0">
        <div>
          <div className="px-6 py-5 border-b border-slate-800/80 flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-500 to-cyan-500 flex items-center justify-center shadow-lg shadow-indigo-500/20">
              <ShieldCheck className="w-5 h-5 text-white" />
            </div>
            <div>
              <span className="font-bold text-white tracking-tight block leading-none">
                SkillMatch AI
              </span>
              <span className="text-[11px] text-slate-400 font-medium">
                ATS Career Intelligence
              </span>
            </div>
          </div>

          <nav className="p-3 flex md:flex-col gap-1.5 overflow-x-auto">
            {navItems.map(({ to, label, icon: Icon }) => (
              <NavLink
                key={to}
                to={to}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium whitespace-nowrap transition ${
                    isActive
                      ? "bg-indigo-600/15 text-indigo-300 border border-indigo-500/30 shadow-sm"
                      : "text-slate-400 hover:text-slate-200 hover:bg-slate-800/60 border border-transparent"
                  }`
                }
              >
                <Icon className="w-4 h-4 shrink-0" />
                {label}
              </NavLink>
            ))}
          </nav>
        </div>

        <div className="p-4 border-t border-slate-800/80 hidden md:block space-y-3">
          <div className="px-3 py-2.5 rounded-xl bg-slate-950/80 border border-slate-800">
            <p className="text-[11px] uppercase tracking-wider text-slate-500 font-semibold">
              Signed in
            </p>
            <p className="text-xs text-slate-200 truncate mt-0.5">
              {userEmail}
            </p>
          </div>
          <button
            type="button"
            onClick={logout}
            className="w-full flex items-center justify-center gap-2 px-3.5 py-2 rounded-xl text-xs font-medium text-rose-300 bg-rose-500/10 border border-rose-500/20 hover:bg-rose-500/20 transition cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto">
        <div className="max-w-6xl mx-auto p-5 sm:p-8">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
