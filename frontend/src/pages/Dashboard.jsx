import { useRef, useEffect, useMemo, useState } from "react";
import { Plus, Sparkles, ArrowRight, CheckCircle2 } from "lucide-react";
import { Link } from "react-router-dom";
import api from "../api/axios.js";
import Modal from "../components/Modal.jsx";
import HabitForm from "../components/HabitForm.jsx";
import TodayHabitCard from "../components/TodayHabitCard.jsx";
import WeeklyGrid from "../components/WeeklyGrid.jsx";
import HeatmapChart from "../components/HeatmapChart.jsx";
import SummaryCards from "../components/SummaryCards.jsx";
import AIWeeklyReport from "../components/AIWeeklyReport.jsx";
import MorningMotivation from "../components/MorningMotivation.jsx";
import HabitSuggestionModal from "../components/HabitSuggestionModal.jsx";
import StreakRecoveryCard from "../components/StreakRecoveryCard.jsx";
import ProgressRing from "../components/ProgressRing.jsx";
import LoadingSpinner from "../components/LoadingSpinner.jsx";
import { celebrate, celebrateBig } from "../utils/confetti.js";
import { weekProgress, last90Days, streakFromKeys, todayKey, weekKeys } from "../utils/dateHelpers.js";
import { useAuth } from "../context/AuthContext.jsx";

