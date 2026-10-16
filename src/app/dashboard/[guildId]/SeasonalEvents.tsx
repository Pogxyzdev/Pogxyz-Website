'use client';

// Event creator Pogxyz — sezónní eventy ze 3 šablon (Vánoce,
// Velikonoce, Halloween). Členové píšou nastavené fráze a sbírají sezónní
// měnu, bot udržuje žebříčkový kanál. Vše plně přizpůsobitelné; dostupnost
// šablon globálně řídí staff.

import { useMemo, useState, useTransition } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Toggle, Field, NumInput, ChipMultiSelect, SaveBar } from './FeatureControls';
import { saveSeasonalEventsAction } from './events-actions';
import { EASE, SPRING } from '@/lib/motion';
import type { Locale } from '@/lib/i18n';
import type { SeasonalAvailability, SeasonalConfig, SeasonalEvent, SeasonalTemplateId, SeasonalTrigger } from '@/lib/redis';

type Chan = { id: string; name: string };

function localDate(value?:number|null){if(!value)return '';const d=new Date(value);return new Date(value-d.getTimezoneOffset()*60000).toISOString().slice(0,16);}
const uid = () => Math.random().toString(36).slice(2, 10);

// ---------------------------------------------------------------------------
//  Šablony
// ---------------------------------------------------------------------------
const TEMPLATES: Record<
  SeasonalTemplateId,
  {
    emoji: string;
    deco: string[];
    gradient: string;
    ring: string;
    chip: string;
    name: { cs: string; en: string };
    tagline: { cs: string; en: string };
    make: (lang: Locale) => Omit<SeasonalEvent, 'id'>;
  }
> = {
  xmas: {
    emoji: '🎄',
    deco: ['❄️', '🎁', '⛄', '✨'],
    gradient: 'from-red-500/25 via-emerald-500/10 to-sky-400/10',
    ring: 'ring-red-400/40',
    chip: 'bg-red-500/15 text-red-300 ring-red-400/25',
    name: { cs: 'Vánoční', en: 'Christmas' },
    tagline: { cs: 'Vločky, dárky a „Veselé Vánoce" v chatu.', en: 'Snowflakes, gifts and "Merry Christmas" in chat.' },
    make: (lang) => ({
      template: 'xmas',
      enabled: true,
      dailyCap: 250, startsAt: null, endsAt: null,
      name: lang === 'cs' ? 'Vánoční event' : 'Christmas event',
      currencyEmoji: '❄️',
      currencyName: lang === 'cs' ? 'vloček' : 'snowflakes',
      reactEmoji: '🎄',
      channelIds: [],
      triggers: [
        { id: uid(), phrase: lang === 'cs' ? 'Veselé Vánoce' : 'Merry Christmas', match: 'contains', reward: 25, rewardMin: 25, rewardMax: 25, cooldownMin: 60 },
        { id: uid(), phrase: '🎄', match: 'contains', reward: 5, rewardMin: 5, rewardMax: 5, cooldownMin: 30 },
      ],
      leaderboard: {
        channelId: null,
        title: lang === 'cs' ? '🎄 Vánoční žebříček' : '🎄 Christmas leaderboard',
        color: '#ef4444',
        style: 'festive',
        top: 10,
        showBars: true,
        updateMin: 10,
        footerText: lang === 'cs' ? 'Piš vánoční přání a sbírej vločky!' : 'Send holiday wishes and collect snowflakes!',
      },
    }),
  },
  easter: {
    emoji: '🐰',
    deco: ['🥚', '🌷', '🐣', '🌸'],
    gradient: 'from-amber-400/25 via-lime-400/10 to-pink-400/10',
    ring: 'ring-amber-400/40',
    chip: 'bg-amber-500/15 text-amber-300 ring-amber-400/25',
    name: { cs: 'Velikonoční', en: 'Easter' },
    tagline: { cs: 'Lov vajíček — kdo jich nasbírá nejvíc?', en: 'Egg hunt — who collects the most?' },
    make: (lang) => ({
      template: 'easter',
      enabled: true,
      name: lang === 'cs' ? 'Velikonoční event' : 'Easter event',
      currencyEmoji: '🥚',
      currencyName: lang === 'cs' ? 'vajíček' : 'eggs',
      reactEmoji: '🐰',
      channelIds: [],
      triggers: [
        { id: uid(), phrase: lang === 'cs' ? 'Veselé Velikonoce' : 'Happy Easter', match: 'contains', reward: 20, rewardMin: 20, rewardMax: 20, cooldownMin: 60 },
        { id: uid(), phrase: '🥚', match: 'contains', reward: 5, rewardMin: 5, rewardMax: 5, cooldownMin: 30 },
      ],
      leaderboard: {
        channelId: null,
        title: lang === 'cs' ? '🐰 Velikonoční žebříček' : '🐰 Easter leaderboard',
        color: '#f59e0b',
        style: 'festive',
        top: 10,
        showBars: true,
        updateMin: 10,
        footerText: lang === 'cs' ? 'Sbírej vajíčka v chatu!' : 'Collect eggs in chat!',
      },
    }),
  },
  halloween: {
    emoji: '🎃',
    deco: ['👻', '🦇', '🕸️', '🍬'],
    gradient: 'from-orange-500/25 via-purple-500/15 to-ink-800/40',
    ring: 'ring-orange-400/40',
    chip: 'bg-orange-500/15 text-orange-300 ring-orange-400/25',
    name: { cs: 'Halloweenský', en: 'Halloween' },
    tagline: { cs: '„Trick or treat!" — sladkosti za strašení v chatu.', en: '"Trick or treat!" — candy for spooking the chat.' },
    make: (lang) => ({
      template: 'halloween',
      enabled: true,
      name: lang === 'cs' ? 'Halloween event' : 'Halloween event',
      currencyEmoji: '🍬',
      currencyName: lang === 'cs' ? 'sladkostí' : 'candies',
      reactEmoji: '🎃',
      channelIds: [],
      triggers: [
        { id: uid(), phrase: 'Trick or treat', match: 'contains', reward: 25, rewardMin: 25, rewardMax: 25, cooldownMin: 60 },
        { id: uid(), phrase: '🎃', match: 'contains', reward: 5, rewardMin: 5, rewardMax: 5, cooldownMin: 30 },
      ],
      leaderboard: {
        channelId: null,
        title: lang === 'cs' ? '🎃 Halloweenský žebříček' : '🎃 Halloween leaderboard',
        color: '#f97316',
        style: 'festive',
        top: 10,
        showBars: true,
        updateMin: 10,
        footerText: lang === 'cs' ? 'Strašidelné zprávy = sladkosti!' : 'Spooky messages = candy!',
      },
    }),
  },
};

