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

## Mappenstructuur

```
index.html           startpagina (kaarten per spel + top 3)
game.html            spelpagina; laadt het spel via ?g=<id>
server.js            statische server + POST/GET /api/scores
start.bat            start de server en opent de browser
css/style.css        alle styling
js/pixel.js          Pix: sprites (Clawd, bugs), ✻-token, deeltjes-effecten (Pix.fx)
js/sound.js          Sound: muziek, effecten (WebAudio) en stemmen (spraak van de browser)
js/store.js          Store: config + scores (server → fallback localStorage)
js/engine.js         canvas, invoer, game loop, start/pauze/game-over schermen, scorebord
js/admin.js          adminmenu van de RPG: lade van links (F2)
js/profiel.js        Profiel: tellers, prestaties, kleding en uitdaging van de dag
js/hub.js            vult de startpagina (spellen, kleedkamer, prestaties)
js/games/*.js        één bestand per spel; registreert zich in window.Games[id]
data/games.json      lijst van spellen + instellingen per spel
data/scores.json     top 10 per spel (geschreven door server.js)
data/arcade.json     prestaties, kleding en dagelijkse uitdagingen
data/rpg.json        alles van de RPG: personages, kaarten, vijanden, verhaal
assets/characters/   foto's voor RPG-personages
tests/               headless tests (zie hierboven)
```

## Een spel toevoegen

1. Maak `js/games/<id>.js` met dit contract:

   ```js
   (window.Games = window.Games || {}).<id> = {
     id, W: 800, H: 450,        // logische canvasgrootte
     init(settings) {},         // één keer; settings komt uit data/games.json
     reset() {},                // nieuw potje
     update(dt, input) {},      // dt in seconden (max 0.05)
     draw(ctx) {},
     get score() {},            // getal
     over: false,               // true = game over; de engine toont dan het score-scherm
     overTitle, overSprite,     // optioneel: titel/sprite op het eindscherm
     geluid: true,              // optioneel: toont de geluidsknoppen; gebruik window.Sound
     muziek: 'ren',             // optioneel: track uit js/sound.js; de engine speelt hem af
     overGeluid: 'win',         // optioneel: effect bij game over (standaard 'verlies')
     get feiten() {},           // optioneel: { naam: getal } voor prestaties en uitdagingen, bijv. { combo: 12 }
   };
   ```

   `input` bevat: `keys` (Set met ingedrukte `e.code`s), `presses` (codes die deze frame zijn ingedrukt),
   `action`/`held` (spatie, ↑ of klik), `clicks` (`[{x,y}]` in spelcoördinaten), `pointerX/pointerY`,
   `pointerHeld`. Vegen op touch komt binnen als `ArrowUp/Down/Left/Right` in `presses`.
2. Voeg een `<script>` toe in `game.html`.
3. Voeg het spel toe aan `data/games.json` en de `FALLBACK` in `js/store.js`.
   `server.js` accepteert alleen scores van spellen die in `games.json` staan.
4. Zet het spel in `tests/arcade.js` (gaat automatisch via games.json) en draai `node tests/run.js`.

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
- Kleding met `badge` zit op slot tot die badge gehaald is. Accessoires worden getekend in `Pix.acc`; `Pix.draw` trekt ze vanzelf aan bij de
  `clawd`-sprites, behalve als je een `tint` meegeeft.
- `uitdagingen` wisselt elke dag, op volgorde van de lijst. Een nieuw `feit` moet in de `feiten` van dat spel staan.
- De voortgang staat in `localStorage` onder `clawd-arcade-profiel`.

## De RPG (`js/games/rpg.js` + `data/rpg.json`)

De engine is algemeen. **Verhaal en inhoud horen in `data/rpg.json`, niet in de code.**

### Kaarten (`maps`)
Elke kaart is **25 × 14 tegels** van 32px. Tegels:

