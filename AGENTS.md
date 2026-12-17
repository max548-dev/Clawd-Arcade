# AGENTS.md — Clawd Arcade

Instructies voor AI-agents (en mensen) die aan dit project werken.

## Wat is dit?

Een kleine spelletjessite met **Clawd**, het oranje Claude Code-poppetje. Er zijn zes arcadespellen en één RPG
("Clawd en het Gebroken Kristal", vier hoofdstukken, met muziek en stemmen). Alles is **vanilla HTML, CSS en JavaScript**.

## Harde regels

- **Geen database.** Alle data staat in JSON-bestanden in `data/`. Scores schrijft `server.js` naar `data/scores.json`.
  Zonder server valt de opslag terug op `localStorage` (zie `js/store.js`).
- **Geen build-stap en geen npm-dependencies.** De server gebruikt alleen Node built-ins (`http`, `fs`, `path`).
  Voeg geen frameworks, bundlers of `package.json` toe zonder dat de eigenaar erom vraagt.
- **Alle tekst die spelers zien is Nederlands.** Ook dialogen, knoppen en foutmeldingen.
- **Huisstijl:** zwart en oranje. Oranje `#D97757`, achtergrond `#0b0b0a`/`#0f0f0e`, tekst crème `#ECE9E1`, gedempt `#8d897f`.
  Fonts: `Source Serif 4` voor koppen en `JetBrains Mono` voor de rest (Google Fonts; de echte Claude-fonts zijn niet vrij te gebruiken).
- **Personages zijn Clawd-beestjes:** dezelfde pixelsprite (`Pix.SPR.clawd`) in een andere kleur, met een accessoire.
  Personages met een foto (`img`) krijgen een gepixeld foto-hoofd op een Clawd-lijf.
- **Afbeeldingen van echte mensen** (`assets/characters/`) zijn van de eigenaar en zijn vrienden. Houd hun rollen speels en
  vriendelijk (komische schurken, geen spot met uiterlijk). Ze mogen met dit project mee online (toestemming gegeven, december 2026),
  maar gebruik ze nergens anders voor.

## Starten

```bash
node server.js          # http://localhost:3000   (of dubbelklik start.bat op Windows)
PORT=8080 node server.js
```

`index.html` werkt ook los (`file://`), maar dan worden scores alleen lokaal bewaard en laadt de RPG niet
(die heeft `data/rpg.json` via fetch nodig).

## Testen

```bash
node tests/run.js
```

Dit controleert de syntax van alle JS en JSON, laat elk arcadespel 3 minuten met willekeurige invoer draaien, valideert
`data/rpg.json` (kaartmaten, uitgangen, bereikbaarheid, verwijzingen, vlaggen, tekstlengte) en laat een bot de RPG vijf keer
uitspelen met andere keuzes, naar alle drie de eindes. Dat duurt ongeveer een halve minuut. **Draai dit na elke wijziging aan een spel of aan `data/rpg.json`.** Alles moet groen zijn.

De tests draaien in Node met een nep-canvas (`tests/_headless.js`). Ze vangen crashes en logische fouten, maar niet hoe
het eruitziet. Controleer visuele wijzigingen dus ook in de browser.

## Een spel toevoegen

Stappen en het contract van een spel staan in `.claude/skills/spel-toevoegen/SKILL.md`. Lees dat eerst als je een spel toevoegt.

## Telefoon

Op een touchscreen vult het spel bij Start het hele scherm (`zetGroot` in `js/engine.js`). Staat de telefoon rechtop, dan wordt `.stage` met CSS een
kwartslag gedraaid; `toGame` en `schuif` rekenen aanrakingen terug. Gebruik in spellen dus nooit zelf `clientX/clientY`. `vegen: true` op een spel
stuurt al tijdens het vegen.

## Geluid (`js/sound.js`)

Er zijn geen audiobestanden: alles wordt in de browser gemaakt. Alle spellen gebruiken het; stemmen (`stemmen: true`) alleen de RPG.

- `Sound.muziek('<track>')` wisselt van muziek (elke frame aanroepen mag). Tracks staan bovenin in `TRACKS`: een getal is het
  aantal halve tonen boven `root`, `.` is rust en `-` houdt de noot aan. Nieuwe tracks hoeven alleen daar bij.
- `Sound.sfx('<effect>')` speelt een effect uit `FX`.
- `Sound.spreek(tekst, stem)` leest voor met een Nederlandse stem van de browser (`stem: { hoogte, tempo, nr }`), bij voorkeur een
  lokale. Is er geen Nederlandse stem, of staat de stem op "piepjes", dan maakt `Sound.piep(stem)` piepjes per letter.
- De speler kan muziek, effecten en stem apart uitzetten (knoppen bovenaan en in het pauzescherm, of M en V).
  De keuze staat in `localStorage` onder `clawd-arcade-geluid`.

## Profiel (`js/profiel.js` + `data/arcade.json`)

- Aan het eind van elk potje roept de engine `Profiel.einde(id, { score, ...feiten })` aan. Elk feit wordt als beste waarde bewaard onder `<feit>_<spel>`
  (bijv. `combo_catch`). Een badge is gehaald als `stats[stat] >= doel`.
- `Profiel.tel(stat)` telt op, `Profiel.eens(stat, sleutel)` telt elke sleutel één keer. De RPG doet dit via `game.meld()` (niet na gebruik van het adminmenu).
- Elke badge heeft een pixelicoontje in `ICOON` (`js/plaatjes.js`), met de badge-id als naam.
- Kleding met `badge` zit op slot tot die badge gehaald is. Accessoires worden getekend in `Pix.acc`; `Pix.draw` trekt ze vanzelf aan bij de
  `clawd`-sprites, behalve als je een `tint` meegeeft.
- `uitdagingen` wisselt elke dag, op volgorde van de lijst. Een nieuw `feit` moet in de `feiten` van dat spel staan.
- De voortgang staat in `localStorage` onder `clawd-arcade-profiel`.

## De RPG (`js/games/rpg.js` + `data/rpg.json`)

De engine is algemeen. **Verhaal en inhoud horen in `data/rpg.json`, niet in de code.**
Lees `.claude/skills/rpg/SKILL.md` voordat je iets aan de RPG, `data/rpg.json` of het adminmenu (`js/admin.js`) verandert: kaarten, scriptstappen,
vijanden, vlaggen, balans en opslag.

## Stijl van de code

- Geen frameworks. Kleine functies, Nederlandse commentaarregels waar iets niet vanzelf spreekt.
- Teken alles op canvas met de bestaande helpers (`Pix.draw`, `Pix.spark`, `Pix.fx`, `creature`, `panel`).
- Gebruik `textContent` (nooit `innerHTML`) voor alles wat van spelers komt, zoals namen op het scorebord.
- `data/scores.json` staat in `.gitignore`: scores van spelers horen niet in de repo. De server maakt het bestand vanzelf aan.
