# Pogxyz Web

Webová aplikace Pogxyz postavená na Next.js App Routeru a Reactu. Obsahuje
veřejné stránky, Discord přihlášení, dashboard pro správu serveru, ověřování
členů a interní nástroje pro staff.

## Požadavky

- Node.js 20 nebo novější
- npm

## Lokální spuštění

```powershell
npm ci
Copy-Item .env.example .env.local
npm run dev
```

Před spuštěním doplň potřebné hodnoty do `.env.local`. Přehled proměnných
a pokyny pro Discord OAuth, Upstash Redis a Cloudflare Turnstile najdeš v
[`NAVOD-WEB.md`](NAVOD-WEB.md). Skutečné klíče a tokeny nikdy neukládej do Git
ani do veřejných proměnných prostředí.

Otevři <http://localhost:3000>. Další příkazy:

```bash
npm run lint
npm run build
npm start
```

## Soukromý GitHub a nasazení

Projekt je určený k nahrání jako samostatný repozitář; tento adresář je jeho
kořen. Nasazení na Vercel přes soukromý GitHub repozitář a nastavení proměnných
prostředí popisuje [`NAVOD-WEB.md`](NAVOD-WEB.md).

`.gitignore` chrání lokální konfigurační soubory a vylučuje závislosti, build
výstupy, pracovní archivy a jednorázové pomocné skripty. Soubor `.env.example`
obsahuje pouze prázdné šablony a je bezpečné ho verzovat.