| teken | betekenis | beloopbaar |
|---|---|---|
| `.` | vloer | ja |
| `,` | hoog gras: hier begin je willekeurige gevechten | ja |
| `=` | pad (steiger op `kust`) | ja |
| `f` | bloemen | ja |
| `r` | rood tapijt | ja |
| `#` | muur (boom/rots/pilaar/paneel, afhankelijk van het thema) | nee |
| `~` | water | nee |
| `g` | geheime doorgang: ziet eruit als een muur met een barst | ja |
| `H` `D` | huismuur / deur | nee |
| `d` `c` `p` | bureau / serverkast / plant | nee |
| `*` | sokkel van het kristal / altaar | nee |
| `W` | de brandende Firewall | nee |

- `theme`: `dorp`, `bos`, `grot` (donker), `ruine`, `kust`, `toren`, `vlakte`, `kantoor`, `directie`, `as`, `vuur`, `archief`, `leegte`
  (zie `THEMES` in rpg.js; daar staat ook welke muziek erbij hoort).
- `exits`: `{ x, y, to, tx, ty, need?, msg? }`. Een uitgang ligt op een beloopbare randtegel. Met `need` moet die vlag aan staan,
  anders verschijnt `msg`.
- `encounters`: `{ rate, enemies: [...], anyTile? }`. Met `anyTile: true` kun je op elke tegel vijanden tegenkomen (binnenkaarten).
- `enter`: `{ once: "<vlag>", script: [...] }` draait de eerste keer dat je de kaart binnenkomt.

### Personages (`characters`)
`{ name, color, eye?, acc?, accColor?, scale?, sprite?, img?, crop?, ring? }`
- `acc`: `hat`, `cap`, `glasses`, `antenna`, `leaf`, `scarf`, `halo`, `glitch`, `spinner`; voor foto-personages ook `crown`, `ears`, `headset`.
- `sprite`: `stack`, `lock`, `chest`, `machine`, `printer`, `spatie`, `none` (geen Clawd-lijf).
- `img` + `crop: [x, y, w, h]`: het deel van de foto dat als hoofd wordt gebruikt (in pixels van het originele bestand).
- `sprite` mag ook `worm`, `paard`, `oog`, `slot`, `kast` of `portaal` zijn.
- Maatjes: `allyPower`, `allyLines`, `allyHeal`, `allyHealLines`, `virusVecht` (slaat door virusschilden heen), `virusLines`,
  `troost` (heelt één keer per virusgevecht als je er slecht voor staat) en `praat` (wat ze zeggen als je op spatie drukt terwijl er niemand naast je staat).
- Helper (Tim en Larry): `helpt: { kracht, afleiden, meppen }`.
- `van: "<id>"` neemt alle velden van een ander personage over, `virus: true` maakt hem besmet (groen), `schouder: "<id>"` zet er iemand op.
- `stem`: `{ hoogte: 0-2, tempo, nr }` of `"miauw"`. Zonder `stem` wordt er een bedacht op basis van de id.

### Vlaggen in voorwaarden
Overal waar een vlag gelezen wordt (`if`, `ifNot`, `hideIf`, `showIf`, `need`) mag ook `["a", "b"]` (allebei) of `"a|b"` (minstens één).

### NPC's (`npcs`)
`{ id, map, x, y, char, script, hideIf?, showIf?, open? }`. Een NPC blokkeert zijn tegel. Een baas krijgt `hideIf`
met de vlag die na het gevecht wordt gezet, zodat hij daarna verdwijnt.

### Script-stappen
Een script is een lijst stappen die één voor één worden uitgevoerd:

