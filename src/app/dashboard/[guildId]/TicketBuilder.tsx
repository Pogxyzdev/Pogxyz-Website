'use client';
import { useSaveVisibility } from '@/components/useSaveVisibility';
import { ResourceSelect } from '@/components/ResourceSelect';

import { useState, useTransition, type ReactNode } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import type { SimpleChannel, SimpleRole } from '@/lib/discord';
import type { TicketsConfig, TicketType, TicketPanel, TicketQuestion, TicketEmbed, SupportHours } from '@/lib/redis';
import type { Locale } from '@/lib/i18n';
import { saveTickets, deployPanel } from './tickets-actions';
import { toast } from '@/components/Toaster';
import {
  IconPlus, IconX, IconTicket, IconTag, IconMessage, IconSave, IconRocket, IconChevronDown, IconTerminal,
  IconShield, IconClock, IconPalette,
} from '@/components/icons';
import { ChipMultiSelect } from './FeatureControls';

type Props = {
  guildId: string;
  initial: TicketsConfig;
  textChannels: SimpleChannel[];
  categories: SimpleChannel[];
  roles: SimpleRole[];
  lang: Locale;
  botAvatar?: string | null;
};

const rid = (p: string) => p + Math.random().toString(36).slice(2, 8);

const BTN_COLORS: Record<TicketType['buttonStyle'], string> = {
  primary: '#5865F2', secondary: '#4e5058', success: '#248046', danger: '#da373c',
};

const TIMEZONES = ['Europe/Prague', 'Europe/London', 'Europe/Berlin', 'Europe/Moscow', 'America/New_York', 'America/Los_Angeles', 'Asia/Tokyo', 'Australia/Sydney', 'UTC'];

const PLACEHOLDERS = ['{user}', '{user.name}', '{server}', '{server.members}', '{ticket}', '{type}'] as const;

