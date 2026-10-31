import Link from 'next/link';
import type { Locale } from '@/lib/i18n';

// Sezónní pozdrav na úvodní stránce. Zobrazuje se jen kolem Halloweenu (20. 10. – 2. 11., pražský čas),
// po svátcích sám zmizí a nic není potřeba vypínat.
export function isHalloweenSeason(date = new Date()): boolean {
  const [month, day] = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Prague', month: 'numeric', day: 'numeric' })
    .formatToParts(date)
    .filter((p) => p.type === 'month' || p.type === 'day')
    .map((p) => Number(p.value));
  return (month === 10 && day >= 20) || (month === 11 && day <= 2);
}

const COPY = {
  cs: {
    kicker: 'Sezónní speciál · 31. října',
    lead: 'Strašidelně hezký večer přeje celý tým Pogxyz. Ať máš na serveru víc bonbónů než botů — a žádný raid se nevloudí.',
    perks: [
      { icon: 'pumpkin', title: 'Halloweenský event', text: 'Sbírání bonbónů, vlastní měna a žebříček s dýňovým vzhledem.' },
      { icon: 'ghost', title: 'Strašidelné uvítání', text: 'Nový motiv uvítacího obrázku s netopýry a pavučinou.' },
      { icon: 'candy', title: 'Odměny pro komunitu', text: 'Rozdej role a giveawaye těm nejaktivnějším „strašidlům“.' },
    ],
    cta: 'Spustit halloween na serveru',
    secondary: 'Co všechno umím',
    note: 'Speciál zmizí sám 3. listopadu.',
  },
  en: {
    kicker: 'Seasonal special · October 31',
    lead: 'The whole Pogxyz team wishes you a spooky-good night. May your server have more candy than bots — and no raids sneaking in.',
    perks: [
      { icon: 'pumpkin', title: 'Halloween event', text: 'Candy hunting, a custom currency and a pumpkin-styled leaderboard.' },
      { icon: 'ghost', title: 'Spooky welcomes', text: 'A new welcome image theme with bats and cobwebs.' },
      { icon: 'candy', title: 'Community rewards', text: 'Hand out roles and giveaways to your most active “ghosts”.' },
    ],
    cta: 'Start Halloween on your server',
    secondary: 'See all features',
    note: 'This special disappears on November 3.',
  },
} as const;

function Pumpkin({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden focusable="false">
      <path d="M32 14c-2-5 1-9 5-10" fill="none" stroke="#7aa35a" strokeWidth="3.5" strokeLinecap="round" />
      <path d="M36 9c4-3 10-2 12 2-4 1-8 1-12-2Z" fill="#8fbf62" />
      <ellipse cx="20" cy="37" rx="14" ry="20" fill="#e2671b" />
      <ellipse cx="44" cy="37" rx="14" ry="20" fill="#e2671b" />
      <ellipse cx="32" cy="37" rx="13" ry="21" fill="#f58a2c" />
      <path d="M20 32l6-6 5 6Zm13 0 6-6 5 6Z" fill="#2a1306" />
      <path d="M19 42c4 6 22 6 26 0-3 2-6 2-8 1l-2 3-3-3-3 3-2-3c-3 1-6 1-8-1Z" fill="#2a1306" />
      <path d="M26 21c-3 5-3 27 0 34M38 21c3 5 3 27 0 34" fill="none" stroke="#c4561a" strokeWidth="1.6" opacity=".7" />
    </svg>
  );
}

function Ghost({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden focusable="false">
      <path d="M12 56V28C12 16 21 7 32 7s20 9 20 21v28l-6-5-7 5-7-5-7 5-6-5Z" fill="#f4eee6" />
      <path d="M12 56V28C12 16 21 7 32 7" fill="none" stroke="#ffffff" strokeWidth="2" opacity=".5" />
      <ellipse cx="25" cy="28" rx="3.6" ry="5" fill="#2a1d14" />
      <ellipse cx="39" cy="28" rx="3.6" ry="5" fill="#2a1d14" />
      <ellipse cx="32" cy="39" rx="4" ry="3" fill="#2a1d14" />
      <circle cx="20" cy="35" r="2.6" fill="#ff9b6b" opacity=".55" />
      <circle cx="44" cy="35" r="2.6" fill="#ff9b6b" opacity=".55" />
    </svg>
  );
}

function Candy({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden focusable="false">
      <path d="M14 32 4 22l2 10-2 10ZM50 32l10-10-2 10 2 10Z" fill="#a855f7" />
      <circle cx="32" cy="32" r="15" fill="#f27a24" />
      <path d="M20 23c6 2 10 8 9 18M32 17c4 5 5 12 2 19M42 22c-1 7 1 13 6 16" fill="none" stroke="#ffd166" strokeWidth="3" strokeLinecap="round" />
      <circle cx="32" cy="32" r="15" fill="none" stroke="#fff3" strokeWidth="2" />
    </svg>
  );
}