const T = {
  cs: {
    title: '🎪 Event creator',
    sub: 'Vyber šablonu, přizpůsob si fráze, měnu i žebříček — a bot se o zbytek postará. Členové píšou nastavené fráze do chatu a sbírají sezónní měnu.',
    pickTemplate: 'Vyber šablonu',
    locked: 'Sezónně vypnuto',
    lockedHint: 'Tuhle šablonu teď staff PogXyz vypnul — vrátí se, až přijde její čas. 🌙',
    use: 'Vytvořit event',
    yourEvents: 'Tvoje eventy',
    noEvents: 'Zatím žádný event — vyber si nahoře šablonu. 🎉',
    templatePaused: 'Šablona je staffem vypnutá — event teď neběží.',
    running: 'Běží',
    off: 'Vypnuto',
    general: 'Obecné',
    evName: 'Název eventu',
    currency: 'Sezónní měna',
    currencyEmoji: 'Emoji měny',
    currencyName: 'Název měny (2. pád množ. č.)',
    currencyHint: 'např. „vloček" → zobrazí se „25 ❄️ vloček"',
    reactEmoji: 'Reakce bota',
    reactHint: 'Bot ji přidá na odměněnou zprávu. Prázdné = bez reakce.',
    channels: 'Kanály eventu',
    channelsHint: 'Kde fráze fungují. Nic nevybráno = všechny kanály.',
    triggers: 'Fráze a odměny',
    triggersHint: 'Když člen napíše frázi, dostane odměnu. Cooldown brání spamu.',
    phrase: 'Fráze',
    matchContains: 'obsahuje',
    matchExact: 'přesně',
    reward: 'Odměna',
    rewardMin: 'Min',
    rewardMax: 'Max',
    rewardRandom: 'Náhodně',
    cooldown: 'Cooldown (min)',
    addTrigger: '+ Přidat frázi',
    leaderboard: 'Žebříček',
    lbChannel: 'Kanál žebříčku',
    lbChannelHint: 'Bot v něm udržuje a průběžně obnovuje jednu zprávu s žebříčkem.',
    lbNone: '— bez žebříčkového kanálu —',
    lbTitle: 'Nadpis',
    lbColor: 'Barva',
    lbStyle: 'Styl',
    styleFestive: 'Sváteční',
    styleClassic: 'Klasický',
    styleMinimal: 'Minimal',
    lbTop: 'Počet míst',
    lbBars: 'Progress bary',
    lbUpdate: 'Obnova (min)',
    lbFooter: 'Patička',
    preview: 'Živý náhled',
    delete: 'Smazat event',
    deleteConfirm: 'Opravdu smazat tenhle event? Nasbíraná měna členů se přestane zobrazovat.',
    save: 'Uložit eventy',
    saving: 'Ukládám…',
    updatedEvery: (n: number) => `obnovuje se každých ${n} min`,
  },
  en: {
    title: '🎪 Event creator',
    sub: 'Pick a template, customize phrases, currency and the leaderboard — the bot handles the rest. Members type the phrases in chat and collect seasonal currency.',
    pickTemplate: 'Pick a template',
    locked: 'Seasonally disabled',
    lockedHint: 'The PogXyz staff turned this template off for now — it will return when its season comes. 🌙',
    use: 'Create event',
    yourEvents: 'Your events',
    noEvents: 'No events yet — pick a template above. 🎉',
    templatePaused: 'Template disabled by staff — the event is paused.',
    running: 'Running',
    off: 'Off',
    general: 'General',
    evName: 'Event name',
    currency: 'Seasonal currency',
    currencyEmoji: 'Currency emoji',
    currencyName: 'Currency name',
    currencyHint: 'e.g. "snowflakes" → shows as "25 ❄️ snowflakes"',
    reactEmoji: 'Bot reaction',
    reactHint: 'Added to rewarded messages. Empty = no reaction.',
    channels: 'Event channels',
    channelsHint: 'Where phrases work. Nothing selected = all channels.',
    triggers: 'Phrases & rewards',
    triggersHint: 'When a member types the phrase, they get the reward. Cooldown prevents spam.',
    phrase: 'Phrase',
    matchContains: 'contains',
    matchExact: 'exact',
    reward: 'Reward',
    rewardMin: 'Min',
    rewardMax: 'Max',
    rewardRandom: 'Random',
    cooldown: 'Cooldown (min)',
    addTrigger: '+ Add phrase',
    leaderboard: 'Leaderboard',
    lbChannel: 'Leaderboard channel',
    lbChannelHint: 'The bot keeps a single message there and refreshes it.',
    lbNone: '— no leaderboard channel —',
    lbTitle: 'Title',
    lbColor: 'Color',
    lbStyle: 'Style',
    styleFestive: 'Festive',
    styleClassic: 'Classic',
    styleMinimal: 'Minimal',
    lbTop: 'Places shown',
    lbBars: 'Progress bars',
    lbUpdate: 'Refresh (min)',
    lbFooter: 'Footer',
    preview: 'Live preview',
    delete: 'Delete event',
    deleteConfirm: 'Really delete this event? Members\' collected currency will stop being displayed.',
    save: 'Save events',
    saving: 'Saving…',
    updatedEvery: (n: number) => `refreshes every ${n} min`,
  },
} as const;

