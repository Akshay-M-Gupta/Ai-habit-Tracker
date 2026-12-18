import { NavLink } from "react-router-dom";
import { Sparkles, Moon, Sun, Settings } from "lucide-react";
import { useTheme } from "../context/ThemeContext.jsx";
import { useState } from "react";
import { nav } from "./Sidebar.jsx";
import ProfileSettings from "./ProfileSettings.jsx";

export default function MobileNav() {
  const { theme,toggle }=useTheme();
  const [settings,setSettings]=useState(false);
  return <>
    <header className="md:hidden sticky top-0 z-20 glass px-4 py-2 flex items-center justify-between gap-2 border-b divider">
      <div className="flex items-center gap-2 min-w-0"><span className="w-8 h-8 grid place-items-center rounded-lg bg-brand-600 text-white shrink-0"><Sparkles size={17}/></span><span className="font-bold text-sm truncate">AI Habit Tracker</span></div>
      <div className="flex gap-1 shrink-0"><button className="btn-ghost px-3" onClick={toggle} aria-label="Toggle theme">{theme==="dark"?<Sun size={18}/>:<Moon size={18}/>}</button><button className="btn-ghost px-3" onClick={()=>setSettings(true)} aria-label="Account settings"><Settings size={19}/></button></div>
    </header>
    <nav className="md:hidden fixed bottom-0 inset-x-0 z-30 glass border-t divider flex justify-around pt-1 pb-[max(0.5rem,env(safe-area-inset-bottom))]" aria-label="Mobile navigation">
      {nav.map(({to,label,icon:Icon},i)=><NavLink key={to} to={to} className={({isActive})=>`flex flex-col items-center justify-center gap-1 flex-1 min-w-0 py-2 min-h-14 rounded-lg text-[11px] font-semibold ${isActive?"text-brand-700 bg-brand-50 dark:text-brand-100 dark:bg-brand-800":"text-muted"}`}><Icon size={20}/>{["Today","Habits","Weekly","Coach","Stats"][i]}</NavLink>)}
    </nav>
    {settings && <ProfileSettings open onClose={()=>setSettings(false)}/>}
  </>;
}
