import { Check, Flame, Pencil, Trash2, Archive } from "lucide-react";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

export default function TodayHabitCard({
  habit,
  completed,
  onToggle,
  streak = 0,
  onEdit,
  onDelete,
  onArchive,
  busy = false,
}) {
  const [menu, setMenu] = useState(false);
  const [pos, setPos] = useState({ top: 0, left: 0 });
  const triggerRef = useRef(null);
  const menuWidth = 160; // matches w-40
  const menuHeight = 132; // approx for 3 items

  useLayoutEffect(() => {
    if (!menu || !triggerRef.current) return;
    const rect = triggerRef.current.getBoundingClientRect();
    const flipUp = rect.bottom + menuHeight + 8 > window.innerHeight;
    setPos({
      top: flipUp ? rect.top - menuHeight - 4 : rect.bottom + 4,
      left: Math.max(8, rect.right - menuWidth),
    });
  }, [menu]);

  useEffect(() => {
    if (!menu) return;
    const close = () => setMenu(false);
    window.addEventListener("scroll", close, true);
    window.addEventListener("resize", close);
    return () => {
      window.removeEventListener("scroll", close, true);
      window.removeEventListener("resize", close);
    };
  }, [menu]);

  return (
    <div
      className={`habit-row ${completed ? "is-complete" : ""}`}
    >
      <div
        className="w-11 h-11 rounded-xl flex items-center justify-center text-xl shrink-0"
        style={{ background: `${habit.color}26`, color: habit.color }}
      >
        {habit.icon}
      </div>

      <div className="flex-1 min-w-0">
        <div className="min-w-0">
          <div className="font-semibold break-words">{habit.name}</div>
          <div className="flex flex-wrap items-center gap-2 text-xs text-muted"><span>{habit.category}</span><span>·</span><span>{habit.frequency === "weekly" ? `${habit.targetDays} days/week` : "Daily"}</span><span className="inline-flex sm:hidden items-center gap-1"><Flame size={12}/>{streak}d</span></div>
        </div>
        {habit.description && (
          <div className="text-sm text-muted truncate mt-0.5">
            {habit.description}
          </div>
        )}
      </div>

      <div className="hidden sm:flex items-center gap-1 text-sm text-soft">
        <Flame
          size={16}
          className={streak > 0 ? "text-orange-500" : "text-faint"}
        />
        <span className="font-medium">{streak}</span>
      </div>

      <div className="relative">
        <button
          ref={triggerRef}
          className="btn-ghost p-2"
          onClick={() => setMenu((m) => !m)}
          aria-label={`Options for ${habit.name}`} aria-expanded={menu}
        >
          <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
            <circle cx="3" cy="8" r="1.5" />
            <circle cx="8" cy="8" r="1.5" />
            <circle cx="13" cy="8" r="1.5" />
          </svg>
        </button>

        {menu &&
          createPortal(
            <>
              <div
                className="fixed inset-0 z-[100]"
                onClick={() => setMenu(false)}
              />
              <div
                className="fixed z-[110] glass-strong rounded-xl py-1 w-40 shadow-xl animate-fade-in"
                style={{ top: pos.top, left: pos.left }}
              >
                <button
                  className="w-full flex items-center gap-2 px-3 py-2 text-sm text-soft hover:bg-[var(--surface-hover)]"
                  onClick={() => {
                    setMenu(false);
                    onEdit();
                  }}
                >
                  <Pencil size={14} /> Edit
                </button>
                <button
                  className="w-full flex items-center gap-2 px-3 py-2 text-sm text-soft hover:bg-[var(--surface-hover)]"
                  onClick={() => {
                    setMenu(false);
                    onArchive();
                  }}
                >
                  <Archive size={14} />
                  {habit.isArchived ? "Unarchive" : "Archive"}
                </button>
                <button
                  className="w-full flex items-center gap-2 px-3 py-2 text-sm text-rose-500 hover:bg-rose-500/10"
                  onClick={() => {
                    setMenu(false);
                    onDelete();
                  }}
                >
                  <Trash2 size={14} /> Delete
                </button>
              </div>
            </>,
            document.body
          )}
      </div>

      <button onClick={onToggle} disabled={busy} aria-pressed={completed}
        className={`habit-check ${completed?"is-complete":""}`}
        aria-label={completed?"Mark incomplete":"Mark complete"}>
        <Check size={18} strokeWidth={2.5}/>
        <span className="hidden sm:inline">{busy?"Saving…":completed?"Done":"Complete"}</span>
      </button>
    </div>
  );
}
