'use client';

import { Toaster as SonnerToaster, toast as sonnerToast } from 'sonner';

/**
 * Sonner toaster v PogXyz vzhledu (Emil Kowalski je autorem Sonneru 💜).
 * Tmavý sklo-styl, fialové akcenty, jemný stín. Ovládá se přes `toast` níže.
 */
export function Toaster() {
  return (
    <SonnerToaster
      position="bottom-right"
      gap={10}
      offset={16}
      toastOptions={{
        duration: 4200,
        classNames: {
          toast:
            'group !rounded-2xl !border !border-white/10 !bg-ink-900/95 !text-slate-100 !backdrop-blur-xl !shadow-2xl !shadow-black/50',
          title: '!text-sm !font-semibold',
          description: '!text-xs !text-slate-400',
          actionButton: '!rounded-lg !bg-brand-500 !text-white',
          cancelButton: '!rounded-lg !bg-white/10 !text-slate-300',
          success: '!border-emerald-400/30',
          error: '!border-red-400/30',
          warning: '!border-amber-400/30',
          info: '!border-brand-400/30',
        },
      }}
    />
  );
}

// Sjednocené helpery — konzistentní ikony a chování napříč webem.
export const toast = {
  success: (msg: string, description?: string) => sonnerToast.success(msg, { description, icon: '✅' }),
  error: (msg: string, description?: string) => sonnerToast.error(msg, { description, icon: '❌' }),
  warning: (msg: string, description?: string) => sonnerToast.warning(msg, { description, icon: '⚠️' }),
  info: (msg: string, description?: string) => sonnerToast(msg, { description, icon: '💜' }),
  // Pro async akce: běží „Ukládám…" → výsledek. Vrací promise.
  promise: <T,>(p: Promise<T>, msgs: { loading: string; success: string; error: string }) =>
    sonnerToast.promise(p, msgs),
  raw: sonnerToast,
};
