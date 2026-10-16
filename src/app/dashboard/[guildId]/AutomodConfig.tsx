'use client';

import { useState, useTransition } from 'react';
import type { SimpleChannel, SimpleRole } from '@/lib/discord';
import type { AutomodConfig as TAutomod } from '@/lib/redis';
import type { Locale } from '@/lib/i18n';
import { saveAutomod } from './mod-actions';
import { Toggle, Field, RuleRow, NumInput, ChipMultiSelect, SaveBar } from './FeatureControls';
import { IconShield, IconExternal, IconMessage, IconTag, IconTerminal, IconAlert, IconSparkles, IconZap, IconX, IconPlus } from '@/components/icons';

const T = {
  cs: {
    enable: 'Ochrana chatu', enableHint: 'Nastav pravidla jednou. Pogxyz pak pomůže udržet konverzaci v klidu.',
    mode: 'Jak má ochrana reagovat?', monitor: 'Nejdřív vyzkoušet', monitorD: 'Porušení pouze zaznamená do historie moderace. Zprávy i členové zůstanou bez zásahu.',
    enforce: 'Aktivně chránit', enforceD: 'Závadné zprávy smaže. Podle nastavení může přidat varování nebo timeout.',
    trial: 'Testovací režim: bot nic nemaže, nevaruje ani neumlčuje. V historii moderace najdeš zachycené případy; opakování jednoho člena se zaznamená nejvýše jednou za 10 sekund.',
    preset: 'Připravit doporučený základ', presetHint: 'Připraví mírné filtry spamu a testovací režim. Ochranu samotnou nezapne a nic neuloží.',
    presetReady: 'Základ je připravený. Projdi limity a výjimky, pak změny ulož.',
    activeRules: 'aktivních pravidel', disabledHint: 'Pravidla můžeš připravit i teď. Bot je začne kontrolovat, až ochranu zapneš a uložíš.',
    limitsH: 'Limity zpráv a opakování', limitsSub: 'Vyber limity podle běžné konverzace na svém serveru.',
    attachments: 'Přílohy', attachmentsD: 'Zasáhne, když zpráva obsahuje více příloh než povolený počet.',
    maxLength: 'Délka zprávy', maxLengthD: 'Zasáhne po překročení počtu znaků. Hodí se proti dlouhým kopírovaným textům.',
    scope: 'Kde počítat opakování', server: 'Napříč serverem', channel: 'V každém kanálu zvlášť',
    guide: 'Jak ochranu bezpečně nastavit',
    steps: ['Vyber pravidla nebo připrav doporučený základ. Přidej výjimky pro kanály, kde jsou dlouhé texty či odkazy běžné.', 'Zapni ochranu v testovacím režimu a ulož změny. V historii moderace sleduj, zda pravidla nezachytávají běžné zprávy.', 'Uprav limity podle výsledků. Až budeš spokojený, přepni na aktivní ochranu a znovu ulož.'],
    permissions: 'Pro mazání potřebuje bot Spravovat zprávy, pro timeout Moderovat členy a vyšší roli než daný člen.',
    on: 'Zapnuto', off: 'Vypnuto',
    action: 'Co udělat při porušení', aDelete: 'Smazat zprávu', aWarn: 'Smazat + varovat', aMute: 'Smazat + umlčet',
    muteMin: 'Délka umlčení (min)',
    rulesH: 'Pravidla', rulesSub: 'Zapni si, co chceš hlídat. U některých pravidel nastav i hodnotu.',
    invites: 'Discord pozvánky', invitesD: 'Blokuje discord.gg / invite odkazy.',
    links: 'Odkazy', linksD: 'Blokuje odkazy kromě povolených domén.',
    everyone: '@everyone / @here', everyoneD: 'Blokuje pokusy o hromadné zmínky.',
    duplicate: 'Opakované zprávy', duplicateD: 'Hlídá opakování stejné zprávy v nastaveném čase.',
    zalgo: 'Zalgo text', zalgoD: 'Blokuje „poškozený" text s přemírou znaků.',
    massMention: 'Hromadné zmínky', massMentionD: 'Zasáhne při tomto počtu zmínek členů a rolí nebo vyšším.',
    emoji: 'Emoji spam', emojiD: 'Zasáhne při tomto počtu emoji nebo vyšším.',
    newlines: 'Mnoho odřádkování', newlinesD: 'Zasáhne při tomto počtu zalomení řádku nebo vyšším.',
    caps: 'CAPS LOCK', capsD: 'Max. % velkých písmen (u zpráv 10+ znaků).',
    spam: 'Anti-spam', spamD: 'Max. počet zpráv za daný počet sekund.',
    msgs: 'zpráv', secs: 'sekund', maxLabel: 'max',
    badWords: 'Zakázaná slova', badWordsHint: 'Kontroluje výraz i uvnitř delšího slova. Začni krátkým seznamem a ověř ho v testovacím režimu. Enter přidá.',
    badWordsPh: 'napiš slovo a stiskni Enter',
    exemptH: 'Výjimky', exemptSub: 'Role a kanály, kterých se automod netýká. (Admini a moderátoři jsou vyňati vždy.)',
    ignoredRoles: 'Vyňaté role', ignoredChannels: 'Vyňaté kanály', noRoles: 'Žádné role.', noChannels: 'Žádné kanály.',
    save: 'Uložit automod', saving: 'Ukládám…',
  },
  en: {
    enable: 'Chat protection', enableHint: 'Set your rules once. Pogxyz helps keep the conversation welcoming.',
    mode: 'How should protection respond?', monitor: 'Try it first', monitorD: 'Only records detections in moderation history. Messages and members are left untouched.',
    enforce: 'Enforce rules', enforceD: 'Removes violating messages. Can also warn or time out members based on your settings.',
    trial: 'Trial mode: no messages are deleted and no warnings or timeouts are issued. Detections appear in moderation history, at most once per member every 10 seconds.',
    preset: 'Prepare a recommended starting point', presetHint: 'Sets moderate spam filters and trial mode. Does not enable protection or save anything.',
    presetReady: 'Your starting point is ready. Review the limits and exemptions, then save your changes.',
    activeRules: 'active rules', disabledHint: 'You can prepare your rules now. The bot starts checking them after you enable protection and save.',
    limitsH: 'Message limits and repetition', limitsSub: 'Choose limits that fit your server’s everyday conversations.',
    attachments: 'Attachments', attachmentsD: 'Triggers when a message contains more attachments than allowed.',
    maxLength: 'Message length', maxLengthD: 'Triggers when the character limit is exceeded. Useful against long copied messages.',
    scope: 'Where to count repeats', server: 'Across the server', channel: 'Separately in each channel',
    guide: 'How to set up protection safely',
    steps: ['Choose your rules or prepare the recommended starting point. Exempt channels where long messages or links are expected.', 'Enable protection in trial mode and save. Check moderation history to see whether normal messages are being detected.', 'Adjust limits based on the results. When you are happy with them, switch to enforcement and save again.'],
    permissions: 'The bot needs Manage Messages to delete messages, and Moderate Members plus a higher role to time out a member.',
    on: 'On', off: 'Off',
    action: 'Action on violation', aDelete: 'Delete message', aWarn: 'Delete + warn', aMute: 'Delete + mute',
    muteMin: 'Mute duration (min)',
    rulesH: 'Rules', rulesSub: 'Enable what you want to watch. Some rules also take a value.',
    invites: 'Discord invites', invitesD: 'Blocks discord.gg / invite links.',
    links: 'Links', linksD: 'Blocks links except allowed domains.',
    everyone: '@everyone / @here', everyoneD: 'Blocks mass-mention attempts.',
    duplicate: 'Duplicate messages', duplicateD: 'Checks repeated messages within the configured window.',
    zalgo: 'Zalgo text', zalgoD: 'Blocks “corrupted” text with excessive marks.',
    massMention: 'Mass mentions', massMentionD: 'Triggers at this many mentioned members and roles, or more.',
    emoji: 'Emoji spam', emojiD: 'Triggers at this many emoji, or more.',
    newlines: 'Excessive line breaks', newlinesD: 'Triggers at this many line breaks, or more.',
    caps: 'CAPS LOCK', capsD: 'Max % of uppercase (messages 10+ chars).',
    spam: 'Anti-spam', spamD: 'Max messages within a number of seconds.',
    msgs: 'msgs', secs: 'seconds', maxLabel: 'max',
    badWords: 'Blocked words', badWordsHint: 'Matches the phrase even inside a longer word. Start with a short list and check it in trial mode. Enter adds.',
    badWordsPh: 'type a word and press Enter',
    exemptH: 'Exemptions', exemptSub: 'Roles and channels automod ignores. (Admins and mods are always exempt.)',
    ignoredRoles: 'Exempt roles', ignoredChannels: 'Exempt channels', noRoles: 'No roles.', noChannels: 'No channels.',
    save: 'Save automod', saving: 'Saving…',
  },
} as const;