const T = {
  cs: {
    enable: 'Ticket systém', enableHint: 'Hlavní vypínač celého ticketového systému.', on: 'Zapnuto', off: 'Vypnuto',
    typesH: 'Typy ticketů', typesSub: 'Každý typ má vlastní kategorii, tým, embed zprávu i formulář s otázkami.',
    addType: 'Přidat typ', panelsH: 'Panely', panelsSub: 'Zpráva s tlačítky, kterou nasadíš do kanálu. Zůstane tam napořád.', addPanel: 'Přidat panel',
    name: 'Název', emoji: 'Emoji', style: 'Barva tlačítka',
    category: 'Kategorie kanálů', role: 'Role podpory', log: 'Log kanál (transkripty)',
    embedH: 'Zpráva v ticketu (embed)', embedHint: 'Přesně to, co uvidí uživatel po otevření ticketu.',
    eTitle: 'Nadpis', eDesc: 'Popis', eColor: 'Barva', eThumb: 'Thumbnail URL', eImage: 'Obrázek URL', eFooter: 'Patička', eFooterIcon: 'Ikona patičky URL',
    placeholders: 'Značky (klikni pro vložení do popisu):',
    questions: 'Otázky formuláře', questionsHint: 'Když má typ otázky, po kliknutí se otevře formulář (max 5).',
    addQuestion: 'Přidat otázku', qLabel: 'Otázka', qPlaceholder: 'Nápověda (placeholder)', qShort: 'Krátká', qLong: 'Dlouhá', qRequired: 'Povinná',
    pick: 'vyber',
    panelTitle: 'Nadpis panelu', panelDesc: 'Popis panelu', panelColor: 'Barva pruhu',
    panelTypes: 'Tlačítka (typy ticketů)', panelTypesHint: 'Zaškrtni typy, které se v panelu zobrazí jako tlačítka.',
    preview: 'Náhled', noTypesYet: 'Nejdřív přidej aspoň jeden typ ticketu.',
    deployTo: 'Nasadit do kanálu', deploy: 'Nasadit panel', deployed: 'Nasazeno ✓',
    save: 'Uložit vše', saving: 'Ukládám…', removeType: 'Smazat typ', removePanel: 'Smazat panel',
    styles: { primary: 'Fialová', secondary: 'Šedá', success: 'Zelená', danger: 'Červená' },
    globalH: 'Chování ticketů', globalSub: 'Obecná pravidla platná pro všechny tickety.',
    closePerm: 'Kdo smí zavřít ticket', closeEveryone: 'Autor + tým podpory', closeSupport: 'Jen tým podpory',
    confirmNote: 'Před zavřením se vždy zobrazí potvrzení „Opravdu zavřít?" — to je zapnuté natvrdo.',
    autoClose: 'Automatické zavření po nečinnosti', autoCloseHint: 'Kolik hodin bez zprávy → bot ticket sám zavře. 0 = vypnuto.', hours: 'hodin',
    hoursH: 'Pracovní doba (support hours)', hoursSub: 'Když někdo otevře ticket mimo tuto dobu, bot přidá tvou zprávu.',
    hoursEnable: 'Zapnout pracovní dobu', timezone: 'Časové pásmo', closedDay: 'Zavřeno', from: 'Od', to: 'Do',
    hoursMsg: 'Zpráva mimo pracovní dobu', hoursMsgHint: 'Podporuje značky jako {user}. Prázdné = hezký výchozí text.',
    days: ['Pondělí', 'Úterý', 'Středa', 'Čtvrtek', 'Pátek', 'Sobota', 'Neděle'],
    defTypeName: 'Obecná podpora', defPanelTitle: '🎫 Podpora & tickety',
    defPanelDesc: 'Potřebuješ pomoct? Klikni na tlačítko níže a otevře se ti soukromý ticket s naším týmem. 💜',
    defQuestion: 'S čím potřebuješ pomoct?',
    defEmbedDesc: '**{type}**\n\nAhoj {user}, popiš prosím svůj problém co nejpodrobněji — tým se ti co nejdřív ozve. 💜',
    defHoursMsg: '🌙 **Právě jsme mimo pracovní dobu.**\nTvůj ticket jsme zaznamenali, {user}, a tým se ti ozve, jakmile budeme zpět. Díky za trpělivost! 💜',
    pickChannel: 'kanál',
    accessH: 'Kdo smí otevřít', accessSub: 'Omez, kdo může tímto typem založit ticket (jako Ticket Tool / Tickets v2).',
    allowedRoles: 'Povolené role', allowedHint: 'Když vybereš role, otevřít smí JEN jejich držitelé (admini vždy).',
    blockedRoles: 'Zakázané role', blockedHint: 'Držitelé těchto rolí ticket otevřít NEMOHOU.', noRolesAvail: 'Žádné role.',
  },
  en: {
    enable: 'Ticket system', enableHint: 'Master switch for the whole ticket system.', on: 'On', off: 'Off',
    typesH: 'Ticket types', typesSub: 'Each type has its own category, team, embed message and a question form.',
    addType: 'Add type', panelsH: 'Panels', panelsSub: 'A message with buttons you deploy to a channel. It stays there forever.', addPanel: 'Add panel',
    name: 'Name', emoji: 'Emoji', style: 'Button color',
    category: 'Channel category', role: 'Support role', log: 'Log channel (transcripts)',
    embedH: 'Ticket message (embed)', embedHint: 'Exactly what the user sees after opening a ticket.',
    eTitle: 'Title', eDesc: 'Description', eColor: 'Color', eThumb: 'Thumbnail URL', eImage: 'Image URL', eFooter: 'Footer', eFooterIcon: 'Footer icon URL',
    placeholders: 'Tokens (click to insert into description):',
    questions: 'Form questions', questionsHint: 'If a type has questions, clicking opens a form (max 5).',
    addQuestion: 'Add question', qLabel: 'Question', qPlaceholder: 'Hint (placeholder)', qShort: 'Short', qLong: 'Long', qRequired: 'Required',
    pick: 'pick',
    panelTitle: 'Panel title', panelDesc: 'Panel description', panelColor: 'Accent color',
    panelTypes: 'Buttons (ticket types)', panelTypesHint: 'Check the types that appear as buttons in this panel.',
    preview: 'Preview', noTypesYet: 'Add at least one ticket type first.',
    deployTo: 'Deploy to channel', deploy: 'Deploy panel', deployed: 'Deployed ✓',
    save: 'Save all', saving: 'Saving…', removeType: 'Delete type', removePanel: 'Delete panel',
    styles: { primary: 'Blurple', secondary: 'Grey', success: 'Green', danger: 'Red' },
    globalH: 'Ticket behaviour', globalSub: 'General rules that apply to all tickets.',
    closePerm: 'Who can close a ticket', closeEveryone: 'Author + support team', closeSupport: 'Support team only',
    confirmNote: 'A “Really close?” confirmation always shows before closing — that is hard-wired on.',
    autoClose: 'Auto-close after inactivity', autoCloseHint: 'Hours with no message → the bot closes the ticket itself. 0 = off.', hours: 'hours',
    hoursH: 'Support hours', hoursSub: 'When someone opens a ticket outside these hours, the bot adds your message.',
    hoursEnable: 'Enable support hours', timezone: 'Timezone', closedDay: 'Closed', from: 'From', to: 'To',
    hoursMsg: 'Out-of-hours message', hoursMsgHint: 'Supports tokens like {user}. Empty = a nice default.',
    days: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'],
    defTypeName: 'General support', defPanelTitle: '🎫 Support & tickets',
    defPanelDesc: 'Need help? Click a button below and a private ticket with our team will open. 💜',
    defQuestion: 'What do you need help with?',
    defEmbedDesc: '**{type}**\n\nHi {user}, please describe your problem in detail — the team will get back to you soon. 💜',
    defHoursMsg: '🌙 **We are currently outside support hours.**\nWe’ve logged your ticket, {user}, and the team will reply once we’re back. Thanks for your patience! 💜',
    pickChannel: 'channel',
    accessH: 'Who can open', accessSub: 'Limit who can open a ticket of this type (like Ticket Tool / Tickets v2).',
    allowedRoles: 'Allowed roles', allowedHint: 'If you pick roles, ONLY their holders can open (admins always can).',
    blockedRoles: 'Blocked roles', blockedHint: 'Holders of these roles CANNOT open a ticket.', noRolesAvail: 'No roles.',
  },
} as const;

// Náhradní hodnoty pro náhled.
function resolve(str: string, lang: Locale) {
  return (str || '')
    .replaceAll('{user.name}', lang === 'cs' ? 'NovýČlen' : 'NewMember')
    .replaceAll('{user.tag}', 'NovýČlen#0001')
    .replaceAll('{user.id}', '123456789012345678')
    .replaceAll('{user}', lang === 'cs' ? '@NovýČlen' : '@NewMember')
    .replaceAll('{server.members}', '128')
    .replaceAll('{server}', lang === 'cs' ? 'Můj server' : 'My server')
    .replaceAll('{ticket}', 'A1B2C3')
    .replaceAll('{type}', lang === 'cs' ? 'Obecná podpora' : 'General support');
}

