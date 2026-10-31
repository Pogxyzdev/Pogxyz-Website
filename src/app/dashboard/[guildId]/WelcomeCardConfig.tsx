'use client';
import { useState, useTransition } from 'react';
import { saveWelcomeCardAction, type FeatureResult } from './community-actions';
import { Section, SettingRow, SwitchRow, SaveBar, StatusPill, Field } from './FeatureControls';
import { IconImage, IconPalette, IconMessage } from '@/components/icons';
import type { WelcomeCardConfig as WConfig, WelcomeCardTheme } from '@/lib/redis';
import type { Locale } from '@/lib/i18n';

// Barvy motivů odpovídají Main Bot/welcome-card.js (THEMES).
const THEMES: Record<Exclude<WelcomeCardTheme, 'custom'>, { stops: string[]; glow: string[]; accent: string; cs: string; en: string }> = {
  aurora: { stops: ['#1c1033', '#2b1658', '#0f1b3d'], glow: ['#8b5cf6', '#22d3ee'], accent: '#a78bfa', cs: 'Polární záře', en: 'Aurora' },
  midnight: { stops: ['#05070d', '#0d1424', '#111827'], glow: ['#3b82f6', '#1e293b'], accent: '#60a5fa', cs: 'Půlnoc', en: 'Midnight' },
  sunset: { stops: ['#2a0f1f', '#5b1d33', '#7c2d12'], glow: ['#fb923c', '#f43f5e'], accent: '#fdba74', cs: 'Západ slunce', en: 'Sunset' },
  forest: { stops: ['#04140f', '#0b2a1f', '#123826'], glow: ['#34d399', '#065f46'], accent: '#6ee7b7', cs: 'Les', en: 'Forest' },
  halloween: { stops: ['#0b0907', '#1c1109', '#2b1408'], glow: ['#f27a24', '#7c2d12'], accent: '#ff9b43', cs: 'Halloween 🎃', en: 'Halloween 🎃' },
};

const DEFAULTS: WConfig = { enabled: false, theme: 'aurora', backgroundUrl: null, accentColor: null, overline: 'NOVÝ ČLEN', title: 'Vítej, {username}!', subtitle: 'Jsi náš {count}. člen na serveru {server}' };

const T = {
  cs: {
    title: 'Uvítací obrázek', sub: 'Ke každé uvítací zprávě bot přiloží kartu s avatarem nového člena. Posílá se do uvítacího kanálu z nastavení výše.',
    master: 'Přikládat obrázek', masterHint: 'Bot potřebuje v uvítacím kanálu oprávnění Přikládat soubory.',
    look: 'Vzhled', lookSub: 'Vyber motiv nebo nahraj vlastní pozadí.',
    custom: 'Vlastní pozadí', bgUrl: 'Odkaz na obrázek pozadí', bgHint: 'Přímý odkaz na PNG/JPG/WebP (https://…), ideálně 1100 × 440 px. Bot pozadí ztmaví, aby byl text čitelný.',
    accent: 'Barva zvýraznění', accentHint: 'Rámeček avataru, štítek a linka. Prázdné = barva motivu.', reset: 'Barva motivu',
    texts: 'Texty', textsSub: 'Kliknutím na značku ji vložíš do pole.',
    overline: 'Štítek', titleLabel: 'Nadpis', subtitle: 'Podnadpis',
    preview: 'Živý náhled', previewHint: 'Takhle zhruba bude karta vypadat na Discordu.',
    save: 'Uložit obrázek', saving: 'Ukládám…', on: 'Zapnuto', off: 'Vypnuto',
  },
  en: {
    title: 'Welcome image', sub: 'The bot attaches a card with the new member’s avatar to each welcome message, in the welcome channel set above.',
    master: 'Attach image', masterHint: 'The bot needs the Attach Files permission in the welcome channel.',
    look: 'Look', lookSub: 'Pick a theme or use your own background.',
    custom: 'Custom background', bgUrl: 'Background image link', bgHint: 'A direct PNG/JPG/WebP link (https://…), ideally 1100 × 440 px. The bot darkens it so text stays readable.',
    accent: 'Accent colour', accentHint: 'Avatar ring, badge and line. Empty = theme colour.', reset: 'Theme colour',
    texts: 'Texts', textsSub: 'Click a token to insert it.',
    overline: 'Badge', titleLabel: 'Title', subtitle: 'Subtitle',
    preview: 'Live preview', previewHint: 'Roughly how the card will look on Discord.',
    save: 'Save image', saving: 'Saving…', on: 'On', off: 'Off',
  },
} as const;

const TOKENS = ['{username}', '{server}', '{count}'];
const fill = (s: string, guildName: string) => s.replaceAll('{username}', 'pogfan').replaceAll('{user}', 'pogfan').replaceAll('{server}', guildName).replaceAll('{count}', '1284');

