import { CheckCircle2, Info, XCircle } from 'lucide-react';

export interface ToastItem {
  id: number;
  message: string;
  type: 'success' | 'error' | 'info';
}

export function ToastContainer({ toasts }: { toasts: ToastItem[] }) {
  if (toasts.length === 0) return null;

  return (
    <div className="fixed right-4 top-4 z-50 flex flex-col gap-2 no-print">
      {toasts.map((t) => {
        const cls =
          t.type === 'error'
            ? 'border-red-600 bg-red-700 text-white'
            : t.type === 'info'
              ? 'border-amber-600 bg-amber-700 text-white'
              : 'border-emerald-800 bg-[#042f24] text-white';
        const Icon =
          t.type === 'error' ? XCircle : t.type === 'info' ? Info : CheckCircle2;
        return (
          <div
            key={t.id}
            className={`flex items-center gap-2.5 rounded-xl border px-4 py-3 text-sm font-medium shadow-lg transition-all ${cls}`}
          >
            <Icon className="h-4 w-4 shrink-0" />
            <span>{t.message}</span>
          </div>
        );
      })}
    </div>
  );
}