export default function Dashboard() {
  const { user } = useAuth();
  const [habits, setHabits] = useState([]);
  const [history, setHistory] = useState([]);
  const [notice, setNotice] = useState("");
  const pending = useRef(new Set());
  const [busyIds, setBusyIds] = useState([]);
  const [filter,setFilter] = useState("all");
  const [loadFailed,setLoadFailed] = useState(false);
  const today = todayKey();
  const activeLogs = useMemo(() => {
    const ids = new Set(habits.map(h => h._id));
    return history.filter(l => ids.has(l.habitId) && l.completedDate <= today);
  }, [history, habits, today]);
  const todayLogs = useMemo(() => activeLogs.filter(l => l.completedDate === today),[activeLogs,today]);
  const monday = weekKeys()[0].key;
  const weekLogs = useMemo(() => activeLogs.filter(l => l.completedDate >= monday), [activeLogs,monday]);
  const {heatmap, allLogsByHabit} = useMemo(() => {
    const dates = {}, counts = new Map();
    for (const {habitId,completedDate} of activeLogs) {
      (dates[habitId] ??= []).push(completedDate);
      counts.set(completedDate,(counts.get(completedDate) || 0)+1);
    }
    return {allLogsByHabit:dates, heatmap:last90Days().map(date => ({date,count:counts.get(date)||0}))};
  },[activeLogs]);
  const [loading, setLoading] = useState(true);

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const [suggestOpen, setSuggestOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [recoveryHabit, setRecoveryHabit] = useState(null);

  const loadAll = async () => {
    setLoading(true);
    setNotice(""); setLoadFailed(false);
    try {
      const [list, logs] = await Promise.all([api.get('/habits'), api.get('/logs/history')]);
      setHabits(list.data);
      setHistory(logs.data);
    } catch {
      setNotice('Unable to load habits. Please try again.'); setLoadFailed(true);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const completedToday = useMemo(
    () => new Set(todayLogs.map((l) => String(l.habitId))),
    [todayLogs]
  );

  const weekLogsByHabit = useMemo(() => {
    const out = {};
    for (const l of weekLogs) {
      if (!out[l.habitId]) out[l.habitId] = [];
      out[l.habitId].push(l.completedDate);
    }
    return out;
  }, [weekLogs]);

  const streaksById = useMemo(() => {
    const out = {};
    for (const h of habits) {
      out[h._id] = streakFromKeys(allLogsByHabit[h._id] || []);
    }
    return out;
  }, [habits, allLogsByHabit]);

  const todayProgress = habits.length
    ? Math.round((completedToday.size / habits.length) * 100)
    : 0;

  const activeStreaks = Object.values(streaksById).filter(
    (s) => s.current > 0
  ).length;
  const bestStreak = Math.max(
    0,
    ...Object.values(streaksById).map((s) => s.longest)
  );

  const {rate: weekRate} = weekProgress(habits,weekLogs,weekKeys());

  // Recovery candidates — habits whose longest streak was >= 7 and current is 0
  useEffect(() => {
    if (recoveryHabit) return;
    if (!habits.length) return;
    const dismissed = JSON.parse(
      localStorage.getItem("recovery-dismissed") || "{}"
    );
    for (const h of habits) {
      const s = streaksById[h._id];
      if (!s) continue;
      if (s.longest >= 7 && s.current === 0 && !dismissed[h._id]) {
        setRecoveryHabit(h);
        return;
      }
    }
  }, [habits, streaksById, recoveryHabit]);

  const toggle = async habit => {
    const habitId = habit._id;
    if (pending.current.has(habitId)) return;
    pending.current.add(habitId);
    setBusyIds([...pending.current]);
    setNotice('');
    const date = todayKey();
    try {
      if (completedToday.has(habitId)) {
        await api.delete('/logs',{data:{habitId,date}});
        setHistory(rows => rows.filter(l => l.habitId !== habitId || l.completedDate !== date));
      } else {
        await api.post('/logs',{habitId,date});
        setHistory(rows => [...rows,{habitId,completedDate:date}]);
        if (completedToday.size + 1 === habits.length) celebrateBig();
        else celebrate();
      }
    } catch {
      setNotice('Could not save your check-in. Please try again.');
    } finally {
      pending.current.delete(habitId);
      setBusyIds([...pending.current]);
    }
  };

  const saveHabit = async (data) => {
    setSubmitting(true);
    try {
      if (editing) {
        const res = await api.put(`/habits/${editing._id}`, data);
        setHabits((hs) => hs.map((h) => (h._id === res.data._id ? res.data : h)));
      } else {
        const res = await api.post("/habits", data);
        setHabits((hs) => [...hs, res.data]);
        
      }
      setFormOpen(false);
      setEditing(null);
    } finally {
      setSubmitting(false);
    }
  };

  const deleteHabit = async (habit) => {
    await api.delete(`/habits/${habit._id}`);
    setHabits((hs) => hs.filter((h) => h._id !== habit._id));
    setHistory(rows => rows.filter(l => l.habitId !== habit._id));
    setDeleteTarget(null);
  };

  const archiveHabit = async (habit) => {
    const res = await api.put(`/habits/${habit._id}/archive`);
    if (res.data.isArchived)
      setHabits((hs) => hs.filter((h) => h._id !== habit._id));
    else setHabits((hs) => hs.map((h) => (h._id === res.data._id ? res.data : h)));
  };

  const acceptSuggestion = async (s) => {
    const res = await api.post("/habits", {
      name: s.name,
      description: s.description,
      category: s.category,
      frequency: s.frequency,
      icon: s.icon,
      targetDays: s.frequency === "daily" ? 7 : 3,
    });
    setHabits((hs) => [...hs, res.data]);
    
  };

  if (loading) return <LoadingSpinner full />;
  if (loadFailed) return <div className="card p-8 text-center"><h1 className="section-title">Unable to load your dashboard</h1><p role="alert" className="text-muted my-3">{notice}</p><button className="btn-primary" onClick={loadAll}>Try again</button></div>;
  const remaining = habits.length - completedToday.size;
  const visibleHabits = [...habits].sort((a,b)=>Number(completedToday.has(String(a._id)))-Number(completedToday.has(String(b._id)))).filter(h=>filter==="all" || (filter==="done")===completedToday.has(String(h._id)));

  return (
    <div className="space-y-6 animate-fade-in">
      {notice && <p role="alert" className="card p-4">{notice}</p>}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div><p className="text-sm text-muted font-medium">{new Date().toLocaleDateString(undefined,{weekday:"long",month:"long",day:"numeric"})}</p><h1 className="page-heading mt-1">Good to see you, {user?.name?.split(" ")[0] || "there"}.</h1></div>
        <button className="btn-primary" onClick={()=>{setEditing(null);setFormOpen(true);}}><Plus size={18}/> Add habit</button>
      </div>
      <section className="dashboard-hero">
        <div className="min-w-0"><p className="text-sm font-medium">Today's progress</p><h2 className="text-2xl sm:text-3xl font-bold tracking-tight mt-1">{habits.length===0?"Start your first habit":remaining===0?"All done for today!":`${remaining} ${remaining===1?"habit":"habits"} to go`}</h2><p className="mt-2 text-sm">{habits.length===0?"Choose one small daily action to build consistency.":`${completedToday.size} of ${habits.length} daily check-ins completed.`}</p></div>
        <div className="relative shrink-0" role="img" aria-label={`${todayProgress}% complete`}><ProgressRing value={todayProgress} size={96} stroke={8} color="#b7dfc9"/><div className="absolute inset-0 grid place-items-center font-bold text-xl">{todayProgress}%</div></div>
      </section>

      <MorningMotivation />

      {recoveryHabit && (
        <StreakRecoveryCard
          habit={recoveryHabit}
          onDismiss={() => {
            const dismissed = JSON.parse(
              localStorage.getItem("recovery-dismissed") || "{}"
            );
            dismissed[recoveryHabit._id] = Date.now();
            localStorage.setItem(
              "recovery-dismissed",
              JSON.stringify(dismissed)
            );
            setRecoveryHabit(null);
          }}
        />
      )}

      <SummaryCards
        totalHabits={habits.length}
        activeStreaks={activeStreaks}
        bestStreak={bestStreak}
        weekRate={weekRate}
      />

      <div className="grid xl:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)] gap-5 items-start">
        <section className="card p-4 sm:p-5 min-w-0">
          <div className="flex items-center justify-between mb-4 gap-3"><div><h2 className="section-title">Today's habits</h2><p className="text-sm text-muted mt-1">Check off each habit when you finish it.</p></div><Link className="btn-ghost px-2 shrink-0" to="/habits">Manage <ArrowRight size={15}/></Link></div>
          {habits.length===0 ? <div className="py-8 text-center px-3 rounded-xl border border-dashed divider"><div className="text-4xl mb-3">🌱</div><h3 className="font-semibold">Build a routine that works for you</h3><p className="text-sm text-muted mt-2">Create a habit or choose an idea from the AI coach.</p><div className="flex flex-wrap justify-center gap-2 mt-4"><button className="btn-primary" onClick={()=>{setEditing(null);setFormOpen(true)}}><Plus size={16}/> Create habit</button><button className="btn-secondary" onClick={()=>setSuggestOpen(true)}><Sparkles size={16}/> Get ideas</button></div></div> : <>
          <div className="habit-filter mb-3">{[["all",`All ${habits.length}`],["todo",`To do ${remaining}`],["done",`Done ${completedToday.size}`]].map(([id,label])=><button key={id} aria-pressed={filter===id} onClick={()=>setFilter(id)}>{label}</button>)}</div>
          <div className="space-y-2">{visibleHabits.map(h=><TodayHabitCard key={h._id} habit={h} completed={completedToday.has(String(h._id))} streak={streaksById[h._id]?.current||0} busy={busyIds.includes(h._id)} onToggle={()=>toggle(h)} onEdit={()=>{setEditing(h);setFormOpen(true)}} onArchive={()=>archiveHabit(h).catch(()=>setNotice("Couldn't archive habit. Please retry."))} onDelete={()=>setDeleteTarget(h)}/>)}{!visibleHabits.length && <p className="text-sm text-muted flex items-center gap-2 py-5"><CheckCircle2 size={18}/>{filter==="todo"?"You've finished today's habits.":"No completed habits yet."}</p>}</div></>}
        </section>
        <aside className="space-y-4 min-w-0">
          <section className="card p-5"><div className="flex gap-3 items-center"><div className="w-11 h-11 rounded-xl bg-brand-100 dark:bg-brand-800 text-brand-700 dark:text-brand-100 grid place-items-center shrink-0"><Sparkles size={22}/></div><div><h2 className="section-title">Habit coach</h2><p className="text-sm text-muted">Get help planning your routine.</p></div></div><button className="btn-primary w-full mt-4" onClick={()=>setSuggestOpen(true)}>Suggest habits <ArrowRight size={16}/></button><Link to="/insights" className="btn-secondary w-full mt-2">View AI insights</Link></section>
          <AIWeeklyReport key={JSON.stringify([habits.map(h=>[h._id,h.name,h.targetDays]),activeLogs.length])} />
        </aside>
      </div>
      <div className="grid xl:grid-cols-2 gap-5 items-start">
        <div className="min-w-0"><div className="flex justify-between items-center mb-2"><h2 className="section-title">This week</h2><Link to="/weekly" className="btn-ghost">Full week <ArrowRight size={15}/></Link></div><WeeklyGrid habits={habits} logsByHabit={weekLogsByHabit}/></div>
        <div className="min-w-0"><div className="flex justify-between items-center mb-2"><h2 className="section-title">Your activity</h2><Link to="/stats" className="btn-ghost">Statistics <ArrowRight size={15}/></Link></div><HeatmapChart data={heatmap}/></div>
      </div>

      <Modal
        open={formOpen}
        onClose={() => {
          setFormOpen(false);
          setEditing(null);
        }}
        title={editing ? "Edit habit" : "New habit"}
      >
        <HabitForm
          initial={editing}
          submitting={submitting}
          onCancel={() => {
            setFormOpen(false);
            setEditing(null);
          }}
          onSubmit={saveHabit}
        />
      </Modal>

      <Modal
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        title="Delete habit?"
        maxWidth="max-w-sm"
      >
        <p className="text-sm text-soft">
          This will permanently delete <b>{deleteTarget?.name}</b> and all its
          history. This can't be undone.
        </p>
        <div className="flex justify-end gap-2 mt-5">
          <button
            className="btn-secondary"
            onClick={() => setDeleteTarget(null)}
          >
            Cancel
          </button>
          <button
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-br from-rose-500 to-red-600 px-4 py-2.5 text-sm font-medium text-white hover:brightness-110 shadow-lg shadow-rose-500/30 transition"
            onClick={() => deleteHabit(deleteTarget).catch(()=>setNotice("Could not delete habit. Please retry."))}
          >
            Delete
          </button>
        </div>
      </Modal>

      <HabitSuggestionModal
        open={suggestOpen}
        onClose={() => setSuggestOpen(false)}
        onAccept={acceptSuggestion}
      />
    </div>
  );
}