const DEFAULT: TAutomod = {
  mode: 'enforce', duplicateScope: 'server',
  scanEdits: true, allowedDomains: [], duplicateWindowSec: 15, duplicateLimit: 3, punishmentThreshold: 1, violationWindowSec: 60, actionCooldownSec: 15,
  enabled: false, action: 'delete', muteMinutes: 10, ignoredRoles: [], ignoredChannels: [],
  rules: { invites: false, links: false, everyone: false, duplicate: false, zalgo: false, massMention: 0, emoji: 0, newlines: 0, spam: { messages: 0, seconds: 5 }, caps: 0, badWords: [], attachments: 0, maxLength: 0 },
};

export function AutomodConfig({ guildId, initial, roles, textChannels, lang }: { guildId: string; initial?: TAutomod; roles: SimpleRole[]; textChannels: SimpleChannel[]; lang: Locale }) {
  const t = T[lang];
  const seed: TAutomod = {
    ...DEFAULT, ...initial,
    ignoredRoles: initial?.ignoredRoles ?? [], ignoredChannels: initial?.ignoredChannels ?? [],
    rules: { ...DEFAULT.rules, ...initial?.rules, spam: { ...DEFAULT.rules.spam, ...initial?.rules?.spam }, badWords: initial?.rules?.badWords ?? [] },
  };
  const [cfg, setCfg] = useState<TAutomod>(seed);
  const [domainDraft, setDomainDraft] = useState((seed.allowedDomains ?? []).join('\n'));
  const [wordDraft, setWordDraft] = useState('');
  const [presetApplied, setPresetApplied] = useState(false);
  const [status, setStatus] = useState<{ ok: boolean; message: string } | null>(null);
  const [pending, startTransition] = useTransition();

  const setRule = <K extends keyof TAutomod['rules']>(k: K, v: TAutomod['rules'][K]) => setCfg((c) => ({ ...c, rules: { ...c.rules, [k]: v } }));
  const addWord = () => {
    const w = wordDraft.trim().toLowerCase();
    if (!w || cfg.rules.badWords.includes(w) || cfg.rules.badWords.length >= 200) return setWordDraft('');
    setRule('badWords', [...cfg.rules.badWords, w]);
    setWordDraft('');
  };
  const save = () => startTransition(async () => setStatus(await saveAutomod(guildId, {...cfg, allowedDomains: domainDraft.split(/[\n,]+/).map(v=>v.trim().toLowerCase()).filter(Boolean)})));

  const r = cfg.rules;
  const monitor = cfg.mode === 'monitor';
  const ruleCount = [r.invites,r.links,r.everyone,r.duplicate,r.zalgo,r.massMention>0,r.emoji>0,r.newlines>0,r.spam.messages>0,r.caps>0,r.badWords.length>0,(r.attachments??0)>0,(r.maxLength??0)>0].filter(Boolean).length;
  const preset = () => {
    setCfg(c=>({...c,mode:'monitor',duplicateScope:'server',duplicateLimit:3,duplicateWindowSec:15,scanEdits:true,rules:{...c.rules,duplicate:true,everyone:true,spam:{messages:6,seconds:5},massMention:6,attachments:5,maxLength:1800}}));
    setPresetApplied(true);setStatus(null);
  };

  return (
    <div className="space-y-6">
      {/* Master */}
      <div className="card">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-brand-500/15 text-brand-300"><IconShield width={20} height={20} /></span>
            <div><h2 className="text-lg font-semibold text-white">{t.enable}</h2><p className="mt-0.5 text-sm text-slate-400">{t.enableHint}</p></div>
          </div>
          <div className="flex items-center gap-3">
            <Toggle label={t.enable} on={cfg.enabled} onChange={(v) => setCfg((c) => ({ ...c, enabled: v }))} />
            <span className={`text-sm font-semibold ${cfg.enabled ? 'text-emerald-300' : 'text-slate-500'}`}>{cfg.enabled ? t.on : t.off}</span>
          </div>
        </div>
        <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-white/10 pt-4 text-sm"><span className="rounded-lg bg-white/5 px-3 py-1.5 text-slate-300">{ruleCount} {t.activeRules}</span><span className={`rounded-lg px-3 py-1.5 ${monitor?'bg-amber-400/10 text-amber-300':'bg-brand-500/10 text-brand-300'}`}>{monitor?t.monitor:t.enforce}</span></div>
        {!cfg.enabled&&<p className="mt-3 text-sm leading-relaxed text-slate-400">{t.disabledHint}</p>}
      </div>

      <fieldset disabled={pending} className="space-y-6 min-w-0">
        <section className="card space-y-5">
          <h3 className="text-lg font-semibold text-white">{t.mode}</h3>
          <div className="grid gap-3 sm:grid-cols-2">
            {(['monitor','enforce'] as const).map(mode=><button key={mode} type="button" aria-pressed={cfg.mode===mode} onClick={()=>setCfg(c=>({...c,mode}))} className={`rounded-xl border p-4 text-left transition-colors ${cfg.mode===mode?'border-brand-400/50 bg-brand-500/10':'border-white/10 bg-white/[0.02] hover:border-white/25'}`}><span className="block font-semibold text-white">{t[mode]}</span><span className="mt-2 block text-sm leading-relaxed text-slate-400">{mode==='monitor'?t.monitorD:t.enforceD}</span></button>)}
          </div>
          {monitor&&<p className="rounded-xl border border-amber-400/20 bg-amber-400/[0.07] p-4 text-sm leading-relaxed text-amber-200">{t.trial}</p>}
          <div className="flex flex-wrap items-center gap-3 border-t border-white/10 pt-4"><button type="button" className="btn-ghost" onClick={preset}><IconSparkles width={17} height={17}/>{t.preset}</button><p className="max-w-md text-sm leading-relaxed text-slate-400">{t.presetHint}</p></div>
          {presetApplied&&<p role="status" className="text-sm text-brand-300">{t.presetReady}</p>}
        </section>
        {/* Akce */}
        <details className="card" open={!monitor}>
          <summary className="mb-4 cursor-pointer text-lg font-semibold text-white">{lang==='cs'?'Reakce a tresty':'Actions and penalties'}</summary>
          {monitor&&<p className="mb-4 text-sm text-slate-400">{lang==='cs'?'Tato reakce se použije až po přepnutí na aktivní ochranu.':'This action is used only after switching to enforcement.'}</p>}
          <Field label={t.action}>
            <div className="flex flex-wrap items-center gap-3">
              <div className="inline-flex flex-wrap gap-1 rounded-xl border border-white/10 bg-ink-800 p-1">
                {(['delete', 'warn', 'mute'] as const).map((a) => (
                  <button key={a} type="button" aria-pressed={cfg.action===a} onClick={() => setCfg((c) => ({ ...c, action: a }))} className={`cursor-pointer rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${cfg.action === a ? 'bg-brand-500 text-white' : 'text-slate-400 hover:text-white'}`}>
                    {a === 'delete' ? t.aDelete : a === 'warn' ? t.aWarn : t.aMute}
                  </button>
                ))}
              </div>
              {cfg.action === 'mute' && (
                <span className="flex items-center gap-2 text-sm text-slate-400">
                  {t.muteMin}: <NumInput value={cfg.muteMinutes} onChange={(v) => setCfg((c) => ({ ...c, muteMinutes: v }))} min={1} max={40320} />
                </span>
              )}
            </div>
          </Field>
        </details>

        <section className="card space-y-5">
          <h3 className="text-lg font-semibold">{lang==='cs'?'Průběh kontroly':'Detection and enforcement'}</h3>
          <p className="text-sm leading-relaxed text-slate-400">{lang==='cs'?'Při aktivní ochraně se závadné zprávy mažou ihned. Počet porušení určuje, kdy přidat varování nebo timeout. Rozestup brání opakovanému trestání během jednoho náporu. Testovací režim pouze zapisuje do historie.':'When enforcing rules, violating messages are removed immediately. The threshold controls when to warn or time out. A cooldown prevents repeated penalties during one burst. Trial mode only records detections in history.'}</p>
          <div className="grid gap-5 sm:grid-cols-3">
          <Field label={lang==='cs'?'Porušení před trestem':'Violations before penalty'}><NumInput value={cfg.punishmentThreshold??1} min={1} max={20} onChange={v=>setCfg(c=>({...c,punishmentThreshold:v}))}/></Field>
          <Field label={lang==='cs'?'Počítat za (s)':'Count within (s)'}><NumInput value={cfg.violationWindowSec??60} min={10} max={300} onChange={v=>setCfg(c=>({...c,violationWindowSec:v}))}/></Field>
          <Field label={lang==='cs'?'Rozestup trestů (s)':'Penalty cooldown (s)'}><NumInput value={cfg.actionCooldownSec??15} min={5} max={300} onChange={v=>setCfg(c=>({...c,actionCooldownSec:v}))}/></Field>
          <Field label={lang==='cs'?'Počet stejných zpráv':'Duplicate count'}><NumInput value={cfg.duplicateLimit??3} min={2} max={10} onChange={v=>setCfg(c=>({...c,duplicateLimit:v}))}/></Field>
          <Field label={lang==='cs'?'Opakování během (s)':'Duplicate window (s)'}><NumInput value={cfg.duplicateWindowSec??15} min={5} max={120} onChange={v=>setCfg(c=>({...c,duplicateWindowSec:v}))}/></Field>
          <Field label={lang==='cs'?'Kontrolovat úpravy zpráv':'Check edited messages'}><Toggle label={lang==='cs'?'Kontrolovat úpravy zpráv':'Check edited messages'} on={cfg.scanEdits!==false} onChange={v=>setCfg(c=>({...c,scanEdits:v}))}/></Field>
          <Field label={t.scope}><select aria-label={t.scope} className="input-base w-full" value={cfg.duplicateScope??'server'} onChange={e=>setCfg(c=>({...c,duplicateScope:e.target.value as 'server'|'channel'}))}><option value="server">{t.server}</option><option value="channel">{t.channel}</option></select></Field>
          </div>
          <Field label={lang==='cs'?'Povolené domény':'Allowed domains'} hint={lang==='cs'?'Jedna doména na řádek, bez https://. Platí i pro subdomény. Pravidlo Discord pozvánek platí samostatně.':'One domain per line, without https://. Includes subdomains. The Discord invite rule is separate.'}><textarea aria-label={lang==='cs'?'Povolené domény':'Allowed domains'} className="input-base" rows={3} placeholder="youtube.com" value={domainDraft} onChange={e=>setDomainDraft(e.target.value)}/></Field>
        </section>
        <section className="card">
          <h3 className="text-lg font-semibold text-white">{t.limitsH}</h3><p className="mt-1 text-sm text-slate-400">{t.limitsSub}</p>
          <div className="mt-5 grid gap-3 lg:grid-cols-2">
            <RuleRow icon={<IconPlus width={17}/>} title={t.attachments} desc={t.attachmentsD} on={(r.attachments??0)>0} onToggle={on=>setRule('attachments',on?5:0)} right={<label className="flex items-center gap-2 text-xs text-slate-400"><span>{t.maxLabel}</span><NumInput value={r.attachments??0} min={1} max={10} onChange={value=>setRule('attachments',value)}/><span className="sr-only">{t.attachments}</span></label>}/>
            <RuleRow icon={<IconMessage width={17}/>} title={t.maxLength} desc={t.maxLengthD} on={(r.maxLength??0)>0} onToggle={on=>setRule('maxLength',on?1800:0)} right={<label className="flex items-center gap-2 text-xs text-slate-400"><span>{t.maxLabel}</span><NumInput value={r.maxLength??0} min={100} max={4000} onChange={value=>setRule('maxLength',value)}/><span className="sr-only">{t.maxLength}</span></label>}/>
          </div>
        </section>
        {/* Pravidla */}
        <section className="card">
          <h3 className="text-lg font-semibold text-white">{t.rulesH}</h3>
          <p className="mt-1 text-sm text-slate-400">{t.rulesSub}</p>
          <div className="mt-4 grid gap-2.5 lg:grid-cols-2">
            <RuleRow icon={<IconExternal width={16} height={16} />} title={t.invites} desc={t.invitesD} on={r.invites} onToggle={(v) => setRule('invites', v)} />
            <RuleRow icon={<IconExternal width={16} height={16} />} title={t.links} desc={t.linksD} on={r.links} onToggle={(v) => setRule('links', v)} />
            <RuleRow icon={<IconAlert width={16} height={16} />} title={t.everyone} desc={t.everyoneD} on={r.everyone} onToggle={(v) => setRule('everyone', v)} />
            <RuleRow icon={<IconMessage width={16} height={16} />} title={t.duplicate} desc={t.duplicateD} on={r.duplicate} onToggle={(v) => setRule('duplicate', v)} />
            <RuleRow icon={<IconSparkles width={16} height={16} />} title={t.zalgo} desc={t.zalgoD} on={r.zalgo} onToggle={(v) => setRule('zalgo', v)} />
            <RuleRow icon={<IconTag width={16} height={16} />} title={t.massMention} desc={t.massMentionD} on={r.massMention > 0} onToggle={(v) => setRule('massMention', v ? 5 : 0)}
              right={<span className="flex items-center gap-1 text-xs text-slate-400">{t.maxLabel} <NumInput value={r.massMention} onChange={(v) => setRule('massMention', v)} min={1} max={50} /></span>} />
            <RuleRow icon={<IconSparkles width={16} height={16} />} title={t.emoji} desc={t.emojiD} on={r.emoji > 0} onToggle={(v) => setRule('emoji', v ? 8 : 0)}
              right={<span className="flex items-center gap-1 text-xs text-slate-400">{t.maxLabel} <NumInput value={r.emoji} onChange={(v) => setRule('emoji', v)} min={1} max={100} /></span>} />
            <RuleRow icon={<IconTerminal width={16} height={16} />} title={t.newlines} desc={t.newlinesD} on={r.newlines > 0} onToggle={(v) => setRule('newlines', v ? 10 : 0)}
              right={<span className="flex items-center gap-1 text-xs text-slate-400">{t.maxLabel} <NumInput value={r.newlines} onChange={(v) => setRule('newlines', v)} min={1} max={100} /></span>} />
            <RuleRow icon={<IconZap width={16} height={16} />} title={t.caps} desc={t.capsD} on={r.caps > 0} onToggle={(v) => setRule('caps', v ? 70 : 0)}
              right={<span className="flex items-center gap-1 text-xs text-slate-400"><NumInput value={r.caps} onChange={(v) => setRule('caps', v)} min={1} max={100} /> %</span>} />
            <RuleRow icon={<IconShield width={16} height={16} />} title={t.spam} desc={t.spamD} on={r.spam.messages > 0} onToggle={(v) => setRule('spam', { messages: v ? 5 : 0, seconds: r.spam.seconds || 5 })}
              right={
                <span className="flex items-center gap-1 text-xs text-slate-400">
                  <NumInput value={r.spam.messages} onChange={(v) => setRule('spam', { ...r.spam, messages: v })} min={1} max={50} /> {t.msgs} /
                  <NumInput value={r.spam.seconds} onChange={(v) => setRule('spam', { ...r.spam, seconds: v })} min={1} max={60} /> s
                </span>
              } />
          </div>
        </section>

        {/* Zakázaná slova */}
        <section className="card">
          <Field label={t.badWords} hint={t.badWordsHint}>
            <div className="flex gap-2">
              <input aria-label={t.badWords} maxLength={60} value={wordDraft} onChange={(e) => setWordDraft(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addWord(); } }} placeholder={t.badWordsPh} className="input-base min-w-0 flex-1" />
              <button type="button" aria-label={lang==='cs'?'Přidat výraz':'Add phrase'} disabled={!wordDraft.trim()||r.badWords.length>=200} onClick={addWord} className="btn-ghost !px-3"><IconPlus width={15} height={15} /></button>
            </div>
            {r.badWords.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-1.5">
                {r.badWords.map((w) => (
                  <span key={w} className="inline-flex items-center gap-1.5 rounded-lg border border-rose-400/25 bg-rose-500/10 px-2 py-1 text-xs text-rose-200">
                    {w}
                    <button type="button" aria-label={`${lang==='cs'?'Odebrat':'Remove'}: ${w}`} onClick={() => setRule('badWords', r.badWords.filter((x) => x !== w))} className="p-1 text-rose-300/70 hover:text-rose-100"><IconX width={12} height={12} /></button>
                  </span>
                ))}
              </div>
            )}
          </Field>
        </section>

        {/* Výjimky */}
        <section className="card">
          <h3 className="text-lg font-semibold text-white">{t.exemptH}</h3>
          <p className="mt-1 text-sm text-slate-400">{t.exemptSub}</p>
          <div className="mt-4 grid gap-5 sm:grid-cols-2">
            <Field label={t.ignoredRoles}>
              <ChipMultiSelect options={roles} selected={cfg.ignoredRoles} onChange={(v) => setCfg((c) => ({ ...c, ignoredRoles: v }))} empty={t.noRoles} prefix="@" />
            </Field>
            <Field label={t.ignoredChannels}>
              <ChipMultiSelect options={textChannels} selected={cfg.ignoredChannels} onChange={(v) => setCfg((c) => ({ ...c, ignoredChannels: v }))} empty={t.noChannels} prefix="#" />
            </Field>
          </div>
        </section>
        <details className="card"><summary className="cursor-pointer text-base font-semibold text-white">{t.guide}</summary><ol className="mt-5 space-y-4">{t.steps.map((step,index)=><li key={step} className="flex gap-3 text-sm leading-relaxed text-slate-300"><span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-brand-500/15 text-xs font-semibold text-brand-300">{index+1}</span><span>{step}</span></li>)}</ol><p className="mt-5 border-t border-white/10 pt-4 text-sm leading-relaxed text-slate-400">{t.permissions}</p></details>
      </fieldset>

      <SaveBar onDiscard={value=>{setCfg(value.cfg);setDomainDraft(value.domainDraft);setWordDraft('');setStatus(null);setPresetApplied(false);}} value={{cfg,domainDraft}} onSave={save} pending={pending} saveLabel={t.save} savingLabel={t.saving} status={status} />
    </div>
  );
}
