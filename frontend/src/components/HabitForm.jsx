import { useState } from "react";
import { CATEGORIES, COLORS, ICONS } from "../utils/constants.js";

const templates = [
  {name:"Drink 2L of water",category:"Health",icon:"💧",color:"#0ea5e9"},
  {name:"Read 20 minutes",category:"Learning",icon:"📚",color:"#8b5cf6"},
  {name:"Walk 15 minutes",category:"Fitness",icon:"🚶",color:"#10b981"},
  {name:"Journal for 5 minutes",category:"Mindfulness",icon:"✍️",color:"#f59e0b"},
];
export default function HabitForm({ initial, onSubmit, onCancel, submitting }) {
  const [form,setForm]=useState({ name:initial?.name||"", description:initial?.description||"", category:initial?.category||"Health", frequency:initial?.frequency||"daily", targetDays:initial?.targetDays||7, color:initial?.color||COLORS[0], icon:initial?.icon||ICONS[0] });
  const [error,setError]=useState("");
  const [customize,setCustomize]=useState(!!initial);
  const change=(key,value)=>setForm(f=>({...f,[key]:value}));
  async function submit(e) {
    e.preventDefault();
    if (!form.name.trim() || submitting) return;
    setError("");
    try { await onSubmit({...form,name:form.name.trim(),description:form.description.trim(),targetDays:form.frequency==="daily"?7:Number(form.targetDays)}); }
    catch (err) { setError(err.response?.data?.message || "Couldn't save your habit. Please try again."); }
  }
  return <form onSubmit={submit} className="space-y-5">
    {!initial && <div><p className="label">Start with an idea</p><div className="grid grid-cols-2 gap-2">{templates.map(t=><button key={t.name} type="button" className="btn-secondary justify-start text-left text-xs" onClick={()=>setForm(f=>({...f,...t}))}><span className="text-lg">{t.icon}</span>{t.name}</button>)}</div></div>}
    <label className="block"><span className="label">Habit name *</span><input className="input" required maxLength={100} value={form.name} placeholder="e.g. Read 20 minutes" onChange={e=>change("name",e.target.value)} autoFocus/></label>
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
      <label><span className="label">Category</span><select className="input" value={form.category} onChange={e=>change("category",e.target.value)}>{CATEGORIES.map(c=><option key={c}>{c}</option>)}</select></label>
      <label><span className="label">Frequency</span><select className="input" value={form.frequency} onChange={e=>setForm(f=>({...f,frequency:e.target.value,targetDays:e.target.value==="daily"?7:3}))}><option value="daily">Every day</option><option value="weekly">Flexible weekly goal</option></select></label>
    </div>
    {form.frequency==="weekly" && <fieldset><legend className="label">Days per week</legend><div className="grid grid-cols-7 gap-1">{Array.from({length:7},(_,i)=>i+1).map(n=><button type="button" key={n} aria-pressed={Number(form.targetDays)===n} onClick={()=>change("targetDays",n)} className={Number(form.targetDays)===n?"btn-primary px-1":"btn-secondary px-1"}>{n}</button>)}</div><p className="mt-2 text-xs text-muted">Choose any days of the week to reach your goal.</p></fieldset>}
    <label className="block"><span className="label">Notes (optional)</span><textarea className="input resize-y" rows={2} maxLength={500} value={form.description} onChange={e=>change("description",e.target.value)} placeholder="What will help you remember?"/></label>
    <button type="button" className="btn-secondary w-full justify-between" onClick={()=>setCustomize(v=>!v)} aria-expanded={customize}><span>Appearance</span><span>{form.icon} {customize?"Hide":"Customize"}</span></button>
    {customize && <div className="space-y-3"><fieldset><legend className="label">Choose an icon</legend><div className="flex flex-wrap gap-1.5">{ICONS.map(i=><button type="button" key={i} aria-pressed={form.icon===i} onClick={()=>change("icon",i)} className={`w-11 h-11 rounded-xl text-xl border divider ${form.icon===i?"ring-2 ring-brand-600 bg-brand-100 dark:bg-brand-800":""}`}>{i}</button>)}</div></fieldset><fieldset><legend className="label">Choose a color</legend><div className="flex flex-wrap gap-2">{COLORS.map(c=><button key={c} type="button" aria-label={`Choose color ${c}`} aria-pressed={form.color===c} className={`w-9 h-9 rounded-full ${form.color===c?"ring-2 ring-offset-2 ring-offset-[var(--surface)] ring-[var(--surface-ring)]":""}`} style={{background:c}} onClick={()=>change("color",c)}/>)}</div></fieldset></div>}
    {error && <p role="alert" className="app-notice">{error}</p>}
    <div className="flex gap-2 justify-end"><button type="button" className="btn-secondary" disabled={submitting} onClick={onCancel}>Cancel</button><button className="btn-primary flex-1 sm:flex-none" disabled={!form.name.trim()||submitting}>{submitting?"Saving…":initial?"Save changes":"Create habit"}</button></div>
  </form>;
}
