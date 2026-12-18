import { Link, Navigate } from "react-router-dom";
import { Sparkles, Check, Flame, CalendarDays, ArrowRight, Moon, Sun, BarChart3 } from "lucide-react";
import { useAuth } from "../context/AuthContext.jsx";
import { useTheme } from "../context/ThemeContext.jsx";
import ProgressRing from "../components/ProgressRing.jsx";

const previewHabits = [{icon:"💧",name:"Drink water",category:"Health",done:true,streak:12},{icon:"📚",name:"Read 20 minutes",category:"Learning",done:true,streak:7},{icon:"🚶",name:"Take a walk",category:"Fitness",done:false,streak:3}];
export default function Landing() {
  const {user}=useAuth(), {theme,toggle}=useTheme();
  if(user) return <Navigate to="/dashboard" replace/>;
  return <div className="min-h-screen">
    <header className="max-w-6xl mx-auto px-4 sm:px-6 py-5 flex items-center justify-between gap-2 border-b divider">
      <Link to="/" className="flex gap-2 items-center min-w-0"><span className="w-10 h-10 rounded-xl bg-brand-600 text-white grid place-items-center shrink-0"><Sparkles size={20}/></span><span className="font-bold text-sm sm:text-lg">AI Habit Tracker</span></Link>
      <nav className="flex items-center gap-1 sm:gap-2"><button className="btn-ghost px-2" onClick={toggle} aria-label="Toggle theme">{theme==="dark"?<Sun size={18}/>:<Moon size={18}/>}</button><Link to="/login" className="btn-secondary whitespace-nowrap">Log in</Link></nav>
    </header>
    <main className="max-w-6xl mx-auto px-4 sm:px-6">
      <section className="grid lg:grid-cols-[1.05fr_1fr] gap-10 lg:gap-14 py-12 sm:py-20 items-center">
        <div><p className="flex items-center gap-2 text-brand-700 dark:text-brand-300 font-semibold text-sm"><Sparkles size={16}/> Habit tracking with AI coaching</p>
          <h1 className="text-4xl sm:text-6xl font-bold tracking-[-0.055em] leading-[1.08] mt-4">Small habits.<br/>Lasting progress.</h1>
          <p className="text-soft mt-5 text-lg leading-relaxed max-w-xl">Make time for the things that matter. Create daily routines, check them off, see your streaks and get helpful suggestions from your AI coach.</p>
          <div className="flex flex-wrap gap-3 mt-7"><Link to="/register" className="btn-primary px-5 py-3">Create free account <ArrowRight size={18}/></Link><Link to="/about" className="btn-secondary px-5 py-3">About the app</Link></div>
          <p className="text-muted text-sm mt-5">Developed by Akshay</p>
        </div>
        <div className="card p-4 sm:p-6">
          <div className="flex justify-between items-center mb-4"><h2 className="font-bold text-lg">Your daily routine</h2><span className="chip">Example dashboard</span></div>
          <div className="dashboard-hero"><div><p className="text-xs">Today's progress</p><h3 className="text-xl font-bold mt-1">1 habit to go</h3><p className="text-sm mt-1">2 of 3 complete</p></div><div className="relative shrink-0"><ProgressRing value={67} size={84} stroke={7} color="#b7dfc9"/><span className="absolute inset-0 grid place-items-center font-bold">67%</span></div></div>
          <div className="space-y-2 mt-4">{previewHabits.map(h=><div key={h.name} className={`habit-row ${h.done?"is-complete":""}`}><span className="w-10 h-10 grid place-items-center rounded-xl bg-[var(--chip-bg)] text-xl shrink-0">{h.icon}</span><div className="flex-1 min-w-0"><p className="font-semibold text-sm">{h.name}</p><p className="text-xs text-muted">{h.category}</p></div><span className="flex items-center gap-1 text-xs text-muted"><Flame size={15} className="text-orange-500"/>{h.streak}d</span><span className={`w-8 h-8 grid place-items-center rounded-lg border divider ${h.done?"bg-brand-600 text-white":""}`}>{h.done&&<Check size={18}/>}</span></div>)}</div>
          <div className="mt-4 rounded-xl p-3 bg-brand-50 dark:bg-brand-800 flex items-start gap-2"><Sparkles size={18} className="shrink-0 text-brand-700 dark:text-brand-300"/><p className="text-sm text-soft dark:text-brand-100"><b>Example coaching tip</b><span className="block mt-1">Try pairing your morning walk with breakfast to make it easier to remember.</span></p></div>
        </div>
      </section>
      <section className="border-t divider py-10 sm:py-14"><h2 className="page-heading">Everything you need to stay consistent</h2><div className="grid sm:grid-cols-3 gap-4 mt-6">{[{Icon:Check,title:"Daily check-ins",copy:"Create habits, choose a schedule and mark them complete."},{Icon:CalendarDays,title:"Streaks and weekly progress",copy:"Review your weekly calendar and 90-day activity history."},{Icon:BarChart3,title:"AI coaching and insights",copy:"Ask about your progress or get suggestions when Gemini is available."}].map(({Icon,title,copy})=><article key={title} className="card p-5"><div className="w-10 h-10 grid place-items-center bg-brand-100 dark:bg-brand-800 text-brand-700 dark:text-brand-100 rounded-xl mb-3"><Icon size={20}/></div><h3 className="font-bold">{title}</h3><p className="text-sm text-muted mt-2">{copy}</p></article>)}</div></section>
      <section className="dashboard-hero mb-8 flex-wrap"><div><h2 className="text-2xl font-bold">Ready to build your routine?</h2><p className="mt-2">Start with one habit and track it today.</p></div><Link to="/register" className="inline-flex rounded-xl px-5 py-3 bg-white text-brand-800 font-semibold items-center gap-2">Get started <ArrowRight size={18}/></Link></section>
    </main>
    <footer className="max-w-6xl mx-auto px-5 py-6 border-t divider flex flex-wrap gap-3 justify-between text-sm text-muted"><span>© {new Date().getFullYear()} AI Habit Tracker · Developed by Akshay</span><Link to="/about" className="underline underline-offset-4">Technology stack</Link></footer>
  </div>;
}