| stap | effect |
|---|---|
| `{ "say": "<char>", "text": "..." }` | dialoog. `say: ""` = verteller. ` / ` in de tekst = nieuwe regel |
| `{ "set": "vlag" }` | zet een vlag |
| `{ "if": "vlag", "then": [...], "else": [...] }` | voorwaarde |
| `{ "choice": "vraag", "options": [{ "label", "then", "if?", "ifNot?" }] }` | keuzemenu |
| `{ "battle": "<vijand>" }` | gevecht; het script gaat verder na winst (bij verlies: respawn, bij vluchten: het script stopt) |
| `{ "battle": "<vijand>", "ontsnap": true }` | idem, maar het script gaat ook verder als je vlucht. Nodig bij virussen als je de firewall nog niet hebt |
| `{ "give": "<item>", "n": 2 }` / `{ "gold": 50 }` | spullen geven |
| `{ "learn": "<skill>" }` | nieuwe skill |
| `{ "heal": true, "checkpoint": true }` | volledig herstellen (+ respawnpunt hier) |
| `{ "shop": ["koffie", ...] }` | winkel van Cache |
| `{ "goto": { "map", "x", "y" } }` | teleporteren |
| `{ "ally": "hallu" }` | maatje dat meevecht (`null` = geen maatje) |
| `{ "helper": "timlarry" }` | tweede maatje dat helpt (`null` = geen) |
| `{ "firewall": 2 }` | leert firewall-techniek 1, 2 of 3 |
| `{ "betaal": 400, "then": [...], "else": [...] }` | betaalt gold; `else` als je te weinig hebt |
| `{ "gear": "badeend" }` | geeft uitrusting (één keer) |
| `{ "opdracht": "typo" }` / `{ "klaar": "typo" }` | begint / voltooit een zijmissie |
| `{ "sfx": "virus" }` / `{ "schud": 0.8 }` / `{ "flits": "#9BE564" }` | geluid / scherm schudt / scherm flitst |
| `{ "goto": { ..., "in": true } }` | draait ook het `enter`-script van de kaart. Alleen als laatste stap |
| `{ "bonus": 500 }` | extra punten voor de eindscore |
| `{ "include": "<scripts.naam>" }` | voegt een gedeeld script uit `scripts` in |
| `{ "interlude": "<naam>" }` | tussenscherm (bijv. einde van een hoofdstuk); daarna gaat het script verder |
| `{ "ending": "<naam>" }` | einde van het spel → eindscore → scorebord |

Regels in `interludes`/`endings` en `cast` mogen een object `{ "text"/"id", "if"/"ifNot": "vlag" }` zijn.

### Vijanden (`enemies`)
`{ name, color, hp, atk, def, xp, gold, intro, attack?, double?, drop?, sprite?, char?, boss?, moves?, enrage? }`
- `moves` (elke 3e beurt, op volgorde): `type` is `big` (×value schade), `buff` (+atk), `heal` (+hp) of `drain` (−Focus).
- `enrage: { atk, text }`: tweede fase, één keer, onder 50% HP.
- `char`: neemt het uiterlijk van een personage over (voor de foto-bazen).

- `mods: [{ if?, ifNot?, hp?, atk?, text? }]`: vermenigvuldigt HP/aanval op basis van eerdere keuzes.
- `steun: [{ if, text, schade?|hp?|focus?|zwak? }]`: wie je genezen hebt helpt één keer (laatste baas).

### Zijmissies en het boek
- `opdrachten`: `{ id, naam, van, tekst, hint, doel?: { vijand, n } }`. De vlaggen zijn `q_<id>` (begonnen), `q_<id>_af` (met `doel`: genoeg verslagen) en
  `q_<id>_klaar`. De gesprekken staan in `scripts` of bij de NPC.
- Met B opent het boek: zijmissies en bestiarium. Elke vijand met een `boek`-tekst staat erin. Gezien = `localStorage` `clawd-rpg-boek`, los van de save.
- `superbaas: true`: de geheime baas in `kelder`, achter de doorgang rechtsonder in `archief`.

### Nieuw spel+
Bij een einde bewaart `bewaarPlus()` level, spullen en skills onder `clawd-rpg-plus`. `ronde` in de save is de ronde; `startBattle` maakt vijanden per ronde
sterker. Test het met `node tests/rpg.js tea 0 red samen plus`.

### Virussen (hoofdstuk 3 en 4)
Een vijand met `virus: true` is immuun. Alleen Hallu slaat erdoorheen.
- **Afleiden:** `smoezen: [{ tekst, ok?, reactie }]`. Minstens één moet `ok: true` hebben. Bij succes slaat de vijand een beurt over en lukt
  vluchten altijd. Met de vlag `smoesboek` valt er één foute smoes weg.
