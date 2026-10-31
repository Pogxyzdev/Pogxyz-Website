'use client';
import { ResourceSelect } from '@/components/ResourceSelect';
import { useState, useTransition, type ReactNode } from 'react';
import { saveShieldAction, purgeShieldAction, type FeatureResult } from './shield-actions';
import { Section, SettingRow, SwitchRow, NumInput, ChipMultiSelect, SaveBar, StatusPill, Segmented, Toggle } from './FeatureControls';
import { BarChart } from '@/components/Charts';
import { IconShield, IconSparkles, IconUsers, IconAlert, IconLock, IconChart, IconCheck } from '@/components/icons';
import { toast } from '@/components/Toaster';
import type { AiShieldConfig as SConfig, ShieldCategory, ShieldIncident } from '@/lib/redis';
import type { Locale } from '@/lib/i18n';

const CATS: ShieldCategory[] = ['threat', 'harassment', 'hate', 'sexual', 'doxxing', 'scam', 'self_harm'];
const DEFAULTS: SConfig = {
  enabled: false,
  consent: null,
  sensitivity: 'balanced',
  categories: {
    threat: { enabled: true, action: 'timeout' }, harassment: { enabled: true, action: 'delete' }, hate: { enabled: true, action: 'delete' },
    self_harm: { enabled: true, action: 'care' }, sexual: { enabled: true, action: 'delete' }, doxxing: { enabled: true, action: 'delete' }, scam: { enabled: true, action: 'timeout' },
  },
  timeoutMinutes: 10, alertChannelId: null, alertRoleId: null, notifyUser: true, allowAppeals: true, careMode: true, deescalation: true,
  exemptRoleIds: [], exemptChannelIds: [], retentionDays: 30, dailyLimit: 300,
};

const CAT_META: Record<ShieldCategory | 'spam' | 'none', { emoji: string; cs: string; en: string; descCs: string; descEn: string }> = {
  threat: { emoji: '⚠️', cs: 'Výhrůžky', en: 'Threats', descCs: 'Skutečné výhrůžky násilím, „vím, kde bydlíš“. Herní hecování AI pozná.', descEn: 'Real threats of violence, “I know where you live”. Game banter is recognised.' },
  harassment: { emoji: '🗯️', cs: 'Šikana a urážky', en: 'Harassment', descCs: 'Cílené ponižování a urážky; nabádání k sebepoškození.', descEn: 'Targeted humiliation and insults; encouraging self-harm.' },
  hate: { emoji: '⛔', cs: 'Nenávistné projevy', en: 'Hate speech', descCs: 'Útoky kvůli původu, víře, pohlaví, orientaci nebo postižení.', descEn: 'Attacks over origin, religion, gender, orientation or disability.' },
  sexual: { emoji: '🔞', cs: 'Sexuální obsah', en: 'Sexual content', descCs: 'Sexuální obsah a žádosti; vše s nezletilými = nejvyšší závažnost.', descEn: 'Sexual content and requests; anything involving minors = top severity.' },
  doxxing: { emoji: '🪪', cs: 'Osobní údaje', en: 'Personal data', descCs: 'Cizí adresa, telefon, rodné číslo, účet. Rodné číslo smaže bot hned.', descEn: 'Someone else’s address, phone, ID or bank details.' },
  scam: { emoji: '🎣', cs: 'Podvody a phishing', en: 'Scams & phishing', descCs: 'Falešné Nitro/Steam dárky a podvržené domény — jasné případy bez AI.', descEn: 'Fake Nitro/Steam gifts and look-alike domains — clear cases without AI.' },
  self_harm: { emoji: '💛', cs: 'Sebepoškozování', en: 'Self-harm', descCs: 'Člověk v krizi. Bot netrestá — pošle kontakty na pomoc a diskrétně upozorní tým.', descEn: 'A person in crisis. No punishment — the bot shares help resources and quietly alerts the team.' },
  spam: { emoji: '📢', cs: 'Spam', en: 'Spam', descCs: '', descEn: '' },
  none: { emoji: '✅', cs: 'Bez problému', en: 'No issue', descCs: '', descEn: '' },
};