export function WelcomeCardConfig({ guildId, initial, lang, guildName }: { guildId: string; initial: WConfig | undefined; lang: Locale; guildName: string }) {
  const t = T[lang];
  const [cfg, setCfg] = useState<WConfig>({ ...DEFAULTS, ...(initial ?? {}) });
  const [status, setStatus] = useState<FeatureResult | null>(null);
  const [pending, startTransition] = useTransition();
  const set = (patch: Partial<WConfig>) => setCfg((c) => ({ ...c, ...patch }));
  const save = () => startTransition(async () => setStatus(await saveWelcomeCardAction(guildId, cfg)));
  const theme = cfg.theme === 'custom' ? THEMES.aurora : THEMES[cfg.theme];
  const accent = cfg.accentColor || theme.accent;
  const background = cfg.theme === 'custom' && cfg.backgroundUrl
    ? `linear-gradient(90deg, rgba(6,6,10,.78), rgba(6,6,10,.45)), url("${cfg.backgroundUrl.replace(/["\\)]/g, '')}") center/cover`
    : `radial-gradient(circle at 12% 10%, ${theme.glow[0]}55, transparent 45%), radial-gradient(circle at 92% 95%, ${theme.glow[1]}55, transparent 45%), linear-gradient(135deg, ${theme.stops.join(', ')})`;
  const insert = (key: 'overline' | 'title' | 'subtitle', token: string) => set({ [key]: `${cfg[key]}${cfg[key].endsWith(' ') || !cfg[key] ? '' : ' '}${token}` } as Partial<WConfig>);

  return (
    <div className="space-y-5">
      <Section icon={<IconImage width={18} height={18} />} title={t.title} description={t.sub} tone="accent"
        actions={<StatusPill on={cfg.enabled}>{cfg.enabled ? t.on : t.off}</StatusPill>}>
        <SwitchRow title={t.master} description={t.masterHint} on={cfg.enabled} onChange={(v) => set({ enabled: v })} />
      </Section>

      <Section icon={<IconImage width={18} height={18} />} title={t.preview} description={t.previewHint}>
        <div className="welcome-card-preview" style={{ background, ['--card-accent' as string]: accent }} data-theme={cfg.theme}>
          <div className="welcome-card-panel">
            <div className="welcome-card-avatar"><span>P</span></div>
            <div className="welcome-card-copy">
              {cfg.overline && <span className="welcome-card-overline">{fill(cfg.overline, guildName).toUpperCase()}</span>}
              <strong>{fill(cfg.title, guildName) || 'pogfan'}</strong>
              <span className="welcome-card-sub">{fill(cfg.subtitle, guildName)}</span>
              <i className="welcome-card-line" />
            </div>
            {cfg.theme === 'halloween' && <span className="welcome-card-bats" aria-hidden>🦇 🦇</span>}
          </div>
        </div>
      </Section>

      <div className="grid gap-5 lg:grid-cols-2">
        <Section icon={<IconPalette width={18} height={18} />} title={t.look} description={t.lookSub}>
          <div className="theme-grid mt-3" role="radiogroup" aria-label={t.look}>
            {(Object.keys(THEMES) as (keyof typeof THEMES)[]).map((key) => (
              <button key={key} type="button" role="radio" aria-checked={cfg.theme === key} data-active={cfg.theme === key} className="theme-swatch" onClick={() => set({ theme: key })}>
                <span className="theme-swatch-fill" style={{ background: `linear-gradient(135deg, ${THEMES[key].stops.join(', ')})`, boxShadow: `inset 0 0 0 1px ${THEMES[key].accent}40` }}><i style={{ background: THEMES[key].accent }} /></span>
                <span>{THEMES[key][lang]}</span>
              </button>
            ))}
            <button type="button" role="radio" aria-checked={cfg.theme === 'custom'} data-active={cfg.theme === 'custom'} className="theme-swatch" onClick={() => set({ theme: 'custom' })}>
              <span className="theme-swatch-fill theme-swatch-custom"><IconImage width={18} height={18} /></span>
              <span>{t.custom}</span>
            </button>
          </div>
          {cfg.theme === 'custom' && (
            <div className="mt-4"><Field label={t.bgUrl} hint={t.bgHint}>
              <input className="input-base w-full" type="url" inputMode="url" placeholder="https://i.imgur.com/…png" value={cfg.backgroundUrl ?? ''} onChange={(e) => set({ backgroundUrl: e.target.value.trim() || null })} maxLength={500} />
            </Field></div>
          )}
          <SettingRow title={t.accent} description={t.accentHint} control={
            <div className="flex items-center gap-2">
              <input type="color" className="input-base" value={accent} onChange={(e) => set({ accentColor: e.target.value })} aria-label={t.accent} />
              <input className="input-base !w-28 font-mono uppercase" value={cfg.accentColor ?? ''} placeholder={theme.accent} maxLength={7} onChange={(e) => set({ accentColor: e.target.value.trim() || null })} aria-label={t.accent} />
              {cfg.accentColor && <button type="button" className="btn-ghost btn-sm" onClick={() => set({ accentColor: null })}>{t.reset}</button>}
            </div>
          } />
        </Section>

        <Section icon={<IconMessage width={18} height={18} />} title={t.texts} description={t.textsSub}>
          {([['overline', t.overline, 40], ['title', t.titleLabel, 80], ['subtitle', t.subtitle, 120]] as const).map(([key, label, max]) => (
            <div className="mt-4" key={key}>
              <Field label={label}>
                <input className="input-base w-full" value={cfg[key]} maxLength={max} onChange={(e) => set({ [key]: e.target.value } as Partial<WConfig>)} />
                <div className="token-row">
                  {TOKENS.map((token) => <button type="button" key={token} className="token-chip" onClick={() => insert(key, token)}>{token}</button>)}
                  <span className="token-count">{cfg[key].length}/{max}</span>
                </div>
              </Field>
            </div>
          ))}
        </Section>
      </div>

      <SaveBar onDiscard={(value) => { setCfg(value); setStatus(null); }} value={cfg} onSave={save} pending={pending} saveLabel={t.save} savingLabel={t.saving} status={status} />
    </div>
  );
}
