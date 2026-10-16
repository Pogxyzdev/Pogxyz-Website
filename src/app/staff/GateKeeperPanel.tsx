'use client';

import { useMemo, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'motion/react';
import type { Locale } from '@/lib/i18n';
import { toast } from '@/components/Toaster';
import { IconShieldCheck } from '@/components/icons';
import { createGateCredential, revokeGateCredentialAction } from './gate-actions';

// Sekce „Vrátný" — generování přístupů (ID + heslo) pro ověřování na testovacím serveru.

export type GateCredentialView = { id: string; name: string; roles: string[]; createdAt: number; createdBy: string };
export type GateRoleView = { id: string; name: string; color: number; position: number };

const T = {
  cs: {
    title: 'Vrátný testovacího serveru',
    sub: 'Po připojení dostane člen do DM zprávu s tlačítkem. Do 5 minut musí zadat ID a heslo — jinak ho bot vyhodí. Správné údaje ho pustí dál a přidělí bonusové role.',
    unavailable: 'Databáze přístupů je právě nedostupná — vytváření a odebírání je dočasně vypnuté. Zkus obnovit stránku za chvíli.',
    newTitle: 'Nový přístup',
    namePh: 'Jméno nebo poznámka (pro koho je přístup)',
    rolesTitle: 'Bonusové role',
    rolesEmpty: 'Vrátný bot ještě nezveřejnil seznam rolí — můžeš zadat ID rolí ručně.',
    rolesError: 'Seznam rolí se nepodařilo načíst — zkontroluj připojení k databázi a zkus obnovit stránku.',
    addRole: 'Přidat ID role',
    create: '🔑 Vytvořit přístup',
    working: 'Pracuji…',
    createdTitle: 'Přístup vytvořen',
    createdNote: 'Heslo se zobrazuje jen tady a jen jednou — zkopíruj si ho a předej mimo Discord server.',
    idLabel: 'ID', passLabel: 'Heslo', copy: 'Kopírovat',
    listTitle: 'Vydané přístupy', listEmpty: 'Zatím žádné přístupy.',
    revoke: 'Odebrat', confirmRevoke: 'Opravdu odebrat tento přístup? Dotyčný si s ním už neověří.',
    rolesCount: (n: number) => `${n} ${n === 1 ? 'role' : 'rolí'}`,
    created: 'Vytvořeno', hide: 'Skrýt',
  },
  en: {
    title: 'Test server gatekeeper',
    sub: 'After joining, the member gets a DM with a button. Within 5 minutes they must enter the ID and password — otherwise the bot kicks them. Valid credentials let them in and grant bonus roles.',
    newTitle: 'New access',
    namePh: 'Name or note (who the access is for)',
    rolesTitle: 'Bonus roles',
    rolesEmpty: 'The gatekeeper bot has not published its role list yet — you can enter role IDs manually.',
    rolesError: 'The role list could not be loaded — check the database connection and refresh the page.',
    addRole: 'Add role ID',
    create: '🔑 Create access',
    working: 'Working…',
    createdTitle: 'Access created',
    unavailable: 'The credential database is currently unavailable — creating and revoking is temporarily disabled. Try refreshing in a moment.',
    createdNote: 'The password is shown only here and only once — copy it and hand it over outside the Discord server.',
    idLabel: 'ID', passLabel: 'Password', copy: 'Copy',
    listTitle: 'Issued accesses', listEmpty: 'No credentials yet.',
    revoke: 'Revoke', confirmRevoke: 'Really revoke this credential? It can no longer be used to verify.',
    rolesCount: (n: number) => `${n} ${n === 1 ? 'role' : 'roles'}`,
    created: 'Created', hide: 'Hide',
  },
} as const;

const roleColor = (c: number) => '#' + c.toString(16).padStart(6, '0');

function CopyBtn({ value, label }: { value: string; label: string }) {
  return (
    <button
      type="button"
      onClick={() => navigator.clipboard.writeText(value).then(() => toast.success(label === 'Kopírovat' ? 'Zkopírováno.' : 'Copied.'), () => toast.error('Kopírování selhalo.'))}
      className="rounded-lg px-2.5 py-1 text-xs text-slate-400 transition-colors hover:bg-white/10 hover:text-white"
    >
      ⧉ {label}
    </button>
  );
}

export function GateKeeperPanel({ lang, credentials, roles, unavailable = false, rolesUnavailable = false }: { lang: Locale; credentials: GateCredentialView[]; roles: GateRoleView[]; unavailable?: boolean; rolesUnavailable?: boolean }) {
  const t = T[lang];
  const router = useRouter();
  const [name, setName] = useState('');
  const [selected, setSelected] = useState<string[]>([]);
  const [manual, setManual] = useState('');
  const [manualIds, setManualIds] = useState<GateRoleView[]>([]);
  const [created, setCreated] = useState<{ id: string; password: string } | null>(null);
  const [pending, startTransition] = useTransition();

  const roleChips = useMemo(() => {
    // Publikované role + ručně přidané ID (bez duplicit), seřazené dle pozice.
    const map = new Map<string, GateRoleView>();
    for (const r of [...roles, ...manualIds]) map.set(r.id, r);
    return [...map.values()].sort((a, b) => b.position - a.position);
  }, [roles, manualIds]);

  const toggleRole = (id: string) =>
    setSelected((prev) => (prev.includes(id) ? prev.filter((r) => r !== id) : [...prev, id]));

  const addManualRole = () => {
    const id = manual.trim();
    if (!/^\d{17,20}$/.test(id)) { toast.error(lang === 'cs' ? 'ID role je 17–20 číslic.' : 'Role ID is 17–20 digits.'); return; }
    if (roleChips.some((r) => r.id === id)) { setManual(''); return; }
    setManualIds((prev) => [...prev, { id, name: id, color: 0, position: 0 }]);
    setManual('');
  };

  const submit = () =>
    startTransition(async () => {
      const r = await createGateCredential({ name: name.trim(), roles: selected });
      if (r.ok && r.id && r.password) {
        setCreated({ id: r.id, password: r.password });
        setName(''); setSelected([]);
        router.refresh();
      }
      r.ok ? toast.success(r.message) : toast.error(r.message);
    });

  const revoke = (id: string) =>
    startTransition(async () => {
      const r = await revokeGateCredentialAction({ id });
      if (r.ok && created?.id === id) setCreated(null);
      r.ok ? toast.success(r.message) : toast.error(r.message);
      if (r.ok) router.refresh();
    });

  const inputCls = 'rounded-xl border border-white/10 bg-ink-800 px-3.5 py-2.5 text-sm text-slate-200 outline-none transition-colors focus:border-brand-400/60 focus:ring-2 focus:ring-brand-400/25';

  return (
    <div className="space-y-6">
      <motion.section initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="card">
        <h2 className="flex items-center gap-2 text-lg font-semibold text-white">
          <IconShieldCheck width={20} height={20} className="text-emerald-400" />
          {t.title}
        </h2>
        <p className="mt-1 text-xs text-slate-500">{t.sub}</p>

        {unavailable && (
          <p className="mt-4 rounded-xl border border-amber-400/30 bg-amber-500/10 px-3.5 py-2.5 text-xs text-amber-200">⚠️ {t.unavailable}</p>
        )}

        <AnimatePresence>
          {created && (
            <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="mt-4 rounded-2xl border border-emerald-400/30 bg-emerald-500/[0.07] p-4">
              <div className="flex items-center justify-between gap-2">
                <div className="text-sm font-semibold text-emerald-300">✅ {t.createdTitle}</div>
                <button type="button" onClick={() => setCreated(null)} className="rounded-lg px-2.5 py-1 text-xs text-slate-400 transition-colors hover:bg-white/10 hover:text-white">✕ {t.hide}</button>
              </div>
              <div className="mt-3 grid gap-2 sm:grid-cols-2">
                <div className="rounded-xl border border-white/10 bg-ink-950/70 px-3.5 py-2.5">
                  <div className="text-[11px] uppercase tracking-wider text-slate-500">{t.idLabel}</div>
                  <div className="mt-0.5 flex items-center justify-between gap-2">
                    <code className="font-mono text-sm text-white">{created.id}</code>
                    <CopyBtn value={created.id} label={t.copy} />
                  </div>
                </div>
                <div className="rounded-xl border border-white/10 bg-ink-950/70 px-3.5 py-2.5">
                  <div className="text-[11px] uppercase tracking-wider text-slate-500">{t.passLabel}</div>
                  <div className="mt-0.5 flex items-center justify-between gap-2">
                    <code className="break-all font-mono text-sm text-white">{created.password}</code>
                    <CopyBtn value={created.password} label={t.copy} />
                  </div>
                </div>
              </div>
              <p className="mt-3 text-xs text-amber-300/90">⚠️ {t.createdNote}</p>
            </motion.div>
          )}
        </AnimatePresence>

        <div className="mt-4 grid gap-4 sm:max-w-2xl">
          <div>
            <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">{t.newTitle}</div>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={60}
              placeholder={t.namePh}
              className={`mt-2 w-full ${inputCls}`}
            />
          </div>
          <div>
            <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">{t.rolesTitle}</div>
            {roleChips.length === 0 && rolesUnavailable && (
              <p className="mt-2 text-xs text-amber-300/90">⚠️ {t.rolesError}</p>
            )}
            {roleChips.length === 0 && !rolesUnavailable && <p className="mt-2 text-xs text-slate-500">{t.rolesEmpty}</p>}
            {roleChips.length > 0 && (
              <div className="mt-2 flex flex-wrap gap-2">
                {roleChips.map((r) => {
                  const on = selected.includes(r.id);
                  return (
                    <button
                      key={r.id}
                      type="button"
                      onClick={() => toggleRole(r.id)}
                      aria-pressed={on}
                      className={`inline-flex cursor-pointer items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${
                        on ? 'border-emerald-400/40 bg-emerald-500/15 text-emerald-200' : 'border-white/10 bg-white/[0.03] text-slate-300 hover:border-white/20'
                      }`}
                    >
                      <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: r.color ? roleColor(r.color) : '#64748b' }} aria-hidden />
                      {r.name}
                    </button>
                  );
                })}
              </div>
            )}
            <div className="mt-3 flex flex-wrap gap-2">
              <input
                value={manual}
                onChange={(e) => setManual(e.target.value)}
                pattern="\d{17,20}"
                placeholder={lang === 'cs' ? 'ID role (17–20 číslic)' : 'Role ID (17–20 digits)'}
                className={`w-64 ${inputCls} font-mono`}
              />
              <button type="button" onClick={addManualRole} className="btn-ghost !px-3 !py-1.5 text-sm">+ {t.addRole}</button>
            </div>
          </div>
          <div>
            <button type="button" onClick={submit} disabled={pending || !name.trim() || unavailable} className="btn-primary disabled:opacity-50">
              {pending ? t.working : t.create}
            </button>
          </div>
        </div>
      </motion.section>

      <motion.section initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.18 }} className="card">
        <h2 className="flex items-center gap-2 text-lg font-semibold text-white">
          {t.listTitle}
          <span className="rounded-full bg-brand-500/15 px-2 py-0.5 text-xs text-brand-200 ring-1 ring-brand-400/20">{credentials.length}</span>
        </h2>
        {credentials.length === 0 ? (
          <p className="mt-4 text-sm text-slate-500">{t.listEmpty}</p>
        ) : (
          <ul className="mt-4 space-y-2">
            <AnimatePresence>
              {credentials.map((c) => (
                <motion.li
                  key={c.id}
                  initial={{ opacity: 0, x: -8 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 8 }}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-white/[0.03] px-4 py-2.5"
                >
                  <div className="min-w-0">
                    <div className="truncate text-sm font-medium text-white">
                      <code className="font-mono text-brand-200">{c.id}</code>
                      <span className="ml-2 text-slate-400">{c.name}</span>
                    </div>
                    <div className="mt-0.5 text-[11px] text-slate-500">
                      {t.rolesCount(c.roles.length)} · {t.created} {new Date(c.createdAt).toLocaleString(lang === 'cs' ? 'cs-CZ' : 'en-GB')}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => { if (window.confirm(t.confirmRevoke)) revoke(c.id); }}
                    disabled={pending || unavailable}
                    className="rounded-lg px-2.5 py-1 text-xs text-red-300 transition-colors hover:bg-red-500/10 hover:text-red-200 disabled:opacity-50"
                  >
                    ✕ {t.revoke}
                  </button>
                </motion.li>
              ))}
            </AnimatePresence>
          </ul>
        )}
      </motion.section>
    </div>
  );
}
