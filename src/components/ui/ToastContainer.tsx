import { CheckCircle2, Info, AlertTriangle, X } from 'lucide-react';
import { useApp } from '../../context/AppContext';

export function ToastContainer() {
  const { toasts, dismissToast } = useApp();
  if (toasts.length === 0) return null;

  return (
    <div
      className="fixed top-16 md:top-20 right-4 z-50 flex flex-col gap-2 w-[calc(100vw-2rem)] max-w-sm pointer-events-none"
      aria-live="polite"
    >
      {toasts.map((t) => {
        const icon =
          t.tone === 'success' ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
          ) : t.tone === 'warning' ? (
            <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
          ) : (
            <Info className="w-4 h-4 text-violet-300 shrink-0 mt-0.5" />
          );

        const border =
          t.tone === 'success'
            ? 'border-emerald-500/40'
            : t.tone === 'warning'
              ? 'border-amber-500/40'
              : 'border-violet-500/40';

        return (
          <div
            key={t.id}
            className={`pointer-events-auto flex items-start gap-2.5 rounded-xl bg-[#111936]/95 backdrop-blur-md border ${border} px-4 py-3 text-sm text-slate-100 shadow-2xl animate-view-in`}
          >
            {icon}
            <p className="flex-1 leading-snug">{t.text}</p>
            <button
              type="button"
              onClick={() => dismissToast(t.id)}
              className="text-slate-400 hover:text-white p-0.5 -m-0.5"
              aria-label="बंद करें"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
