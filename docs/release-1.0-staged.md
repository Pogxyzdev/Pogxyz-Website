# Pogxyz 1.0 — připraveno, nezveřejněno

Oznámení a stránka `/version/1.0` jsou připravené pro pozdější vydání. Není změněná žádná proměnná prostředí ani provedeno nasazení.

## Jak je publikace blokovaná

- `POGXYZ_RELEASE_1_0_ENABLED` je serverová proměnná. Aktivuje obsah pouze přesnou hodnotou `true`; nepoužívá se `NEXT_PUBLIC_` proměnná, cookie ani parametr URL.
- Nenastavená proměnná nebo jiná hodnota ponechá původní odpočet. Stránka `/version/1.0` vrací 404.
- Uplynutí času `25. 9. 2026 18:00 Europe/Prague` oznámení neaktivuje. Odpočet se zachová včetně stávajícího chování po doběhnutí.
- `ReleaseSlot` rozhoduje na serveru; obsah oznámení se při vypnutém přepínači neposílá do stránky návštěvníka.

## Lokální kontrola, až ji vlastník výslovně spustí

V novém PowerShell okně otevřeném ve složce webu lze jednorázově spustit:

```powershell
$env:POGXYZ_RELEASE_1_0_ENABLED = 'true'
npm run dev -- --hostname 127.0.0.1 --port 3000
```

Lokálně zkontroluj úvodní stránku a `http://127.0.0.1:3000/version/1.0` v češtině i angličtině. Toto nastavení platí pouze pro otevřené okno. Po ukončení serveru proměnnou odstraň:

```powershell
Remove-Item Env:POGXYZ_RELEASE_1_0_ENABLED
```

Ochrana webu a případný lockdown stále platí; přepínač vydání je neobchází. Nepřidávej jej do prostředí Vercelu, dokud vlastník výslovně nepotvrdí zveřejnění. Pro okamžité skrytí po vydání lze přepínač odstranit a znovu nasadit web.

## Obsah a rozsah

Stránka uvádí existující moduly: moderaci a ověřování, tickety, komunitní a sezónní funkce, `/remind`, `/afk`, `/loa`, `/help`, `/diagnose` a dashboard. YouTube a nové rozšíření AutoModu nejsou v popisu verze 1.0 prezentovány jako vydané.

Samostatný komponent `DashboardGuides` obsahuje dvojjazyčné návody. YouTube a rozšířený postup AutoModu řídí parametry `enableYouTube` a `enableAdvancedAutomod`; bez parametrů jsou nové funkce v návodech skryté. Návody odkazují na skutečné panely dashboardu přes hash URL.

## Ověření blokace publikace

```powershell
node --test scripts/test-release-countdown.cjs scripts/test-release-publication.cjs
```