- **Firewall:** de technieken staan in `firewall` (`cost`, `turns`). `fwMin` is het laagste niveau dat op deze vijand werkt.
- `besmetting`: zolang de vlag `if` aan staat, krijgen alle kaarten behalve `niet` virussen in plaats van hun gewone vijanden.
- Besmette dorpelingen zijn drie NPC's op dezelfde plek: gewoon (`hideIf: "besmet"`), besmet (`v<naam>`) en genezen (`<naam>_g`).

### Keuzes met gevolgen

| vlag | gevolg |
|---|---|
| `friend` | Hallu vecht mee tegen virussen. Anders gaat Backup mee en kom je Hallu.exe tegen (tweede kans) |
| `dennis_thee` / `dennis_freeze` | Smoesjesboek en een zwakkere / juist een sterkere Dennis.exe |
| `tim_gered` / `tim_kwijt` | Tim en Larry helpen, Larry gooit de rol naar beneden / de Vuurwachter verslaan, Tim en Larry zijn besmet |
| `losgeld` | Ransomware betaald: laatste baas sterker |
| `ping_done` | Ping is in de Leegte gezond in plaats van besmet |
| `alles_genezen` | laatste baas zwakker, en het warmste einde wordt beschikbaar |

### Hoofdstukkeuze
`hoofdstukken` staat op het titelscherm: startlevel, spullen, vlaggen en een script dat eerst naar je eerdere keuzes vraagt.

### Adminmenu (`js/admin.js`)
Een lade die tijdens het spelen van links naar binnen schuift: F2, de knop bovenaan, of het Clawd-lipje aan de linkerrand (klikken of slepen).
Het spel loopt door en alles werkt meteen: `pasAan({ level?, gold?, gear?, ... })` verandert alleen wat je meegeeft, `springNaar(cfg)` begint op een
ander punt. `teleport`, `roepOp` (vijand) en `kopie` (opslagplekken, `clawd-rpg-saves`) werken alleen als `vrij()` waar is. De lade leest zijn standen steeds opnieuw uit het spel (`syncs`), dus bewaar er zelf geen kopie van. `admin` in `rpg.json` is de lijst springpunten op volgorde van het verhaal: `erbij` zijn de vlaggen die er
ten opzichte van het vorige punt bijkomen. Met `script` begint er een verhaalstuk, anders sta je meteen op `map`/`x`/`y`.
Krijgt het verhaal een nieuwe keuze, voeg die dan toe aan `zetKeuzes` in rpg.js en aan `keuzes`, `verhaal()` en `sync()` in admin.js. Een save met `admin: true` telt
niet mee voor de top 10; de eigen save van de speler staat zolang onder `clawd-rpg-save-backup`.

### Balans
Level-up bij `level × 20` XP: +8 HP, +2 aanval, +1 verdediging, +1 Focus. Schade is `atk × (0.85–1.15) − def/2`.
Als je vijanden of bazen aanpast, draai dan `node tests/rpg.js` en kijk naar level en score in de uitvoer.

### Opslag
De voortgang van de RPG staat in `localStorage` onder `clawd-rpg-save-v1` en wordt automatisch opgeslagen
(bij een kaartwissel, na een script en na een gevecht, maar nooit midden in een script). Als je velden aan de save toevoegt, geef ze dan een
standaardwaarde in `continueGame()` zodat oude saves blijven werken.

## Stijl van de code

- Geen frameworks. Kleine functies, Nederlandse commentaarregels waar iets niet vanzelf spreekt.
- Teken alles op canvas met de bestaande helpers (`Pix.draw`, `Pix.spark`, `Pix.fx`, `creature`, `panel`).
- Gebruik `textContent` (nooit `innerHTML`) voor alles wat van spelers komt, zoals namen op het scorebord.
- `data/scores.json` staat in `.gitignore`: scores van spelers horen niet in de repo. De server maakt het bestand vanzelf aan.
