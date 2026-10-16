# Pogxyz — přehled před verzí 1.0

Kontrola místních zdrojových souborů Main Bot a webu, 21. 9. 2026. Tento přehled nepotvrzuje, jaká verze právě běží na hostingu.

## Co už kód obsahuje

- **57 hlavních slash příkazů** včetně jejich podřízených akcí; české a anglické odpovědi podle nastavení serveru.
- **Moderace:** ban, kick, timeout, varování a jejich historie, mazání zpráv, slowmode, zamykání kanálů. AutoMod kontroluje spam, opakované zprávy, pozvánky, odkazy, nadměrné zmínky, velká písmena, zakázané výrazy, emoji a poškozený text. Obsahuje prahy postihů a ochranu proti opakovaným zásahům. Nejde o úplnou ochranu typu Wick proti všem raidům a destruktivním zásahům.
- **Ověřování:** Discord přihlášení, Cloudflare Turnstile, stáří účtu, kontrola členství a bezpečné přidělení ověřovací role.
- **Tickety:** vlastní panely a typy, vstupní otázky, support role a kanály, převzetí, přejmenování, stav ticketu, uzavření a přepisy, provozní hodiny a automatické zavření při neaktivitě.
- **Giveawaye a sezónní eventy:** šablony, podmínky účasti, losování a opakované losování; Halloween, Vánoce a Velikonoce jsou součástí hlavního bota.
- **Ekonomika a aktivita:** virtuální mince, obchod, odměny, sázky s virtuální měnou, achievementy, denní úkoly, XP a žebříčky.
- **Komunita:** role menu, informační panely, vlastní embedy, ankety, informace o serveru a uživatelích.
- **Zábava:** kámen–papír–nůžky, hádání čísla, kvíz, coinflip, kostka, 8ball a vtipy.
- **Staff:** LoA žádosti a schvalování, nábory a přihlášky, provozní deník, diagnostika registrace příkazů, blacklist, chybové logy a správa eventových šablon.
- **Web:** nastavení jednotlivých serverů, česká/anglická verze, omezení příkazů podle rolí, nouzové ovládání z Executive Administration.

## Nově připravená oznámení údržby

Staff → Údržba nabízí úplnou údržbu, částečnou údržbu a údržbu dalších služeb. Publikovat, upravovat a ukončovat je mohou pouze přihlášení členové, kteří jsou současně ve STAFF_IDS i SENIOR_STAFF_IDS. Ostatní staff má pouze náhled.

Oznámení mají českou a anglickou variantu, volitelné podrobnosti v obou jazycích, náhled, stavební kočku a barevné odlišení. Zobrazují se na landing page, ve výběru serveru a v nastavení serveru. Otevřené stránky načítají stav každých 30 sekund a při návratu do záložky. Při dočasné chybě se ponechá poslední potvrzené oznámení.

Oznámení **nemění provoz bota, hostingu ani nouzový lockdown**. Nepozastavuje giveawaye a nic nemaže. Ukončení pouze skryje rámeček. Změny se zaznamenávají do staff deníku; souběžné přepsání starším otevřeným formulářem je odmítnuto. V jednu chvíli je aktivní jedno oznámení.

## Co bych doporučil do 1.0

1. **Kontrola připravenosti serveru v dashboardu.** Ukázat chybějící oprávnění v ticket a log kanálech, neexistující role a příliš nízkou roli bota. Každé zjištění doplnit konkrétní nápravou. Současná staff diagnostika řeší registraci příkazů, nikoli kompletní připravenost konfigurace. Hierarchie rolí a kanálová oprávnění jsou důležitá podle [dokumentace Discordu](https://github.com/discord/discord-api-docs/blob/main/developers/topics/permissions.mdx).
2. **Hodnocení uzavřeného ticketu.** Jedno hodnocení autora, například 1–5 hvězdiček a nepovinný komentář; souhrn v dashboardu a omezení přístupu pro support tým. Praktické rozšíření stávajících ticketů.
3. **Příkaz /remind.** Osobní připomenutí se seznamem a zrušením; uložená v databázi, aby přežila restart. Před vydáním otestovat duplicity, nedostupné DM a obnovu po odstávce.

Za první prioritu považuji kontrolu připravenosti. Před vydáním bych také ověřil skutečné obnovení po restartu, registraci bez duplicit, dokončení giveawayí a hlavní české/anglické průchody na zkušebním serveru. Nové funkce výše jsou návrhy, nikoli součást této aktualizace.

Pokročilý anti-raid bych plánoval až s prostorem pro testování falešných poplachů. Do té doby doporučuji správně nastavit i vestavěné ochrany Discordu; jeho [průvodce proti raidům](https://support.discord.com/hc/en-us/articles/10989121220631-How-to-Protect-Your-Server-from-Raids-101) popisuje AutoMod, upozornění a úrovně ověřování.