function renderBold(text: string): ReactNode[] {
  return text.split(/(\*\*[^*]+\*\*)/g).map((part, i) =>
    part.startsWith('**') && part.endsWith('**')
      ? <strong key={i} className="font-semibold text-white">{part.slice(2, -2)}</strong>
      : <span key={i}>{part}</span>,
  );
}

function Toggle({ on, onChange }: { on: boolean; onChange: (v: boolean) => void }) {
  return (
    <button type="button" role="switch" aria-checked={on} onClick={() => onChange(!on)}
      className={`relative h-7 w-12 shrink-0 cursor-pointer rounded-full transition-colors ${on ? 'bg-emerald-500' : 'bg-white/15'}`}>
      <motion.span className="absolute left-1 top-1 h-5 w-5 rounded-full bg-white shadow" animate={{ x: on ? 20 : 0 }} transition={{ type: 'spring', stiffness: 500, damping: 32 }} />
    </button>
  );
}

function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <div>
      <label className="block text-sm font-medium text-slate-200">{label}</label>
      {hint && <p className="mt-0.5 text-xs text-slate-500">{hint}</p>}
      <div className="mt-2">{children}</div>
    </div>
  );
}

function Select({value,onChange,options,placeholder,prefix='#',label=placeholder}:{value:string|null;onChange:(v:string)=>void;options:{id:string;name:string}[];placeholder:string;prefix?:string;label?:string}) {
  return <ResourceSelect value={value??''} onChange={onChange} options={options} placeholder={placeholder} label={label} prefix={prefix}/>;
}

