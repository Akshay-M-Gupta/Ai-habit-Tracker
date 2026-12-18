import { NavLink, Link } from "react-router-dom";
import { LayoutDashboard, ListChecks, CalendarDays, Brain, BarChart3, Settings, Sparkles, Sun, Moon, Info } from "lucide-react";
import { useState } from "react";
import { useAuth } from "../context/AuthContext.jsx";
import { useTheme } from "../context/ThemeContext.jsx";
import ProfileSettings from "./ProfileSettings.jsx";

export const nav = [
  { to: "/dashboard", label: "Today", icon: LayoutDashboard },
  { to: "/habits", label: "My habits", icon: ListChecks },
  { to: "/weekly", label: "Weekly", icon: CalendarDays },
  { to: "/insights", label: "AI insights", icon: Brain },
  { to: "/stats", label: "Statistics", icon: BarChart3 },
];
export default function Sidebar() {
  const { user } = useAuth();
  const { theme, toggle } = useTheme();
  const [settings, setSettings] = useState(false);
  return <aside className="hidden md:flex md:flex-col w-64 fixed inset-y-0 left-0 z-30 glass border-r">
    <Link to="/dashboard" className="px-5 py-7 flex gap-3 items-center">
      <span className="rounded-xl w-10 h-10 flex items-center justify-center bg-brand-600 text-white shrink-0"><Sparkles size={20}/></span>
      <span><span className="font-bold text-[16px] tracking-tight block">AI Habit Tracker</span><span className="text-xs text-muted">Your daily routine</span></span>
    </Link>
    <nav aria-label="Main navigation" className="flex-1 px-3 space-y-1">
      {nav.map(({to,label,icon:Icon})=><NavLink key={to} to={to} className={({isActive})=>`flex items-center gap-3 px-3 py-3 rounded-xl font-medium text-sm ${isActive?"bg-brand-100 dark:bg-brand-800 text-brand-800 dark:text-brand-100":"text-soft hover:bg-[var(--surface-hover)]"}`}><Icon size={19}/>{label}</NavLink>)}
    </nav>
    <div className="p-3 border-t divider space-y-1">
      <Link to="/about" className="btn-ghost w-full justify-start"><Info size={18}/> About this app</Link>
      <button className="btn-ghost w-full justify-start" onClick={toggle}>{theme==="dark"?<Sun size={18}/>:<Moon size={18}/>} {theme==="dark"?"Light mode":"Dark mode"}</button>
      <button className="w-full flex items-center gap-3 p-3 rounded-xl bg-[var(--surface-hover)] text-left" onClick={()=>setSettings(true)}>
        <span className="w-9 h-9 rounded-full bg-brand-600 text-white grid place-items-center shrink-0 font-semibold">{user?.name?.charAt(0).toUpperCase() || "U"}</span>
        <span className="flex-1 min-w-0"><span className="block truncate font-semibold text-sm">{user?.name}</span><span className="block text-xs text-muted">Account settings</span></span><Settings size={17}/>
      </button>
    </div>
    {settings && <ProfileSettings open onClose={()=>setSettings(false)}/>}
  </aside>;
}
