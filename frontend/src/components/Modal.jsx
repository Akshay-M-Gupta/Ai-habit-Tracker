import { useEffect, useId, useRef } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";

export default function Modal({ open, onClose, title, children, maxWidth = "max-w-lg" }) {
  const dialogRef = useRef(null);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  const headingId = useId();
  useEffect(() => {
    if (!open) return;
    const previous = document.activeElement;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const frame = requestAnimationFrame(() => {
      const dialog = dialogRef.current;
      if (dialog && !dialog.contains(document.activeElement)) dialog.querySelector("input:not([type=checkbox]),textarea,select,button")?.focus();
    });
    function keydown(e) {
      const dialog = dialogRef.current;
      if (e.key === "Escape") closeRef.current();
      if (e.key !== "Tab" || !dialog) return;
      const focusable = [...dialog.querySelectorAll("button:not(:disabled),input:not(:disabled),textarea:not(:disabled),select:not(:disabled),a[href],[tabindex='0']")].filter(el=>el.getClientRects().length);
      const first=focusable[0], last=focusable.at(-1);
      if (!first) return;
      if (e.shiftKey && (document.activeElement===first || !dialog.contains(document.activeElement))) { e.preventDefault();last.focus(); }
      else if (!e.shiftKey && (document.activeElement===last || !dialog.contains(document.activeElement))) { e.preventDefault();first.focus(); }
    }
    document.addEventListener("keydown",keydown);
    return () => { cancelAnimationFrame(frame); document.removeEventListener("keydown",keydown); document.body.style.overflow=previousOverflow; previous?.focus?.(); };
  },[open]);
  if (!open) return null;
  return createPortal(<div className="fixed inset-0 z-[80] flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/45 animate-fade-in" onClick={onClose}>
    <section ref={dialogRef} role="dialog" aria-modal="true" aria-labelledby={headingId} className={`${maxWidth} w-full max-h-[92dvh] glass-strong rounded-t-2xl sm:rounded-2xl shadow-2xl flex flex-col overflow-hidden`} onClick={e=>e.stopPropagation()}>
      <div className="flex items-center justify-between px-5 sm:px-6 pt-4 pb-3 shrink-0 border-b divider"><h3 id={headingId} className="text-xl font-bold">{title}</h3><button type="button" aria-label="Close dialog" className="btn-ghost px-3" onClick={onClose}><X size={20}/></button></div>
      <div className="p-5 sm:p-6 overflow-y-auto flex-1 min-h-0">{children}</div>
    </section>
  </div>,document.body);
}