// ---- Embed builder + náhled ----
function EmbedEditor({ value, onChange, lang, botAvatar }: { value: TicketEmbed; onChange: (v: TicketEmbed) => void; lang: Locale; botAvatar?: string | null }) {
  const t = T[lang];
  const set = (patch: Partial<TicketEmbed>) => onChange({ ...value, ...patch });
  const today = lang === 'cs' ? 'dnes 12:00' : 'today 12:00';
  return (
    <div className="grid gap-5 lg:grid-cols-2">
      <div className="space-y-3">
        <div className="flex items-center gap-3">
          <div>
            <label className="block text-xs font-medium text-slate-400">{t.eColor}</label>
            <input type="color" value={value.color || '#8b5cf6'} onChange={(e) => set({ color: e.target.value })} className="mt-1 h-9 w-14 cursor-pointer rounded-lg border border-white/10 bg-transparent" />
          </div>
          <div className="flex-1">
            <label className="block text-xs font-medium text-slate-400">{t.eTitle}</label>
            <input value={value.title ?? ''} maxLength={256} onChange={(e) => set({ title: e.target.value })} className="input-base mt-1 !py-2" placeholder="🎫 Ticket #{ticket}" />
          </div>
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-400">{t.eDesc}</label>
          <textarea value={value.description ?? ''} maxLength={4000} rows={4} onChange={(e) => set({ description: e.target.value })} className="input-base mt-1 resize-y text-[13px]" placeholder={t.defEmbedDesc} />
          <p className="mt-2 text-xs text-slate-500">{t.placeholders}</p>
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            {PLACEHOLDERS.map((ph) => (
              <button key={ph} type="button" onClick={() => set({ description: ((value.description ?? '') + (value.description && !value.description.endsWith(' ') ? ' ' : '') + ph).slice(0, 4000) })}
                className="cursor-pointer rounded-lg border border-brand-400/25 bg-brand-500/10 px-2 py-1 font-mono text-xs text-brand-200 transition-colors hover:border-brand-400/60 hover:bg-brand-500/25">{ph}</button>
            ))}
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div><label className="block text-xs font-medium text-slate-400">{t.eThumb}</label><input value={value.thumbnailUrl ?? ''} onChange={(e) => set({ thumbnailUrl: e.target.value })} className="input-base mt-1 !py-2 text-xs" placeholder="https://…" /></div>
          <div><label className="block text-xs font-medium text-slate-400">{t.eImage}</label><input value={value.imageUrl ?? ''} onChange={(e) => set({ imageUrl: e.target.value })} className="input-base mt-1 !py-2 text-xs" placeholder="https://…" /></div>
          <div><label className="block text-xs font-medium text-slate-400">{t.eFooter}</label><input value={value.footerText ?? ''} maxLength={2048} onChange={(e) => set({ footerText: e.target.value })} className="input-base mt-1 !py-2 text-xs" /></div>
          <div><label className="block text-xs font-medium text-slate-400">{t.eFooterIcon}</label><input value={value.footerIconUrl ?? ''} onChange={(e) => set({ footerIconUrl: e.target.value })} className="input-base mt-1 !py-2 text-xs" placeholder="https://…" /></div>
        </div>
      </div>

      {/* Živý náhled ve stylu Discord zprávy (s avatarem bota) */}
      <div>
        <span className="block text-sm font-medium text-slate-200">{t.preview}</span>
        <div className="mt-2 rounded-xl bg-[#313338] p-3">
          <div className="flex gap-3">
            {botAvatar ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={botAvatar} alt="" className="h-10 w-10 shrink-0 rounded-full object-cover" />
            ) : (
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-brand-500 text-sm font-bold text-white">P</span>
            )}
            <div className="min-w-0 flex-1">
              <div className="flex items-baseline gap-2">
                <span className="text-sm font-semibold text-white">Pogxyz</span>
                <span className="rounded bg-[#5865F2] px-1 py-px text-[10px] font-semibold uppercase text-white">✓ App</span>
                <span className="text-xs text-slate-400">{today}</span>
              </div>
              {/* Řádek se zmínkami (bot pinguje autora + tým podpory) */}
              <div className="mt-1 text-sm font-medium text-[#c9cdfb]">{lang === 'cs' ? '@NovýČlen' : '@NewMember'} <span className="rounded bg-brand-500/25 px-1">@Support</span></div>

              {/* Embed */}
              <div className="mt-1.5 flex gap-3 rounded-r bg-[#2b2d31] p-3" style={{ borderLeft: `4px solid ${value.color || '#8b5cf6'}` }}>
                <div className="min-w-0 flex-1">
                  {value.title && <div className="font-semibold text-white">{resolve(value.title, lang)}</div>}
                  <div className="mt-1 whitespace-pre-wrap text-sm leading-relaxed text-slate-300">{renderBold(resolve(value.description || t.defEmbedDesc, lang))}</div>
                  {value.imageUrl && /^https?:\/\//i.test(value.imageUrl) && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={value.imageUrl} alt="" className="mt-3 max-h-40 rounded-lg object-cover" />
                  )}
                  {(value.footerText || value.footerIconUrl) && (
                    <div className="mt-2 flex items-center gap-1.5">
                      {value.footerIconUrl && /^https?:\/\//i.test(value.footerIconUrl) && (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={value.footerIconUrl} alt="" className="h-4 w-4 rounded-full object-cover" />
                      )}
                      <span className="text-xs text-slate-400">{resolve(value.footerText || '', lang)}</span>
                    </div>
                  )}
                </div>
                {value.thumbnailUrl && /^https?:\/\//i.test(value.thumbnailUrl) && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={value.thumbnailUrl} alt="" className="h-14 w-14 shrink-0 rounded-lg object-cover" />
                )}
              </div>

              {/* Druhý embed = odpovědi z formuláře (jen ukázka) */}
              <div className="mt-1.5 rounded-r bg-[#2b2d31] p-3 text-xs" style={{ borderLeft: `4px solid ${value.color || '#38bdf8'}` }}>
                <div className="font-semibold text-white">📋 {lang === 'cs' ? 'Odpovědi z formuláře' : 'Form answers'}</div>
                <div className="mt-1 text-slate-400">{lang === 'cs' ? '(sem se vypíšou odpovědi, které uživatel vyplní při zakládání)' : '(the answers the user fills in on open appear here)'}</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function TicketBuilder({ guildId, initial, textChannels, categories, roles, lang, botAvatar }: Props) {
  const t = T[lang];

  // Normalizace: doplní embed (z welcome) a globální výchozí hodnoty.
  const seed = (): TicketsConfig => ({
    enabled: initial.enabled,
    types: initial.types.map((ty) => ({
      ...ty,
      embed: ty.embed ?? { color: '#8b5cf6', title: '', description: ty.welcome ?? '', thumbnailUrl: '', imageUrl: '', footerText: '', footerIconUrl: '' },
      allowedRoles: ty.allowedRoles ?? [],
      blockedRoles: ty.blockedRoles ?? [],
    })),
    panels: initial.panels,
    allowRename: initial.allowRename ?? false,
    closePermission: initial.closePermission ?? 'everyone',
    autoCloseHours: initial.autoCloseHours ?? 0,
    supportHours: initial.supportHours ?? {
      enabled: false, timezone: 'Europe/Prague',
      days: Array.from({ length: 7 }, () => ({ closed: false, from: '09:00', to: '17:00' })),
      message: '',
    },
  });

  const [cfg, setCfg] = useState<TicketsConfig>(seed);
  const [openTypes, setOpenTypes] = useState<Set<string>>(new Set(initial.types.map((x) => x.id)));
  const [deployTarget, setDeployTarget] = useState<Record<string, string>>({});
  const [status, setStatus] = useState<{ ok: boolean; message: string } | null>(null);
  const [pending, startTransition] = useTransition();
  const [deployingId, setDeployingId] = useState<string | null>(null);

  const sh = cfg.supportHours!;
  const setSH = (patch: Partial<SupportHours>) => setCfg((c) => ({ ...c, supportHours: { ...c.supportHours!, ...patch } }));

  const setTypes = (types: TicketType[]) => setCfg((c) => ({ ...c, types }));
  const updateType = (id: string, patch: Partial<TicketType>) => setTypes(cfg.types.map((x) => (x.id === id ? { ...x, ...patch } : x)));
  const addType = () => {
    if (cfg.types.length >= 6) return;
    const nt: TicketType = {
      id: rid('t_'), name: t.defTypeName, emoji: '🎫', buttonStyle: 'primary', categoryId: null, supportRoleId: null, logChannelId: null, welcome: '',
      embed: { color: '#8b5cf6', title: '', description: t.defEmbedDesc, thumbnailUrl: '', imageUrl: '', footerText: '', footerIconUrl: '' },
      questions: [{ id: rid('q_'), label: t.defQuestion, style: 'paragraph', required: false, placeholder: '', max: 500 }],
      allowedRoles: [], blockedRoles: [],
    };
    setTypes([...cfg.types, nt]);
    setOpenTypes((s) => new Set(s).add(nt.id));
  };
  const removeType = (id: string) => {
    setTypes(cfg.types.filter((x) => x.id !== id));
    setCfg((c) => ({ ...c, panels: c.panels.map((p) => ({ ...p, typeIds: p.typeIds.filter((tid) => tid !== id) })) }));
  };

  const setQuestions = (typeId: string, qs: TicketQuestion[]) => updateType(typeId, { questions: qs });
  const addQuestion = (ty: TicketType) => {
    if (ty.questions.length >= 5) return;
    setQuestions(ty.id, [...ty.questions, { id: rid('q_'), label: t.qLabel, style: 'short', required: false, placeholder: '', max: 300 }]);
  };

  const setPanels = (panels: TicketPanel[]) => setCfg((c) => ({ ...c, panels }));
  const updatePanel = (id: string, patch: Partial<TicketPanel>) => setPanels(cfg.panels.map((x) => (x.id === id ? { ...x, ...patch } : x)));
  const addPanel = () => {
    if (cfg.panels.length >= 4) return;
    setPanels([...cfg.panels, { id: rid('p_'), title: t.defPanelTitle, description: t.defPanelDesc, color: '#8b5cf6', typeIds: cfg.types.map((x) => x.id).slice(0, 5), channelId: null, messageId: null }]);
  };

  const saveVisibility = useSaveVisibility(cfg, pending, status);
  const save = () => { saveVisibility.capture(); startTransition(async () => {
    const r = await saveTickets(guildId, cfg);
    setStatus(r);
    if (r) r.ok ? toast.success(r.message) : toast.error(r.message);
  }); };
  const doDeploy = (panelId: string) => {
    const channelId = deployTarget[panelId];
    if (!channelId) { setStatus({ ok: false, message: lang === 'cs' ? 'Vyber kanál, kam panel nasadit.' : 'Pick a channel to deploy to.' }); return; }
    setDeployingId(panelId);
    startTransition(async () => { const r = await deployPanel(guildId, cfg, panelId, channelId); setStatus(r); if (r) r.ok ? toast.success(r.message) : toast.error(r.message); setDeployingId(null); });
  };
  const toggleOpen = (id: string) => setOpenTypes((s) => { const n = new Set(s); n.has(id) ? n.delete(id) : n.add(id); return n; });

  return (
    <div className="space-y-6">
      {/* Master toggle */}
      <div className="card-toned" style={{ '--tone-from': '#34d399' } as React.CSSProperties}>
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-emerald-500/15 text-emerald-300 ring-1 ring-emerald-400/30"><IconTicket width={20} height={20} /></span>
            <div><h2 className="text-lg font-semibold text-white">{t.enable}</h2><p className="mt-0.5 text-sm text-slate-400">{t.enableHint}</p></div>
          </div>
          <div className="flex items-center gap-3">
            <Toggle on={cfg.enabled} onChange={(v) => setCfg((c) => ({ ...c, enabled: v }))} />
            <span className={`text-sm font-semibold ${cfg.enabled ? 'text-emerald-300' : 'text-slate-500'}`}>{cfg.enabled ? t.on : t.off}</span>
          </div>
        </div>
      </div>

      <div className={cfg.enabled ? 'space-y-6' : 'pointer-events-none space-y-6 opacity-50'}>
        {/* TYPY */}
        <section>
          <div className="flex items-end justify-between gap-3">
            <div>
              <h3 className="flex items-center gap-2 text-lg font-bold text-white"><IconTag width={18} height={18} className="text-sky-300" />{t.typesH}</h3>
              <p className="mt-1 text-sm text-slate-400">{t.typesSub}</p>
            </div>
            <button type="button" onClick={addType} disabled={cfg.types.length >= 6} className="btn-ghost shrink-0 !py-2 !px-3 text-sm disabled:opacity-40"><IconPlus width={15} height={15} />{t.addType}</button>
          </div>

          <div className="mt-4 space-y-3">
            <AnimatePresence initial={false}>
              {cfg.types.map((ty) => {
                const open = openTypes.has(ty.id);
                return (
                  <motion.div key={ty.id} layout initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, height: 0 }} className="overflow-hidden rounded-2xl border border-white/10 bg-white/[0.03]">
                    <div className="flex items-center gap-3 px-4 py-3">
                      <button type="button" onClick={() => toggleOpen(ty.id)} className="flex flex-1 items-center gap-3 text-left">
                        <span className="text-xl">{ty.emoji || '🎫'}</span>
                        <span className="font-semibold text-white">{ty.name || t.name}</span>
                        {ty.questions.length > 0 && <span className="rounded-full bg-brand-500/15 px-2 py-0.5 text-xs text-brand-200 ring-1 ring-brand-400/20">{ty.questions.length} × {lang === 'cs' ? 'otázka' : 'Q'}</span>}
                        {((ty.allowedRoles?.length ?? 0) > 0 || (ty.blockedRoles?.length ?? 0) > 0) && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-rose-500/15 px-2 py-0.5 text-xs text-rose-200 ring-1 ring-rose-400/20"><IconShield width={11} height={11} />{lang === 'cs' ? 'omezeno' : 'restricted'}</span>
                        )}
                        <motion.span animate={{ rotate: open ? 180 : 0 }} className="ml-auto text-slate-400"><IconChevronDown width={16} height={16} /></motion.span>
                      </button>
                      <button type="button" onClick={() => removeType(ty.id)} title={t.removeType} className="grid h-8 w-8 place-items-center rounded-lg text-slate-500 transition-colors hover:bg-red-500/10 hover:text-red-300"><IconX width={15} height={15} /></button>
                    </div>

                    <AnimatePresence initial={false}>
                      {open && (
                        <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.25 }}>
                          <div className="space-y-5 border-t border-white/5 p-4">
                            <div className="grid gap-4 sm:grid-cols-3">
                              <Field label={t.name}><input value={ty.name} maxLength={80} onChange={(e) => updateType(ty.id, { name: e.target.value })} className="input-base" /></Field>
                              <Field label={t.emoji}><input value={ty.emoji ?? ''} maxLength={16} onChange={(e) => updateType(ty.id, { emoji: e.target.value })} placeholder="🎫" className="input-base" /></Field>
                              <Field label={t.style}>
                                <select value={ty.buttonStyle} onChange={(e) => updateType(ty.id, { buttonStyle: e.target.value as TicketType['buttonStyle'] })} className="input-base cursor-pointer">
                                  {(['primary', 'secondary', 'success', 'danger'] as const).map((s) => <option key={s} value={s}>{t.styles[s]}</option>)}
                                </select>
                              </Field>
                            </div>
                            <div className="grid gap-4 sm:grid-cols-3">
                              <Field label={t.category}><Select value={ty.categoryId} onChange={(v) => updateType(ty.id, { categoryId: v || null })} options={categories} placeholder={t.pick} label={t.category} /></Field>
                              <Field label={t.role}><Select value={ty.supportRoleId} onChange={(v) => updateType(ty.id, { supportRoleId: v || null })} options={roles} placeholder={t.pick} prefix="@" label={t.role} /></Field>
                              <Field label={t.log}><Select value={ty.logChannelId ?? null} onChange={(v) => updateType(ty.id, { logChannelId: v || null })} options={textChannels} placeholder={t.pick} label={t.log} /></Field>
                            </div>

                            {/* Přístup — kdo smí otevřít */}
                            <div className="rounded-xl border border-white/10 bg-ink-800/40 p-4">
                              <div className="mb-1 flex items-center gap-2">
                                <IconShield width={16} height={16} className="text-rose-300" />
                                <span className="text-sm font-semibold text-white">{t.accessH}</span>
                              </div>
                              <p className="mb-3 text-xs text-slate-500">{t.accessSub}</p>
                              <div className="grid gap-4 sm:grid-cols-2">
                                <Field label={t.allowedRoles} hint={t.allowedHint}>
                                  <ChipMultiSelect options={roles} selected={ty.allowedRoles ?? []} onChange={(v) => updateType(ty.id, { allowedRoles: v })} empty={t.noRolesAvail} prefix="@" />
                                </Field>
                                <Field label={t.blockedRoles} hint={t.blockedHint}>
                                  <ChipMultiSelect options={roles} selected={ty.blockedRoles ?? []} onChange={(v) => updateType(ty.id, { blockedRoles: v })} empty={t.noRolesAvail} prefix="@" />
                                </Field>
                              </div>
                            </div>

                            {/* Embed builder */}
                            <div className="rounded-xl border border-white/10 bg-ink-800/40 p-4">
                              <div className="mb-3 flex items-center gap-2">
                                <IconPalette width={16} height={16} className="text-fuchsia-300" />
                                <span className="text-sm font-semibold text-white">{t.embedH}</span>
                              </div>
                              <EmbedEditor value={ty.embed ?? {}} onChange={(v) => updateType(ty.id, { embed: v })} lang={lang} botAvatar={botAvatar} />
                            </div>

                            {/* Otázky */}
                            <div>
                              <div className="flex items-center justify-between">
                                <div>
                                  <span className="flex items-center gap-2 text-sm font-semibold text-white"><IconTerminal width={15} height={15} className="text-accent-300" />{t.questions}</span>
                                  <p className="mt-0.5 text-xs text-slate-500">{t.questionsHint}</p>
                                </div>
                                <button type="button" onClick={() => addQuestion(ty)} disabled={ty.questions.length >= 5} className="btn-ghost !py-1.5 !px-2.5 text-xs disabled:opacity-40"><IconPlus width={13} height={13} />{t.addQuestion}</button>
                              </div>
                              <div className="mt-3 space-y-2">
                                <AnimatePresence initial={false}>
                                  {ty.questions.map((q) => (
                                    <motion.div key={q.id} layout initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, height: 0 }} className="rounded-xl border border-white/10 bg-ink-800/60 p-3">
                                      <div className="flex items-center gap-2">
                                        <input value={q.label} maxLength={45} onChange={(e) => setQuestions(ty.id, ty.questions.map((x) => x.id === q.id ? { ...x, label: e.target.value } : x))} placeholder={t.qLabel} className="input-base !py-2 flex-1" />
                                        <button type="button" onClick={() => setQuestions(ty.id, ty.questions.filter((x) => x.id !== q.id))} className="grid h-8 w-8 shrink-0 place-items-center rounded-lg text-slate-500 hover:bg-red-500/10 hover:text-red-300"><IconX width={14} height={14} /></button>
                                      </div>
                                      <div className="mt-2 flex flex-wrap items-center gap-2">
                                        <input value={q.placeholder ?? ''} maxLength={100} onChange={(e) => setQuestions(ty.id, ty.questions.map((x) => x.id === q.id ? { ...x, placeholder: e.target.value } : x))} placeholder={t.qPlaceholder} className="input-base !py-1.5 flex-1 text-xs" />
                                        <select value={q.style} onChange={(e) => setQuestions(ty.id, ty.questions.map((x) => x.id === q.id ? { ...x, style: e.target.value as TicketQuestion['style'] } : x))} className="input-base !py-1.5 w-auto cursor-pointer text-xs">
                                          <option value="short">{t.qShort}</option><option value="paragraph">{t.qLong}</option>
                                        </select>
                                        <label className="flex cursor-pointer items-center gap-1.5 text-xs text-slate-300">
                                          <input type="checkbox" checked={q.required} onChange={(e) => setQuestions(ty.id, ty.questions.map((x) => x.id === q.id ? { ...x, required: e.target.checked } : x))} className="h-4 w-4 accent-brand-500" />{t.qRequired}
                                        </label>
                                      </div>
                                    </motion.div>
                                  ))}
                                </AnimatePresence>
                              </div>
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
        </section>

        {/* PANELY */}
        <section>
          <div className="flex items-end justify-between gap-3">
            <div>
              <h3 className="flex items-center gap-2 text-lg font-bold text-white"><IconMessage width={18} height={18} className="text-brand-300" />{t.panelsH}</h3>
              <p className="mt-1 text-sm text-slate-400">{t.panelsSub}</p>
            </div>
            <button type="button" onClick={addPanel} disabled={cfg.panels.length >= 4 || cfg.types.length === 0} className="btn-ghost shrink-0 !py-2 !px-3 text-sm disabled:opacity-40"><IconPlus width={15} height={15} />{t.addPanel}</button>
          </div>
          {cfg.types.length === 0 && <p className="mt-4 rounded-xl border border-white/10 bg-white/[0.02] px-4 py-3 text-sm text-slate-400">{t.noTypesYet}</p>}

          <div className="mt-4 space-y-4">
            <AnimatePresence initial={false}>
              {cfg.panels.map((p) => {
                const chosen = cfg.types.filter((ty) => p.typeIds.includes(ty.id));
                return (
                  <motion.div key={p.id} layout initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, height: 0 }} className="overflow-hidden rounded-2xl border border-white/10 bg-white/[0.03] p-4">
                    <div className="grid gap-5 lg:grid-cols-2">
                      <div className="space-y-4">
                        <div className="flex items-center justify-between">
                          <span className="text-sm font-semibold text-white">Panel</span>
                          <button type="button" onClick={() => setPanels(cfg.panels.filter((x) => x.id !== p.id))} title={t.removePanel} className="grid h-8 w-8 place-items-center rounded-lg text-slate-500 hover:bg-red-500/10 hover:text-red-300"><IconX width={15} height={15} /></button>
                        </div>
                        <Field label={t.panelTitle}><input value={p.title} maxLength={256} onChange={(e) => updatePanel(p.id, { title: e.target.value })} className="input-base" /></Field>
                        <Field label={t.panelDesc}><textarea value={p.description} maxLength={3000} rows={3} onChange={(e) => updatePanel(p.id, { description: e.target.value })} className="input-base resize-y text-[13px]" /></Field>
                        <Field label={t.panelColor}><input type="color" value={p.color ?? '#8b5cf6'} onChange={(e) => updatePanel(p.id, { color: e.target.value })} className="h-10 w-16 cursor-pointer rounded-lg border border-white/10 bg-transparent" /></Field>
                        <Field label={t.panelTypes} hint={t.panelTypesHint}>
                          <div className="flex flex-wrap gap-2">
                            {cfg.types.map((ty) => {
                              const active = p.typeIds.includes(ty.id);
                              return (
                                <button key={ty.id} type="button" onClick={() => updatePanel(p.id, { typeIds: active ? p.typeIds.filter((x) => x !== ty.id) : [...p.typeIds, ty.id].slice(0, 5) })}
                                  className={`cursor-pointer rounded-lg border px-2.5 py-1.5 text-xs transition-colors ${active ? 'border-brand-400/60 bg-brand-500/20 text-brand-100' : 'border-white/10 bg-white/5 text-slate-400 hover:text-white'}`}>{ty.emoji} {ty.name}</button>
                              );
                            })}
                          </div>
                        </Field>
                      </div>

                      <div className="space-y-4">
                        <div>
                          <span className="block text-sm font-medium text-slate-200">{t.preview}</span>
                          <div className="mt-2 flex gap-3 rounded-xl border border-white/10 bg-[#313338] p-4">
                            <div className="w-1 shrink-0 rounded-full" style={{ background: p.color ?? '#8b5cf6' }} />
                            <div className="min-w-0 flex-1">
                              <div className="font-semibold text-white">{p.title || t.defPanelTitle}</div>
                              <div className="mt-1 whitespace-pre-wrap text-sm text-slate-300">{p.description || t.defPanelDesc}</div>
                              <div className="mt-3 flex flex-wrap gap-2">
                                {(chosen.length ? chosen : [{ id: 'x', name: 'Ticket', emoji: '🎫', buttonStyle: 'primary' } as TicketType]).slice(0, 5).map((ty) => (
                                  <span key={ty.id} className="rounded-md px-3 py-1.5 text-xs font-semibold text-white" style={{ background: BTN_COLORS[ty.buttonStyle] }}>{ty.emoji} {ty.name}</span>
                                ))}
                              </div>
                            </div>
                          </div>
                        </div>
                        <Field label={t.deployTo}>
                          <div className="flex flex-wrap items-center gap-2">
                            <ResourceSelect value={deployTarget[p.id] ?? p.channelId ?? ''} onChange={(value) => setDeployTarget((d) => ({...d,[p.id]:value}))} options={textChannels} label={t.log} prefix="#"/>
                            <button type="button" onClick={() => doDeploy(p.id)} disabled={pending} className="btn-primary shrink-0 !py-2.5 disabled:opacity-50"><IconRocket width={15} height={15} />{deployingId === p.id ? t.saving : p.messageId ? t.deployed : t.deploy}</button>
                          </div>
                        </Field>
                      </div>
                    </div>
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </div>
        </section>

        {/* GLOBÁLNÍ CHOVÁNÍ */}
        <section className="card-toned" style={{ '--tone-from': '#fb7185' } as React.CSSProperties}>
          <div className="flex items-start gap-3.5">
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-rose-500/15 text-rose-300 ring-1 ring-rose-400/30"><IconShield width={20} height={20} /></span>
            <div><h3 className="text-lg font-semibold text-white">{t.globalH}</h3><p className="mt-0.5 text-sm text-slate-400">{t.globalSub}</p></div>
          </div>

          <div className="mt-5 space-y-5">
            <div className="flex items-center justify-between gap-4 rounded-xl border border-white/10 p-4"><div><h4 className="font-semibold">{lang === 'cs' ? 'Přejmenování ticketů' : 'Ticket renaming'}</h4><p className="mt-1 text-sm text-slate-400">{lang === 'cs' ? 'Podpora může použít /ticketrename. Přehled autora a řešitele je dostupný přes /ticketinfo.' : 'Support can use /ticketrename. View the author and assignee with /ticketinfo.'}</p></div><Toggle on={cfg.allowRename ?? false} onChange={v => setCfg(c => ({...c, allowRename:v}))}/></div>
            <Field label={t.closePerm}>
              <div className="inline-flex rounded-xl border border-white/10 bg-ink-800 p-1">
                {(['everyone', 'support'] as const).map((v) => (
                  <button key={v} type="button" onClick={() => setCfg((c) => ({ ...c, closePermission: v }))}
                    className={`cursor-pointer rounded-lg px-3.5 py-2 text-sm font-medium transition-colors ${cfg.closePermission === v ? 'bg-brand-500 text-white' : 'text-slate-400 hover:text-white'}`}>
                    {v === 'everyone' ? t.closeEveryone : t.closeSupport}
                  </button>
                ))}
              </div>
              <p className="mt-2 text-xs text-slate-500">{t.confirmNote}</p>
            </Field>

            <Field label={t.autoClose} hint={t.autoCloseHint}>
              <div className="flex items-center gap-2">
                <input type="number" min={0} max={720} value={cfg.autoCloseHours ?? 0} onChange={(e) => setCfg((c) => ({ ...c, autoCloseHours: Math.max(0, Math.min(720, Number(e.target.value) || 0)) }))} className="input-base w-28" />
                <span className="text-sm text-slate-400">{t.hours}</span>
              </div>
            </Field>
          </div>
        </section>

        {/* SUPPORT HOURS */}
        <section className="card-toned" style={{ '--tone-from': '#38bdf8' } as React.CSSProperties}>
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-start gap-3.5">
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-sky-500/15 text-sky-300 ring-1 ring-sky-400/30"><IconClock width={20} height={20} /></span>
              <div><h3 className="text-lg font-semibold text-white">{t.hoursH}</h3><p className="mt-0.5 text-sm text-slate-400">{t.hoursSub}</p></div>
            </div>
            <Toggle on={sh.enabled} onChange={(v) => setSH({ enabled: v })} />
          </div>

          <div className={sh.enabled ? 'mt-5 space-y-4' : 'mt-5 space-y-4 pointer-events-none opacity-50'}>
            <div className="max-w-xs">
              <Field label={t.timezone}>
                <select value={sh.timezone} onChange={(e) => setSH({ timezone: e.target.value })} className="input-base cursor-pointer">
                  {TIMEZONES.map((tz) => <option key={tz} value={tz}>{tz}</option>)}
                </select>
              </Field>
            </div>

            <div className="space-y-2">
              {sh.days.map((d, i) => (
                <div key={i} className="flex flex-wrap items-center gap-3 rounded-xl border border-white/10 bg-ink-800/50 px-3 py-2">
                  <span className="w-24 text-sm font-medium text-slate-200">{t.days[i]}</span>
                  <label className="flex cursor-pointer items-center gap-1.5 text-xs text-slate-400">
                    <input type="checkbox" checked={d.closed} onChange={(e) => setSH({ days: sh.days.map((x, j) => j === i ? { ...x, closed: e.target.checked } : x) })} className="h-4 w-4 accent-brand-500" />{t.closedDay}
                  </label>
                  <div className={`flex items-center gap-2 ${d.closed ? 'opacity-40' : ''}`}>
                    <span className="text-xs text-slate-500">{t.from}</span>
                    <input type="time" value={d.from} disabled={d.closed} onChange={(e) => setSH({ days: sh.days.map((x, j) => j === i ? { ...x, from: e.target.value } : x) })} className="input-base !py-1.5 w-auto" />
                    <span className="text-xs text-slate-500">{t.to}</span>
                    <input type="time" value={d.to} disabled={d.closed} onChange={(e) => setSH({ days: sh.days.map((x, j) => j === i ? { ...x, to: e.target.value } : x) })} className="input-base !py-1.5 w-auto" />
                  </div>
                </div>
              ))}
            </div>

            <Field label={t.hoursMsg} hint={t.hoursMsgHint}>
              <textarea value={sh.message} maxLength={2000} rows={3} onChange={(e) => setSH({ message: e.target.value })} placeholder={t.defHoursMsg} className="input-base resize-y text-[13px]" />
            </Field>
          </div>
        </section>
      </div>

      {/* Uložit vše */}
      <div className="sticky bottom-4 z-10 flex flex-wrap items-center gap-4 rounded-2xl border border-white/10 bg-ink-900/80 px-5 py-3 backdrop-blur-xl">
        {saveVisibility.dirty && <button type="button" className="btn-ghost" disabled={pending} onClick={()=>{setCfg(saveVisibility.discard());setStatus(null);}}>{lang==='cs'?'Zrušit změny':'Discard changes'}</button>}
        <button style={!saveVisibility.visible?{display:'none'}:undefined} type="button" onClick={save} disabled={pending} className="btn-primary disabled:opacity-60"><IconSave width={16} height={16} />{pending ? t.saving : t.save}</button>
        <AnimatePresence>
          {status && (
            <motion.span initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0 }} role="status" className={`text-sm ${status.ok ? 'text-emerald-400' : 'text-red-400'}`}>
              {status.ok ? '✅ ' : '⚠️ '}{status.message}
            </motion.span>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
