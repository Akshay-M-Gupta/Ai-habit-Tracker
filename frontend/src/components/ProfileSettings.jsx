import { useState } from "react";
import Modal from "./Modal.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import api from "../api/axios.js";

export default function ProfileSettings({ open, onClose }) {
  const { user, updateUser, logout } = useAuth();
  const [name, setName] = useState(user?.name || "");
  const [morning, setMorning] = useState(!!user?.morningMotivation);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  async function save(e) {
    e.preventDefault();
    if (!name.trim() || saving) return;
    setSaving(true);
    setError("");
    try {
      const res = await api.put("/auth/profile", { name: name.trim(), morningMotivation: morning });
      updateUser(res.data.user);
      onClose();
    } catch (err) {
      setError(err.response?.data?.message || "Couldn't save settings. Please retry.");
    } finally { setSaving(false); }
  }
  return <Modal open={open} onClose={onClose} title="Your settings">
    <form className="space-y-4" onSubmit={save}>
      <label className="block"><span className="label">Display name</span><input className="input" value={name} onChange={e=>setName(e.target.value)} required /></label>
      <div className="text-sm text-muted break-all">{user?.email}</div>
      <label className="flex gap-3 items-start p-4 rounded-xl border divider cursor-pointer">
        <input type="checkbox" className="mt-1 accent-brand-600 w-5 h-5 shrink-0" checked={morning} onChange={e=>setMorning(e.target.checked)} />
        <span><b className="text-sm">Morning motivation</b><span className="block text-sm text-muted">Show an optional AI message on the dashboard each morning.</span></span>
      </label>
      {error && <p role="alert" className="app-notice">{error}</p>}
      <div className="flex flex-wrap gap-2 justify-between"><button type="button" onClick={logout} className="btn-ghost text-rose-600">Log out</button><button className="btn-primary" disabled={saving || !name.trim()}>{saving ? "Saving…" : "Save changes"}</button></div>
    </form>
  </Modal>;
}