const T = {
  cs: {
    title: 'Pogxyz Shield', sub: 'AI ochrana chatu, která rozumí kontextu. Pozná skutečnou výhrůžku od herního hecování, chytí podvody i šikanu — a člověka v krizi nepotrestá, ale pomůže mu.',
    stepsTitle: 'Jak Shield funguje',
    steps: [
      ['Lokální engine', 'Každou zprávu projde zdarma a okamžitě. Rozpozná i obcházení typu „z4b1ju“ nebo „z a b i j u“.'],
      ['AI posouzení', 'Jen podezřelé zprávy posoudí Claude spolu s pár předchozími zprávami. Bez jmen a Discord ID.'],
      ['Zásah a kontrola týmem', 'Podle tvého nastavení smaže, ztlumí nebo jen upozorní. Nikdy nebanuje; tým hodnotí a uživatel se může odvolat.'],
    ],
    master: 'Shield zapnutý', masterHint: 'Běží nad zprávami, které prošly klasickým automodem.',
    consentTitle: 'Souhlas se zpracováním (GDPR)',
    consentText: 'Rozumím, že text podezřelých zpráv a několika předchozích zpráv v kanálu (bez jmen a Discord ID) se posílá ke zpracování společnosti Anthropic (AI Claude) a že zachycené případy se ukládají po zvolenou dobu. Členy serveru o tom informuji (např. v pravidlech nebo příkazem /shield info).',
    consentGiven: 'Souhlas udělen', consentBy: 'kým', consentAt: 'kdy',
    sensitivity: 'Citlivost', sensitivitySub: 'Jak snadno pošle lokální engine zprávu k posouzení AI.',
    sens: { relaxed: 'Uvolněná', balanced: 'Vyvážená', strict: 'Přísná' },
    sensHint: { relaxed: 'Jen výrazné signály. Nejméně AI kontrol, vhodné pro dospělé komunity se drsnějším humorem.', balanced: 'Doporučeno. Cílené urážky, výhrůžky, nenávist, podvody.', strict: 'I mírnější signály. Pro dětské a vzdělávací servery.' },
    cats: 'Co hlídat a jak zasáhnout', catsSub: 'Akce se použije, jen když si je AI jistá. Nejisté případy vždy jen upozorní tým.',
    act: { log: 'Jen záznam', delete: 'Smazat', timeout: 'Smazat + timeout', care: 'Režim péče' },
    measures: 'Zásahy a komunikace', measuresSub: 'Kdo se co dozví a jak dlouho trvá timeout.',
    alert: 'Kanál pro upozornění týmu', alertHint: 'Sem chodí každý zásah s tlačítky Správně / Falešný poplach.', pick: '— vyber kanál —',
    role: 'Role k označení u vážných případů', roleHint: 'Ping jen u závažnosti 3 a u člověka v krizi.', noRole: '— nikoho —',
    timeout: 'Délka timeoutu', notify: 'Vysvětlit uživateli (DM)', notifyHint: 'Uživatel dostane důvod zásahu — transparentnost snižuje konflikty.',
    appeals: 'Možnost odvolání', appealsHint: 'Tlačítko v DM pošle odvolání týmu k posouzení.',
    care: 'Režim péče', careHint: 'Při signálech sebepoškozování bot pošle kontakty na krizové linky (116 123, 116 111) a upozorní tým.',
    deesc: 'Zklidňování konverzace', deescHint: 'Při více incidentech v kanálu za krátkou dobu bot napíše klidnou výzvu a zapne slowmode na 5 minut.',
    exempt: 'Výjimky', exemptSub: 'Tým s oprávněním Spravovat zprávy je vyňatý vždy.', exRoles: 'Vyňaté role', exChannels: 'Vyňaté kanály',
    privacy: 'Soukromí a limity', privacySub: 'Kolik dat se drží a kolik AI kontrol je denně k dispozici.',
    retention: 'Doba uchování případů', retentionHint: 'Potom se úryvky automaticky smažou. Statistiky (jen počty) 35 dní.', days: 'dní',
    limit: 'Denní limit AI kontrol', limitHint: 'Po vyčerpání běží jen lokální engine — nic neunikne, jen se méně rozhoduje automaticky.',
    purge: 'Smazat všechna data Shieldu', purgeConfirm: 'Opravdu smazat všechny uložené případy a statistiky Shieldu na tomto serveru? Nelze vrátit.',
    overview: 'Přehled', overviewSub: 'Posledních 14 dní.',
    kActions: 'Zásahy', kToday: 'AI kontrol dnes', kAccuracy: 'Přesnost dle týmu', kAppeals: 'Odvolání',
    recent: 'Poslední případy', recentSub: 'Úryvky jsou skryté — kliknutím je zobrazíš.', empty: 'Zatím žádné případy', emptyHint: 'Až Shield něco zachytí, uvidíš to tady i v kanálu pro upozornění.',
    reveal: 'Zobrazit', src: { ai: 'AI', local: 'Lokální' }, fb: { ok: 'Potvrzeno', fp: 'Falešný poplach' }, appealed: 'Odvoláno',
    actions: { log: 'Záznam', delete: 'Smazáno', timeout: 'Timeout', care: 'Péče', review: 'Ke kontrole', none: '—' },
    save: 'Uložit Shield', saving: 'Ukládám…', on: 'Aktivní', off: 'Vypnuto', min: 'min',
  },
  en: {
    title: 'Pogxyz Shield', sub: 'AI chat protection that understands context. It tells a real threat from game banter, catches scams and harassment — and helps a person in crisis instead of punishing them.',
    stepsTitle: 'How Shield works',
    steps: [
      ['Local engine', 'Checks every message for free, instantly. Sees through tricks like “k1ll” or “k i l l”.'],
      ['AI review', 'Only suspicious messages are assessed by Claude with a few earlier messages. No names or Discord IDs.'],
      ['Action & team review', 'Deletes, times out or just alerts — per your settings. Never bans; the team reviews and users can appeal.'],
    ],
    master: 'Shield enabled', masterHint: 'Runs on messages that passed the classic automod.',
    consentTitle: 'Processing consent (GDPR)',
    consentText: 'I understand that the text of suspicious messages and a few earlier messages in the channel (without names or Discord IDs) is sent for processing to Anthropic (Claude AI), and that flagged cases are stored for the chosen period. I will inform server members (e.g. in the rules or via /shield info).',
    consentGiven: 'Consent given', consentBy: 'by', consentAt: 'on',
    sensitivity: 'Sensitivity', sensitivitySub: 'How readily the local engine sends a message to the AI.',
    sens: { relaxed: 'Relaxed', balanced: 'Balanced', strict: 'Strict' },
    sensHint: { relaxed: 'Strong signals only. Fewest AI checks, for adult communities with rougher humour.', balanced: 'Recommended. Targeted insults, threats, hate, scams.', strict: 'Milder signals too. For kids’ and education servers.' },
    cats: 'What to watch and how to act', catsSub: 'The action applies only when the AI is confident. Uncertain cases only alert the team.',
    act: { log: 'Log only', delete: 'Delete', timeout: 'Delete + timeout', care: 'Care mode' },
    measures: 'Actions & communication', measuresSub: 'Who gets told what, and how long a timeout lasts.',
    alert: 'Team alert channel', alertHint: 'Every action lands here with Correct / False positive buttons.', pick: '— pick a channel —',
    role: 'Role to ping for serious cases', roleHint: 'Ping only for severity 3 and for a person in crisis.', noRole: '— nobody —',
    timeout: 'Timeout length', notify: 'Explain to the user (DM)', notifyHint: 'The user receives the reason — transparency reduces conflict.',
    appeals: 'Allow appeals', appealsHint: 'A DM button sends the appeal to the team for review.',
    care: 'Care mode', careHint: 'On self-harm signals the bot shares crisis-line resources and alerts the team.',
    deesc: 'Calm the conversation', deescHint: 'After several incidents in a channel the bot posts a calm reminder and enables slowmode for 5 minutes.',
    exempt: 'Exemptions', exemptSub: 'Staff with Manage Messages are always exempt.', exRoles: 'Exempt roles', exChannels: 'Exempt channels',
    privacy: 'Privacy & limits', privacySub: 'How much data is kept and how many AI checks are available per day.',
    retention: 'Case retention', retentionHint: 'Excerpts are deleted automatically afterwards. Statistics (counts only) for 35 days.', days: 'days',
    limit: 'Daily AI check limit', limitHint: 'Once used up, only the local engine runs — nothing slips through, fewer automatic decisions.',
    purge: 'Delete all Shield data', purgeConfirm: 'Really delete all stored Shield cases and statistics on this server? This cannot be undone.',
    overview: 'Overview', overviewSub: 'Last 14 days.',
    kActions: 'Actions', kToday: 'AI checks today', kAccuracy: 'Team-rated accuracy', kAppeals: 'Appeals',
    recent: 'Recent cases', recentSub: 'Excerpts are hidden — click to reveal.', empty: 'No cases yet', emptyHint: 'When Shield catches something, it shows up here and in the alert channel.',
    reveal: 'Reveal', src: { ai: 'AI', local: 'Local' }, fb: { ok: 'Confirmed', fp: 'False positive' }, appealed: 'Appealed',
    actions: { log: 'Logged', delete: 'Deleted', timeout: 'Timeout', care: 'Care', review: 'Review', none: '—' },
    save: 'Save Shield', saving: 'Saving…', on: 'Active', off: 'Off', min: 'min',
  },
} as const;