function Bat({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 80 36" className={className} aria-hidden focusable="false">
      <path d="M40 10c-3-5-2-8 0-9 2 1 3 4 0 9Zm0 0c-6-6-18-9-30-4 5 2 7 6 6 10 4-2 8-1 10 3 3-3 8-3 10 1 1-5 3-8 4-10Zm0 0c6-6 18-9 30-4-5 2-7 6-6 10-4-2-8-1-10 3-3-3-8-3-10 1-1-5-3-8-4-10Z" fill="currentColor" />
      <circle cx="37.6" cy="8" r=".9" fill="#ffb15c" />
      <circle cx="42.4" cy="8" r=".9" fill="#ffb15c" />
    </svg>
  );
}

function Moon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 120 120" className={className} aria-hidden focusable="false">
      <defs>
        <radialGradient id="hg-moon" cx="40%" cy="38%" r="65%">
          <stop offset="0%" stopColor="#fff4d6" />
          <stop offset="70%" stopColor="#ffd38a" />
          <stop offset="100%" stopColor="#f2a54a" />
        </radialGradient>
      </defs>
      <circle cx="60" cy="60" r="44" fill="url(#hg-moon)" />
      <circle cx="44" cy="48" r="7" fill="#e9b062" opacity=".45" />
      <circle cx="70" cy="74" r="10" fill="#e9b062" opacity=".35" />
      <circle cx="76" cy="44" r="4" fill="#e9b062" opacity=".4" />
    </svg>
  );
}

function Web({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 160 160" className={className} aria-hidden focusable="false">
      <g fill="none" stroke="currentColor" strokeWidth="1.2">
        {[0, 15, 30, 45, 60, 75, 90].map((a) => {
          const r = (a * Math.PI) / 180;
          return <path key={a} d={`M160 0L${160 - Math.cos(r) * 160} ${Math.sin(r) * 160}`} />;
        })}
        {[34, 64, 94, 124].map((d) => (
          <path key={d} d={`M${160 - d} 0Q${160 - d * 0.82} ${d * 0.36} ${160 - d * 0.7} ${d * 0.7}T${160} ${d}`} />
        ))}
      </g>
      <path d="M128 0v40" stroke="currentColor" strokeWidth="1" />
      <circle cx="128" cy="44" r="5" fill="currentColor" />
    </svg>
  );
}

const PERK_ICON = { pumpkin: Pumpkin, ghost: Ghost, candy: Candy } as const;

export function HalloweenGreeting({ lang }: { lang: Locale }) {
  if (!isHalloweenSeason()) return null;
  const t = COPY[lang];
  return (
    <section className="halloween-greeting container-page" aria-labelledby="halloween-greeting-title">
      <div className="hg-card">
        <div className="hg-sky" aria-hidden>
          <Moon className="hg-moon" />
          <Web className="hg-web" />
          <Bat className="hg-bat hg-bat-1" />
          <Bat className="hg-bat hg-bat-2" />
          <Bat className="hg-bat hg-bat-3" />
          <span className="hg-glow" />
        </div>

        <div className="hg-content">
          <p className="hg-kicker"><span aria-hidden>🎃</span>{t.kicker}</p>
          <h2 id="halloween-greeting-title" className="hg-title">
            <span className="hg-title-happy">Happy</span>
            <span className="hg-title-halloween">Halloween</span>
          </h2>
          <p className="hg-emoji" aria-hidden>🎃 👻 🦇 🕸️ 🍬 🕯️ 🌕</p>
          <p className="hg-lead">{t.lead}</p>
          <div className="hg-actions">
            <Link href="/dashboard" className="btn-primary">
              <Pumpkin className="hg-btn-icon" />
              {t.cta}
            </Link>
            <a href="#funkce" className="hg-link">{t.secondary} <span aria-hidden>→</span></a>
          </div>
          <p className="hg-note">{t.note}</p>
        </div>

        <ul className="hg-perks">
          {t.perks.map((perk) => {
            const Icon = PERK_ICON[perk.icon];
            return (
              <li key={perk.title} className="hg-perk">
                <span className="hg-perk-icon"><Icon /></span>
                <div>
                  <strong>{perk.title}</strong>
                  <p>{perk.text}</p>
                </div>
              </li>
            );
          })}
        </ul>
        <Pumpkin className="hg-corner-pumpkin" />
        <Ghost className="hg-floating-ghost" />
      </div>
    </section>
  );
}
