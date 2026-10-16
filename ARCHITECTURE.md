# Jak se vyznat v botovi

Tento soubor popisuje aktivní zdrojový kód v `Main Bot`. Složky `backup-*`,
soubory `*.before-*` a `node_modules` jsou zálohy nebo závislosti; běžný vývoj
probíhá v aktuálních souborech vedle tohoto dokumentu.

## Rychlá mapa

`index.js` je vstupní a propojovací soubor: připraví konfiguraci a úložiště,
vytvoří Discord klienta, složí katalog příkazů a napojí události. Části, které
už mají samostatný modul:

| Oblast | Soubor | Co v něm hledat |
| --- | --- | --- |
| Příkazy, připomínky a AFK | `utility-commands.js` | Slash příkazy `/remind` a `/afk`, jejich zpracování a pomocné funkce |
| Minigry | `minigames.js` | Herní příkazy a zpracování jejich interakcí |
| Události a ekonomika | `events-module.js` | Událostní příkazy, interakce a související systémy |
| Moderace | `moderation-engine.js`, `index.js` | Vyhodnocení zpráv je v enginu; napojení a zásahy jsou v hlavním souboru |
| Ochrana proti nájezdům | `anti-raid-engine.js`, `index.js` | Engine i jeho napojení při příchodu člena |
| Ověřování | `verification-commands.js` | Příkazy `/verify` a `/verify-panel` |
| Diagnostika | `diagnose-commands.js` | Příkaz pro diagnostiku konfigurace |
| Směny týmu | `staff-shifts.js` | Příkazy i logika směn |
| Příkazy pro nepřítomnost v práci | `loa-commands.js` | Příkazy a logika LOA |
| Nástroje pro tickety | `ticket-tools.js` | Příkazy pro práci s tickety |
| Jazyk bota | `bot-locale.js`, `events-locale.js` | Překlady a výběr jazyka |
| Otázka dne | `question-of-day.js`, `index.js` | Otázky a výběr jsou v modulu; denní odesílání se plánuje v hlavním souboru |
| Sezónní odměny | `seasonal-rewards.js` | Výpočet a přidělování sezónních odměn |
| Uvítací zpráva | `welcome-inviter.js` | Zjištění pozvaného člena a uvítací DM |
| Registrace slash příkazů | `command-registration.js` | Synchronizace příkazů s Discordem |
| Protokol chyb | `error-log.js`, `error-log-protocol.js` | Zápis chyb do logu |

Následující funkce jsou zatím přímo v `index.js`, takže tam hledej jejich
definice i napojení:

| Funkce / oblast | Co upravuje |
| --- | --- |
| `initializeMusic`, `handleMusicCommand` | Připojení k Lavalink a příkazy hudby |
| `openTicketOfType`, `closeTicketFlow`, `handleTicketButton` | Otevírání, zavírání a obsluha ticketů |
| `handleAutomodViolation`, `handleAntiRaidJoin`, `handleLeveling` | Napojení moderace, anti-raid a XP na události |
| `processQuestionOfDay` | Denní výběr a rozesílání otázky |
| `handleStarboardReaction` | Reakce a aktualizace starboardu |
| `sendGreeting`, `sendGreetingLocalized` | Uvítací zprávy při příchodu člena |

V `index.js` jsou hlavní části oddělené očíslovanými nadpisy:

1. logger a kontrola prostředí,
2. úložiště a přístup k datům,
3. embedy,
4. bezpečnostní pomocné funkce,
5. limity a cooldowny,
6. oprávnění,
7. katalog slash příkazů,
8. formuláře, menu a obsluha některých systémů,
9. registrace příkazů,
10. Discord klient a interakce,
11. chyby a ukončení,
12. spuštění bota.

Některé větší systémy, například kompletní správa ticketů, zatím používají
stav a pomocné funkce přímo z `index.js`. Při jejich větší změně nejdřív
zkontroluj související testy; případné vytažení do modulu má předat závislosti
explicitně a nesmí změnit pořadí obsluhy Discord událostí.

## Kam přidat nový slash příkaz

Pro samostatnou nebo větší funkci založ modul vedle ostatních, například
`my-feature.js`. Vzor z `utility-commands.js`:

```js
'use strict';

const { SlashCommandBuilder } = require('discord.js');

function createMyFeature({ db, botLangOf }) {
  const commands = [
    {
      data: new SlashCommandBuilder()
        .setName('example')
        .setDescription('Ukázkový příkaz.')
        .setDMPermission(false),
      guildOnly: true,
      async execute(interaction) {
        const config = await db.getGuildCached(interaction.guildId);
        const language = botLangOf(config);
        await interaction.reply({
          content: language === 'en' ? 'Example response.' : 'Ukázková odpověď.',
          allowedMentions: { parse: [] },
        });
      },
    },
  ];

  return { commands };
}

module.exports = { createMyFeature };
```
V `index.js` modul vytvoř s potřebnými závislostmi poblíž
ostatních modulů a jeho příkazy přidej do pole `commands` pomocí
`...myFeature.commands`. Tím se příkaz dostane do společného katalogu a
zachová se jednotná kontrola oprávnění, omezení a cooldownů.

Když funkce potřebuje zprávy nebo interakce mimo slash příkaz, vrať z modulu
také pojmenovaný handler (například `onMessage`) a zavolej ho na odpovídajícím
místě v `index.js`. Závislosti jako `db`, `redis`, logger nebo nastavení
předávej modulu při jeho vytvoření; nepřidávej skryté globální proměnné.

U drobné změny existující funkce uprav rovnou její modul. Nový test patří vedle
něj, například `my-feature.test.js`, a měl by ověřit chování bez připojení k
reálnému Discord serveru.

## Kontrola změny

V PowerShellu spusť příkazy z této složky:

```powershell
cd "Main Bot"
npm test
node --test my-feature.test.js
```

První příkaz spouští testy uvedené v `package.json`; druhý spustí konkrétní
nový nebo upravovaný test. U změny příkazů navíc ověř, že se jeho název
nevyskytuje v katalogu dvakrát a že odpovídá anglický i český server, pokud
má příkaz texty v obou jazycích.