// ---------------------------------------------------------------------------
//  Živý náhled žebříčku (Discord-style embed)
// ---------------------------------------------------------------------------
const SAMPLE = [
  ['Pepa', 420],
  ['Anička', 356],
  ['Kuba', 240],
  ['Terka', 180],
  ['Matěj', 95],
] as const;

function bar(score: number, max: number) {
  const filled = Math.max(1, Math.round((score / max) * 8));
  return '▰'.repeat(filled) + '▱'.repeat(8 - filled);
}

function LeaderboardPreview({ ev, lang }: { ev: SeasonalEvent; lang: Locale }) {
  const t = T[lang];
  const tpl = TEMPLATES[ev.template];
  const lb = ev.leaderboard;
  const medals = ['🥇', '🥈', '🥉'];
  const rows = SAMPLE.slice(0, Math.min(lb.top, 5));
  const max = SAMPLE[0][1];
  const decoLine = tpl.deco.join(' ｡ﾟ ');

  return (
    <div className="rounded-xl border border-white/10 bg-[#313338] p-4">
      <div className="flex items-center gap-2">
        <span className="grid h-6 w-6 place-items-center rounded-full bg-gradient-to-br from-brand-500 to-fuchsia-600 text-[10px]" aria-hidden>🎉</span>
        <span className="text-sm font-semibold text-[#f2f3f5]">Pogxyz</span>
        <span className="rounded bg-[#5865f2] px-1.5 py-px text-[9px] font-bold uppercase text-white">App</span>
      </div>
      <div className="mt-2 overflow-hidden rounded-md bg-[#2b2d31]" style={{ borderLeft: `4px solid ${lb.color}` }}>
        <div className="p-3.5">
          <motion.div key={lb.title} initial={{ opacity: 0, y: 3 }} animate={{ opacity: 1, y: 0 }} className="text-[15px] font-bold text-[#f2f3f5]">
            {lb.title}
          </motion.div>
          <div className="mt-2 space-y-1 font-mono text-[12.5px] leading-relaxed text-[#dbdee1]">
            {lb.style === 'festive' && <div className="text-[11px] opacity-80">{decoLine}</div>}
            {rows.map(([n, score], i) => (
              <motion.div key={n} initial={{ opacity: 0, x: -6 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.04 * i, ease: EASE.out }}>
                {lb.style === 'minimal' ? (
                  <span>
                    <span className="text-[#949ba4]">{i + 1}.</span> <span className="text-[#7d9beb]">@{n}</span> · {score} {ev.currencyEmoji}
                  </span>
                ) : (
                  <span>
                    {medals[i] ?? `**${i + 1}.**`} <span className="text-[#7d9beb]">@{n}</span> — <span className="font-semibold text-[#f2f3f5]">{score}</span> {ev.currencyEmoji}
                    {lb.showBars && <span className="ml-2 text-[10px] tracking-tighter opacity-70">{bar(score, max)}</span>}
                  </span>
                )}
              </motion.div>
            ))}
            {lb.top > 5 && <div className="text-[11px] text-[#949ba4]">… +{lb.top - 5}</div>}
            {lb.style === 'festive' && <div className="text-[11px] opacity-80">{[...tpl.deco].reverse().join(' ｡ﾟ ')}</div>}
          </div>
          <div className="mt-2.5 flex items-center gap-1.5 text-[10.5px] text-[#949ba4]">
            {lb.footerText && <span>{lb.footerText}</span>}
            {lb.footerText && <span aria-hidden>•</span>}
            <span>{t.updatedEvery(lb.updateMin)}</span>
          </div>
        </div>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
//  Hlavní komponenta
// ---------------------------------------------------------------------------
export function SeasonalEvents({
  guildId,
  initial,
  availability,
  textChannels,
  roles,
  lang,
}: {
  guildId: string;
  initial: SeasonalConfig;
  availability: SeasonalAvailability;
  textChannels: Chan[];
  roles: Chan[];
  lang: Locale;
}) {
  const t = T[lang];
  const [events, setEvents] = useState<SeasonalEvent[]>(initial.events);
  const [open, setOpen] = useState<string | null>(initial.events[0]?.id ?? null);
  const [pending, startTransition] = useTransition();
  const [status, setStatus] = useState<{ ok: boolean; message: string } | null>(null);
  const chanOptions = useMemo(() => textChannels.map((c) => ({ id: c.id, name: `#${c.name}` })), [textChannels]);
  const roleOptions = useMemo(() => roles.map((r) => ({ id: r.id, name: `@${r.name}` })), [roles]);

  const patchEvent = (id: string, patch: Partial<SeasonalEvent>) =>
    setEvents((list) => list.map((e) => (e.id === id ? { ...e, ...patch } : e)));
  const patchLb = (id: string, patch: Partial<SeasonalEvent['leaderboard']>) =>
    setEvents((list) => list.map((e) => (e.id === id ? { ...e, leaderboard: { ...e.leaderboard, ...patch } } : e)));
  const patchTrigger = (id: string, tid: string, patch: Partial<SeasonalTrigger>) =>
    setEvents((list) =>
      list.map((e) => (e.id === id ? { ...e, triggers: e.triggers.map((tr) => (tr.id === tid ? { ...tr, ...patch } : tr)) } : e)),
    );

  const addFromTemplate = (tpl: SeasonalTemplateId) => {
    if (!availability[tpl] || events.length >= 6) return;
    const ev: SeasonalEvent = { id: uid(), ...TEMPLATES[tpl].make(lang) };
    setEvents((list) => [...list, ev]);
    setOpen(ev.id);
  };

  const save = () =>
    startTransition(async () => {
      const r = await saveSeasonalEventsAction(guildId, events);
      setStatus(r);
    });

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-semibold text-white">{t.title}</h2>
        <p className="mt-1 max-w-2xl text-sm text-slate-400">{t.sub}</p>
      </div>

      {/* Galerie šablon */}
      <div>
        <div className="text-xs font-semibold uppercase tracking-wider text-slate-500">{t.pickTemplate}</div>
        <div className="mt-3 grid gap-4 sm:grid-cols-3">
          {(Object.keys(TEMPLATES) as SeasonalTemplateId[]).map((key, i) => {
            const tpl = TEMPLATES[key];
            const on = availability[key];
            return (
              <motion.div
                key={key}
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.06 * i, ease: EASE.out, duration: 0.35 }}
                className={`card-shine relative overflow-hidden rounded-2xl border p-5 ${
                  on ? 'border-white/10 bg-gradient-to-br ' + tpl.gradient : 'border-white/5 bg-white/[0.02]'
                }`}
              >
                {/* Padající dekorace uvnitř karty */}
                {on && (
                  <div className="pointer-events-none absolute inset-0" aria-hidden>
                    {tpl.deco.map((d, j) => (
                      <motion.span
                        key={j}
                        className="absolute text-sm opacity-40"
                        style={{ left: `${14 + j * 24}%` }}
                        initial={{ y: -20 }}
                        animate={{ y: 140, rotate: j % 2 ? 40 : -40 }}
                        transition={{ duration: 7 + j * 2.2, repeat: Infinity, ease: 'linear', delay: j * 1.7 }}
                      >
                        {d}
                      </motion.span>
                    ))}
                  </div>
                )}
                <div className={`relative ${on ? '' : 'opacity-45 grayscale'}`}>
                  <motion.div className="text-4xl" whileHover={on ? { scale: 1.15, rotate: -6 } : undefined} transition={SPRING.bouncy} aria-hidden>
                    {tpl.emoji}
                  </motion.div>
                  <div className="mt-2 font-semibold text-white">{tpl.name[lang]}</div>
                  <p className="mt-1 min-h-[2.5rem] text-xs text-slate-400">{tpl.tagline[lang]}</p>
                </div>
                <div className="relative mt-4">
                  {on ? (
                    <button type="button" onClick={() => addFromTemplate(key)} className="btn-ghost w-full !py-2 text-xs" disabled={events.length >= 6}>
                      {tpl.emoji} {t.use}
                    </button>
                  ) : (
                    <div className="rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2 text-center">
                      <div className="text-xs font-semibold text-slate-400">🔒 {t.locked}</div>
                      <div className="mt-0.5 text-[11px] text-slate-500">{t.lockedHint}</div>
                    </div>
                  )}
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>

      {/* Seznam eventů */}
      <div>
        <div className="text-xs font-semibold uppercase tracking-wider text-slate-500">{t.yourEvents}</div>
        {events.length === 0 ? (
          <p className="mt-3 rounded-2xl border border-dashed border-white/10 px-5 py-8 text-center text-sm text-slate-500">{t.noEvents}</p>
        ) : (
          <div className="mt-3 space-y-3">
            <AnimatePresence initial={false}>
              {events.map((ev) => {
                const tpl = TEMPLATES[ev.template];
                const isOpen = open === ev.id;
                const paused = ev.enabled && !availability[ev.template];
                return (
                  <motion.div
                    key={ev.id}
                    layout
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.97 }}
                    transition={{ ease: EASE.out, duration: 0.25 }}
                    className="overflow-hidden rounded-2xl border border-white/10 bg-white/[0.03]"
                  >
                    {/* Hlavička eventu */}
                    <div className="flex flex-wrap items-center gap-3 p-4">
                      <button
                        type="button"
                        onClick={() => setOpen(isOpen ? null : ev.id)}
                        className="flex min-w-0 flex-1 cursor-pointer items-center gap-3 text-left"
                      >
                        <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl text-xl ring-1 ${tpl.chip}`} aria-hidden>
                          {tpl.emoji}
                        </span>
                        <span className="min-w-0">
                          <span className="block truncate text-sm font-semibold text-white">{ev.name}</span>
                          <span className="block text-xs text-slate-500">
                            {tpl.name[lang]} · {ev.triggers.length}× {lang === 'cs' ? 'fráze' : 'phrases'} · {ev.currencyEmoji} {ev.currencyName}
                          </span>
                        </span>
                        <motion.span animate={{ rotate: isOpen ? 180 : 0 }} className="ml-1 text-slate-500" aria-hidden>▾</motion.span>
                      </button>
                      {paused ? (
                        <span className="rounded-full bg-amber-400/15 px-2.5 py-1 text-[11px] font-semibold text-amber-300 ring-1 ring-amber-400/30">⚠️ {t.templatePaused}</span>
                      ) : (
                        <span className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ring-1 ${ev.enabled ? 'bg-emerald-500/15 text-emerald-300 ring-emerald-400/25' : 'bg-white/5 text-slate-500 ring-white/10'}`}>
                          {!ev.enabled ? t.off : ev.endsAt && ev.endsAt<=Date.now() ? (lang==='cs'?'Ukončeno':'Ended') : ev.startsAt && ev.startsAt>Date.now() ? (lang==='cs'?'Naplánováno':'Scheduled') : `● ${t.running}`}
                        </span>
                      )}
                      <Toggle on={ev.enabled} onChange={(v) => patchEvent(ev.id, { enabled: v })} />
                    </div>

                    {/* Editor */}
                    <AnimatePresence initial={false}>
                      {isOpen && (
                        <motion.div
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: 'auto', opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          transition={{ duration: 0.28, ease: EASE.out }}
                        >
                          <div className="grid gap-6 border-t border-white/10 p-5 lg:grid-cols-2">
                            {/* Levý sloupec: nastavení */}
                            <div className="space-y-5">

                              <div className="rounded-xl border border-brand-400/20 bg-brand-500/5 p-4 space-y-3">
                                <h3 className="font-semibold text-white">{lang==='cs'?'Průběh a férové odměny':'Schedule & fair rewards'}</h3>
                                <p className="text-sm text-slate-400">{lang==='cs'?'Časy odpovídají tvé časové zóně. Prázdné datum znamená bez omezení.':'Times use your local time zone. Leave a date empty for no limit.'}</p>
                                <div className="grid gap-3 sm:grid-cols-2">
                                  <Field label={lang==='cs'?'Začátek':'Starts'}>
                                    <input type="datetime-local" className="input-base min-w-0 w-full" value={localDate(ev.startsAt)} onChange={e=>patchEvent(ev.id,{startsAt:e.target.value?new Date(e.target.value).getTime():null})}/>
                                  </Field>
                                  <Field label={lang==='cs'?'Konec':'Ends'}>
                                    <input type="datetime-local" className="input-base min-w-0 w-full" value={localDate(ev.endsAt)} onChange={e=>patchEvent(ev.id,{endsAt:e.target.value?new Date(e.target.value).getTime():null})}/>
                                  </Field>
                                </div>
                                <Field label={lang==='cs'?'Denní limit na člena (0 = bez limitu)':'Daily cap per member (0 = unlimited)'}>
                                  <input type="number" min={0} max={1000000} className="input-base" value={ev.dailyCap??0} onChange={e=>patchEvent(ev.id,{dailyCap:Number(e.target.value)})}/>
                                </Field>
                                <p className="text-xs text-slate-400">{lang==='cs'?'Limit se obnovuje o půlnoci UTC. Cooldown zůstává platný i po restartu bota.':'The cap resets at midnight UTC. Cooldowns survive bot restarts.'}</p>
                              </div>
                              <Field label={t.evName}>
                                <input className="input-base" value={ev.name} maxLength={60} onChange={(e) => patchEvent(ev.id, { name: e.target.value })} />
                              </Field>

                              <div>
                                <div className="text-sm font-medium text-slate-200">{t.currency}</div>
                                <div className="mt-2 grid grid-cols-[90px_1fr_90px] gap-2">
                                  <div>
                                    <input className="input-base text-center" value={ev.currencyEmoji} maxLength={64} onChange={(e) => patchEvent(ev.id, { currencyEmoji: e.target.value })} aria-label={t.currencyEmoji} />
                                  </div>
                                  <input className="input-base" value={ev.currencyName} maxLength={30} onChange={(e) => patchEvent(ev.id, { currencyName: e.target.value })} aria-label={t.currencyName} />
                                  <input className="input-base text-center" value={ev.reactEmoji} maxLength={64} onChange={(e) => patchEvent(ev.id, { reactEmoji: e.target.value })} aria-label={t.reactEmoji} title={t.reactHint} />
                                </div>
                                <p className="mt-1 text-xs text-slate-500">{t.currencyHint} · {t.reactHint}</p>
                              </div>

                              <Field label={t.channels} hint={t.channelsHint}>
                                <ChipMultiSelect options={chanOptions} selected={ev.channelIds} onChange={(v) => patchEvent(ev.id, { channelIds: v })} empty="—" />
                              </Field>

                              <div className="rounded-xl border border-white/10 bg-white/[0.02] p-4 space-y-3">
                                <div className="text-sm font-medium text-slate-200">🔐 {lang === 'cs' ? 'Role pro /give a /remove' : 'Roles for /give and /remove'}</div>
                                <p className="text-xs text-slate-500">{lang === 'cs' ? 'Tyto role mohou pro tento konkrétní event vybírat a odebírat měnu přes příkazy /give a /remove.' : 'These roles can award or remove this event currency using /give and /remove for this event.'}</p>
                                <div className="grid gap-3 md:grid-cols-2">
                                  <Field label={lang === 'cs' ? 'Role pro /give' : 'Roles for /give'}>
                                    <ChipMultiSelect options={roleOptions} selected={ev.giveRoleIds ?? []} onChange={(v) => patchEvent(ev.id, { giveRoleIds: v.slice(0, 20) })} empty={lang === 'cs' ? 'Žádná role' : 'No roles'} prefix="@" />
                                  </Field>
                                  <Field label={lang === 'cs' ? 'Role pro /remove' : 'Roles for /remove'}>
                                    <ChipMultiSelect options={roleOptions} selected={ev.removeRoleIds ?? []} onChange={(v) => patchEvent(ev.id, { removeRoleIds: v.slice(0, 20) })} empty={lang === 'cs' ? 'Žádná role' : 'No roles'} prefix="@" />
                                  </Field>
                                </div>
                              </div>

                              <div>
                                <div className="text-sm font-medium text-slate-200">{t.triggers}</div>
                                <p className="mt-0.5 text-xs text-slate-500">{t.triggersHint}</p>
                                <div className="mt-2 space-y-2">
                                  {ev.triggers.map((tr) => {
                                    const rewardMin = tr.rewardMin ?? tr.reward;
                                    const rewardMax = tr.rewardMax ?? tr.reward;
                                    return (
                                      <div key={tr.id} className="flex flex-wrap items-center gap-2 rounded-xl border border-white/10 bg-white/[0.02] p-2.5">
                                        <input
                                          className="input-base min-w-[8rem] flex-1 !py-1.5"
                                          value={tr.phrase}
                                          maxLength={190}
                                          placeholder={t.phrase}
                                          onChange={(e) => patchTrigger(ev.id, tr.id, { phrase: e.target.value })}
                                        />
                                        <select
                                          className="input-base w-auto !py-1.5"
                                          value={tr.match}
                                          onChange={(e) => patchTrigger(ev.id, tr.id, { match: e.target.value as SeasonalTrigger['match'] })}
                                        >
                                          <option value="contains">{t.matchContains}</option>
                                          <option value="exact">{t.matchExact}</option>
                                        </select>
                                        <div className="flex items-center gap-1.5 text-xs text-slate-500">
                                          <span>{t.rewardRandom}</span>
                                          <NumInput value={rewardMin} min={1} max={100000} onChange={(v) => patchTrigger(ev.id, tr.id, { reward: v, rewardMin: v, rewardMax: Math.max(v, rewardMax) })} />
                                          <span>—</span>
                                          <NumInput value={rewardMax} min={1} max={100000} onChange={(v) => patchTrigger(ev.id, tr.id, { reward: Math.min(v, rewardMin), rewardMin: Math.min(v, rewardMin), rewardMax: v })} />
                                        </div>
                                        <label className="flex items-center gap-1.5 text-xs text-slate-500">
                                          {t.cooldown}
                                          <NumInput value={tr.cooldownMin} min={0} max={1440} onChange={(v) => patchTrigger(ev.id, tr.id, { cooldownMin: v })} />
                                        </label>
                                        {ev.triggers.length > 1 && (
                                          <button
                                            type="button"
                                            onClick={() => patchEvent(ev.id, { triggers: ev.triggers.filter((x) => x.id !== tr.id) })}
                                            className="cursor-pointer rounded-lg px-2 py-1 text-xs text-slate-500 transition-colors hover:bg-red-500/10 hover:text-red-300"
                                            aria-label="×"
                                          >
                                            ✕
                                          </button>
                                        )}
                                      </div>
                                    );
                                  })}
                                  {ev.triggers.length < 10 && (
                                    <button
                                      type="button"
                                      onClick={() => patchEvent(ev.id, { triggers: [...ev.triggers, { id: uid(), phrase: '', match: 'contains', reward: 10, rewardMin: 10, rewardMax: 10, cooldownMin: 30 }] })}
                                      className="btn-ghost w-full !py-2 text-xs"
                                    >
                                      {t.addTrigger}
                                    </button>
                                  )}
                                </div>
                              </div>
                            </div>

                            {/* Pravý sloupec: žebříček + náhled */}
                            <div className="space-y-5">
                              <div className="text-sm font-medium text-slate-200">🏆 {t.leaderboard}</div>
                              <Field label={t.lbChannel} hint={t.lbChannelHint}>
                                <select className="input-base" value={ev.leaderboard.channelId ?? ''} onChange={(e) => patchLb(ev.id, { channelId: e.target.value || null })}>
                                  <option value="">{t.lbNone}</option>
                                  {textChannels.map((c) => (
                                    <option key={c.id} value={c.id}>#{c.name}</option>
                                  ))}
                                </select>
                              </Field>
                              <div className="grid grid-cols-2 gap-3">
                                <Field label={t.lbTitle}>
                                  <input className="input-base" value={ev.leaderboard.title} maxLength={80} onChange={(e) => patchLb(ev.id, { title: e.target.value })} />
                                </Field>
                                <Field label={t.lbColor}>
                                  <div className="flex items-center gap-2">
                                    <input type="color" value={ev.leaderboard.color} onChange={(e) => patchLb(ev.id, { color: e.target.value })} className="h-10 w-12 cursor-pointer rounded-lg border border-white/10 bg-transparent" aria-label={t.lbColor} />
                                    <input className="input-base font-mono" value={ev.leaderboard.color} maxLength={7} onChange={(e) => patchLb(ev.id, { color: e.target.value })} />
                                  </div>
                                </Field>
                              </div>
                              <div>
                                <div className="text-sm font-medium text-slate-200">{t.lbStyle}</div>
                                <div className="mt-2 grid grid-cols-3 gap-1 rounded-xl border border-white/10 bg-white/[0.03] p-1">
                                  {(['festive', 'classic', 'minimal'] as const).map((s) => (
                                    <button
                                      key={s}
                                      type="button"
                                      onClick={() => patchLb(ev.id, { style: s })}
                                      className={`relative cursor-pointer rounded-lg px-2 py-1.5 text-xs font-semibold transition-colors ${ev.leaderboard.style === s ? 'text-white' : 'text-slate-500 hover:text-white'}`}
                                    >
                                      {ev.leaderboard.style === s && (
                                        <motion.span layoutId={`lb-style-${ev.id}`} className="absolute inset-0 rounded-lg bg-brand-500/25 ring-1 ring-brand-400/40" transition={{ type: 'spring', stiffness: 420, damping: 32 }} />
                                      )}
                                      <span className="relative">{s === 'festive' ? t.styleFestive : s === 'classic' ? t.styleClassic : t.styleMinimal}</span>
                                    </button>
                                  ))}
                                </div>
                              </div>
                              <div className="flex flex-wrap items-center gap-4">
                                <label className="flex items-center gap-1.5 text-xs text-slate-500">
                                  {t.lbTop}
                                  <NumInput value={ev.leaderboard.top} min={3} max={20} onChange={(v) => patchLb(ev.id, { top: v })} />
                                </label>
                                <label className="flex items-center gap-1.5 text-xs text-slate-500">
                                  {t.lbUpdate}
                                  <NumInput value={ev.leaderboard.updateMin} min={2} max={120} onChange={(v) => patchLb(ev.id, { updateMin: v })} />
                                </label>
                                <label className="flex items-center gap-2 text-xs text-slate-500">
                                  {t.lbBars}
                                  <Toggle on={ev.leaderboard.showBars} onChange={(v) => patchLb(ev.id, { showBars: v })} />
                                </label>
                              </div>
                              <Field label={t.lbFooter}>
                                <input className="input-base" value={ev.leaderboard.footerText} maxLength={120} onChange={(e) => patchLb(ev.id, { footerText: e.target.value })} />
                              </Field>
                              <div>
                                <div className="text-xs font-semibold uppercase tracking-wider text-slate-500">{t.preview}</div>
                                <div className="mt-2">
                                  <LeaderboardPreview ev={ev} lang={lang} />
                                </div>
                              </div>
                              <button
                                type="button"
                                onClick={() => {
                                  if (confirm(t.deleteConfirm)) {
                                    setEvents((list) => list.filter((x) => x.id !== ev.id));
                                    if (open === ev.id) setOpen(null);
                                  }
                                }}
                                className="cursor-pointer rounded-xl border border-red-400/20 bg-red-500/[0.06] px-3.5 py-2 text-xs font-semibold text-red-300 transition-colors hover:bg-red-500/15"
                              >
                                🗑️ {t.delete}
                              </button>
                            </div>
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </div>
        )}
      </div>

      <SaveBar onDiscard={value=>{setEvents(value);setStatus(null);}} value={events} onSave={save} pending={pending} saveLabel={t.save} savingLabel={t.saving} status={status} />
    </div>
  );
}
