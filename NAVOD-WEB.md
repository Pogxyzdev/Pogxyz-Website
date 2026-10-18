# 🌐 Nasazení webu + dashboardu (Vercel) a propojení s botem

Web (landing page + dashboard) běží na **Vercelu** (zdarma, HTTPS, vlastní doména).
Dashboard se s botem propojí přes sdílenou databázi **Upstash Redis**.

> Tento adresář je kořenem samostatného webového projektu. Na Vercelu ponech
> **Root Directory** nastavený na kořen repozitáře.

---

## 0) Založ databázi Upstash Redis (zdarma)

1. Jdi na <https://upstash.com> → **Sign Up** (klidně přes Google/GitHub).
2. **Create Database** → název libovolný, typ **Regional**, region nejbližší (EU).
3. Po vytvoření najdeš v detailu sekci **REST API** → zkopíruj:
   - `UPSTASH_REDIS_REST_URL`
   - `UPSTASH_REDIS_REST_TOKEN`
4. **Stejné dvě hodnoty** vložíš jak do **bota** (`.env` na bot hostingu, např. Sparked Host), tak do
   **webu** (Vercel, krok 3). Tím jsou propojené.

Hudební příkazy používají stejné Redis proměnné na bot hostingu. Pro samotné
přehrávání nastav navíc u bota proměnné `LAVALINK_HOST`, `LAVALINK_PORT`,
`LAVALINK_PASSWORD` a podle poskytovatele také `LAVALINK_SECURE` (`true` pro TLS).
Používej Lavalink v4 nebo novější; tajné hodnoty nevkládej do GitHubu ani do webu
na Vercelu. Bez nakonfigurovaného Lavalink nodu dashboard uloží nastavení, ale
přehrávání nebude dostupné.

---

## 1) Nastav Discord OAuth2 (přihlašování)

V [Discord Developer Portálu](https://discord.com/developers/applications) → tvoje
aplikace → **OAuth2 → Redirects** přidej (Add):

- `http://localhost:3000/api/auth/callback/discord` (pro lokální testování)
- `https://TVOJE-DOMENA/api/auth/callback/discord` (po nasazení; doplň později)

Ulož. Z **OAuth2** si připrav **Client ID** a **Client Secret**.

---

## 2) Nahraj web do soukromého GitHub repozitáře

1. Na <https://github.com> vytvoř nové **Private** repository bez README, licence
   a `.gitignore` (projekt už tyto soubory obsahuje).
2. Nahraj obsah tohoto adresáře přes Git. `.gitignore` vyřadí lokální `.env*`
   soubory (kromě `.env.example`), závislosti, build výstupy, archivy a pomocné
   pracovní soubory. Nikdy nenahrávej `.env.local` ani skutečné přístupové údaje.

Pokud používáš Git v terminálu a zatím není nastaven vzdálený repozitář:

```bash
git remote add origin https://github.com/TVUJ-UCET/NAZEV-REPOZITARE.git
```

Před nahráním zkontroluj `git remote -v`, že `origin` míří na správné soukromé
repository. Potom zkontroluj výběr souborů, vytvoř commit a nahraj ho:

```bash
git add -A
git status --short
git diff --cached --name-only
git commit -m "Prepare Pogxyz website"
git push -u origin HEAD
```

---

## 3) Nasaď na Vercel

1. <https://vercel.com> → **Sign Up** přes GitHub → **Add New… → Project** → import repa.
2. **Root Directory** ponech na kořeni projektu (výchozí hodnota `./`).
3. **Environment Variables** — přidej:

| Name | Hodnota |
| --- | --- |
| `AUTH_SECRET` | náhodný klíč (viz níže) |
| `AUTH_DISCORD_ID` | Discord **Client ID** (Application ID) |
| `AUTH_DISCORD_SECRET` | Discord **Client Secret** |
| `AUTH_URL` | `https://tvuj-projekt.vercel.app` nebo finální doména webu |
| `DISCORD_CLIENT_ID` | stejné jako Application ID |
| `DISCORD_BOT_TOKEN` | **token bota** (kvůli profilovce, příkazům, kanálům a rolím) |
| `UPSTASH_REDIS_REST_URL` | z Upstash (krok 0) |
| `UPSTASH_REDIS_REST_TOKEN` | z Upstash (krok 0) |
| `STAFF_IDS` | Discord ID členů staff týmu, oddělená čárkou |
| `SENIOR_STAFF_IDS` | ID vyššího staffu; musí být také v `STAFF_IDS` |
| `HEAD_ADMIN_IDS` | ID nejvyšších správců; musí být také v `STAFF_IDS` |
| `NEXT_PUBLIC_BOT_INVITE` | tvůj invite odkaz (s tvým `client_id`) |
| `NEXT_PUBLIC_SUPPORT_SERVER` | odkaz na tvůj Discord |

`NEXT_PUBLIC_TURNSTILE_SITE_KEY` a `TURNSTILE_SECRET_KEY` nastav, pokud používáš
Cloudflare Turnstile. Konkrétní ID a tajné hodnoty jsou konfigurace prostředí:
vyplň je přímo ve Vercelu a neukládej je do GitHubu.

`AUTH_SECRET` vygeneruješ (PowerShell):
```powershell
node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
```

4. **Deploy**. Web poběží na `tvuj-projekt.vercel.app`.

> Po nasazení nezapomeň v Discord Portálu (krok 1) doplnit redirect s **finální doménou**.

---

## 4) Připoj vlastní doménu

Vercel → projekt → **Settings → Domains** → přidej doménu → nastav u registrátora
DNS záznamy, které Vercel ukáže (A `@` → `76.76.21.21` a CNAME `www` →
`cname.vercel-dns.com`). HTTPS naběhne automaticky.

Po připojení domény nastav ve Vercel env `AUTH_URL` přesně na veřejnou HTTPS adresu
webu (např. `https://www.pogxyzbot.com`) a v Discord Developer Portálu přidej redirect
`https://www.pogxyzbot.com/api/auth/callback/discord`. Adresa musí odpovídat doméně,
na které uživatelé web skutečně otevírají.

---

## ✅ Jak ověříš, že je vše propojené

1. Otevři web → **Přejít na dashboard** → **Přihlásit se přes Discord**.
2. Uvidíš své servery (kde jsi admin a je tam bot).
3. Otevři server → změň např. **moderátorskou roli** → **Uložit**.
4. Na Discordu daná role do pár sekund může používat moderační příkazy. 🎉

---

## ℹ️ Lokální spuštění (volitelné)
```bash
npm install
# vytvoř .env.local podle .env.example a vyplň hodnoty
npm run dev   # http://localhost:3000
```