type Overview = { days: { date: string; total: number }[]; totals: Record<string, number>; usedToday: number; incidents: ShieldIncident[] };

function Incident({ item, lang, t }: { item: ShieldIncident; lang: Locale; t: (typeof T)[Locale] }) {
  const [shown, setShown] = useState(false);
  const meta = CAT_META[item.category] ?? CAT_META.none;
  const when = new Date(item.createdAt).toLocaleString(lang === 'cs' ? 'cs-CZ' : 'en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
  return (
    <li className="shield-incident" data-severity={item.severity}>
      <span className="shield-incident-icon" aria-hidden>{meta.emoji}</span>
      <div className="min-w-0">
        <div className="shield-incident-head">
          <strong>{meta[lang]}</strong>
          <span className="shield-sev" aria-label={`${item.severity}/3`}>{[1, 2, 3].map((n) => <i key={n} data-on={item.severity >= n} />)}</span>
          <span className="shield-tag">{t.actions[item.action] ?? item.action}</span>
          <span className="shield-tag is-muted">{t.src[item.source]}</span>
          {item.feedback && <span className="shield-tag" data-tone={item.feedback}>{t.fb[item.feedback]}</span>}
          {item.appealed && <span className="shield-tag" data-tone="appeal">{t.appealed}</span>}
        </div>
        <p className="shield-incident-reason">{lang === 'cs' ? item.reasonCs : item.reasonEn}</p>
        <button type="button" className="shield-excerpt" data-shown={shown} onClick={() => setShown((v) => !v)} aria-expanded={shown}>
          <span>{item.excerpt || '—'}</span>{!shown && <em>{t.reveal}</em>}
        </button>
      </div>
      <time className="shield-incident-time">{when}</time>
    </li>
  );
}

export function AiShieldConfig({ guildId, initial, textChannels, roles, lang, overview }: {
  guildId: string;
  initial: SConfig | undefined;
  textChannels: { id: string; name: string }[];
  roles: { id: string; name: string }[];
  lang: Locale;
  overview: Overview;
}) {
  const t = T[lang];
  const merged: SConfig = { ...DEFAULTS, ...(initial ?? {}), categories: { ...DEFAULTS.categories, ...(initial?.categories ?? {}) } };
  const [cfg, setCfg] = useState<SConfig>(merged);
  const [consentGiven, setConsentGiven] = useState(!!merged.consent);
  const [status, setStatus] = useState<FeatureResult | null>(null);
  const [pending, startTransition] = useTransition();
  const [purging, startPurge] = useTransition();
  const set = (patch: Partial<SConfig>) => setCfg((c) => ({ ...c, ...patch }));
  const setCat = (cat: ShieldCategory, patch: Partial<SConfig['categories'][ShieldCategory]>) => set({ categories: { ...cfg.categories, [cat]: { ...cfg.categories[cat], ...patch } } });

  const save = () => startTransition(async () => {
    const { consent: _consent, ...rest } = cfg;
    const result = await saveShieldAction(guildId, { ...rest, consentGiven });
    if (result.ok && 'consent' in result) setCfg((c) => ({ ...c, consent: result.consent ?? null, enabled: c.enabled && !!result.consent }));
    setStatus(result);
  });
  const purge = () => {
    if (!window.confirm(t.purgeConfirm)) return;
    startPurge(async () => {
      const result = await purgeShieldAction(guildId);
      if (result.ok) toast.success(result.message); else toast.error(result.message);
    });
  };

  const tp = overview.totals.tp ?? 0;
  const fp = overview.totals.fp ?? 0;
  const accuracy = tp + fp ? `${Math.round((tp / (tp + fp)) * 100)} %` : '—';
  const consentDate = cfg.consent ? new Date(cfg.consent.at).toLocaleDateString(lang === 'cs' ? 'cs-CZ' : 'en-GB') : null;
  const stepIcons: ReactNode[] = [<IconSparkles key="1" width={18} height={18} />, <IconShield key="2" width={18} height={18} />, <IconUsers key="3" width={18} height={18} />];

  return (
    <div className="space-y-5">
      <Section icon={<IconShield width={18} height={18} />} title={t.title} description={t.sub} tone="accent"
        actions={<StatusPill on={cfg.enabled && !!cfg.consent}>{cfg.enabled && cfg.consent ? t.on : t.off}</StatusPill>}>
        <ol className="shield-steps" aria-label={t.stepsTitle}>
          {t.steps.map(([title, text], i) => (
            <li key={title}>
              <span className="shield-step-icon">{stepIcons[i]}</span>
              <div><strong><span className="shield-step-num">{i + 1}</span>{title}</strong><p>{text}</p></div>
            </li>
          ))}
        </ol>
        <div className="shield-consent" data-given={consentGiven}>
          <div className="shield-consent-head"><IconLock width={16} height={16} aria-hidden /><strong>{t.consentTitle}</strong></div>
          <label className="shield-consent-check">
            <input type="checkbox" checked={consentGiven} onChange={(e) => { setConsentGiven(e.target.checked); if (!e.target.checked) set({ enabled: false }); }} />
            <span className="shield-checkbox" aria-hidden><IconCheck width={12} height={12} /></span>
            <span>{t.consentText}</span>
          </label>
          {cfg.consent && <p className="shield-consent-meta">✓ {t.consentGiven} · {t.consentAt} {consentDate}</p>}
        </div>
        <SettingRow title={t.master} description={t.masterHint} control={<Toggle on={cfg.enabled} onChange={(v) => set({ enabled: v })} label={t.master} disabled={!consentGiven} />} />
      </Section>

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_400px]">
        <div className="space-y-5">
          <Section icon={<IconSparkles width={18} height={18} />} title={t.sensitivity} description={t.sensitivitySub}>
            <div className="mt-3 grid gap-3">
              <Segmented label={t.sensitivity} value={cfg.sensitivity} onChange={(v) => set({ sensitivity: v })}
                options={(['relaxed', 'balanced', 'strict'] as const).map((v) => ({ value: v, label: t.sens[v] }))} />
              <p className="pog-row-desc">{t.sensHint[cfg.sensitivity]}</p>
            </div>
          </Section>

          <Section icon={<IconAlert width={18} height={18} />} title={t.cats} description={t.catsSub}>
            <div className="mt-3 grid gap-2.5">
              {CATS.map((cat) => {
                const c = cfg.categories[cat];
                const meta = CAT_META[cat];
                return (
                  <div key={cat} className="setting-rule-row pog-rule shield-cat" data-enabled={c.enabled}>
                    <span className="pog-rule-icon" aria-hidden>{meta.emoji}</span>
                    <div className="min-w-0 flex-1">
                      <div className="pog-row-title">{meta[lang]}</div>
                      <div className="pog-row-desc">{lang === 'cs' ? meta.descCs : meta.descEn}</div>
                    </div>
                    {c.enabled && (cat === 'self_harm'
                      ? <Segmented label={meta[lang]} value={c.action as 'care' | 'log'} onChange={(v) => setCat(cat, { action: v })} options={[{ value: 'care', label: t.act.care }, { value: 'log', label: t.act.log }]} />
                      : <Segmented label={meta[lang]} value={c.action as 'log' | 'delete' | 'timeout'} onChange={(v) => setCat(cat, { action: v })} options={(['log', 'delete', 'timeout'] as const).map((v) => ({ value: v, label: t.act[v] }))} />)}
                    <Toggle on={c.enabled} onChange={(v) => setCat(cat, { enabled: v })} label={meta[lang]} />
                  </div>
                );
              })}
            </div>
          </Section>

          <Section icon={<IconUsers width={18} height={18} />} title={t.measures} description={t.measuresSub}>
            <SettingRow title={t.alert} description={t.alertHint} control={<ResourceSelect value={cfg.alertChannelId ?? ''} onChange={(v) => set({ alertChannelId: v || null })} options={textChannels} label={t.alert} placeholder={t.pick} prefix="#" />} />
            <SettingRow title={t.role} description={t.roleHint} control={<ResourceSelect value={cfg.alertRoleId ?? ''} onChange={(v) => set({ alertRoleId: v || null })} options={roles} label={t.role} placeholder={t.noRole} prefix="@" />} />
            <SettingRow title={t.timeout} control={<NumInput value={cfg.timeoutMinutes} onChange={(v) => set({ timeoutMinutes: v })} min={1} max={1440} step={5} suffix={t.min} label={t.timeout} />} />
            <SwitchRow title={t.notify} description={t.notifyHint} on={cfg.notifyUser} onChange={(v) => set({ notifyUser: v })} />
            <SwitchRow title={t.appeals} description={t.appealsHint} on={cfg.allowAppeals} onChange={(v) => set({ allowAppeals: v })} />
            <SwitchRow title={t.care} description={t.careHint} on={cfg.careMode} onChange={(v) => set({ careMode: v })} />
            <SwitchRow title={t.deesc} description={t.deescHint} on={cfg.deescalation} onChange={(v) => set({ deescalation: v })} />
          </Section>

          <Section icon={<IconShield width={18} height={18} />} title={t.exempt} description={t.exemptSub}>
            <SettingRow stacked title={t.exRoles}><ChipMultiSelect options={roles} selected={cfg.exemptRoleIds} onChange={(v) => set({ exemptRoleIds: v })} empty="—" prefix="@" /></SettingRow>
            <SettingRow stacked title={t.exChannels}><ChipMultiSelect options={textChannels} selected={cfg.exemptChannelIds} onChange={(v) => set({ exemptChannelIds: v })} empty="—" prefix="#" /></SettingRow>
          </Section>

          <Section icon={<IconLock width={18} height={18} />} title={t.privacy} description={t.privacySub}
            actions={<button type="button" className="btn-danger btn-sm" onClick={purge} disabled={purging}>{t.purge}</button>}>
            <SettingRow title={t.retention} description={t.retentionHint} control={
              <Segmented label={t.retention} value={String(cfg.retentionDays) as '7' | '14' | '30'} onChange={(v) => set({ retentionDays: Number(v) as 7 | 14 | 30 })}
                options={(['7', '14', '30'] as const).map((v) => ({ value: v, label: `${v} ${t.days}` }))} />
            } />
            <SettingRow title={t.limit} description={t.limitHint} control={<NumInput value={cfg.dailyLimit} onChange={(v) => set({ dailyLimit: v })} min={20} max={2000} step={20} label={t.limit} />} />
          </Section>
        </div>

        <div className="space-y-5">
          <Section icon={<IconChart width={18} height={18} />} title={t.overview} description={t.overviewSub}>
            <div className="pog-kpis mt-3">
              <div className="pog-kpi"><div className="pog-kpi-value">{overview.totals.actions ?? 0}</div><div className="pog-kpi-label">{t.kActions}</div></div>
              <div className="pog-kpi"><div className="pog-kpi-value">{overview.usedToday}<small className="shield-kpi-of">/{cfg.dailyLimit}</small></div><div className="pog-kpi-label">{t.kToday}</div></div>
              <div className="pog-kpi"><div className="pog-kpi-value">{accuracy}</div><div className="pog-kpi-label">{t.kAccuracy}</div></div>
              <div className="pog-kpi"><div className="pog-kpi-value">{overview.totals.appeals ?? 0}</div><div className="pog-kpi-label">{t.kAppeals}</div></div>
            </div>
            {overview.days.length > 0 && <div className="mt-5"><BarChart data={overview.days} lang={lang} /></div>}
            <div className="shield-breakdown">
              {CATS.filter((c) => overview.totals[c]).map((c) => <span key={c}>{CAT_META[c].emoji} {CAT_META[c][lang]} <b>{overview.totals[c]}</b></span>)}
            </div>
          </Section>

          <Section icon={<IconAlert width={18} height={18} />} title={t.recent} description={t.recentSub}>
            {overview.incidents.length === 0
              ? <div className="pog-empty"><span className="text-2xl" aria-hidden>🛡️</span><strong>{t.empty}</strong><span>{t.emptyHint}</span></div>
              : <ul className="shield-incidents">{overview.incidents.map((item) => <Incident key={item.id} item={item} lang={lang} t={t} />)}</ul>}
          </Section>
        </div>
      </div>

      <SaveBar onDiscard={(value) => { setCfg(value); setConsentGiven(!!value.consent); setStatus(null); }} value={{ ...cfg, consentGiven }} onSave={save} pending={pending} saveLabel={t.save} savingLabel={t.saving} status={status} />
    </div>
  );
}
