---
name: rpg
description: "Naslag voor de RPG van Clawd Arcade. Lees dit voordat je js/games/rpg.js, data/rpg.json of js/admin.js verandert: kaarten, personages, scriptstappen, vijanden, vlaggen, balans, opslag."
---

# De RPG (`js/games/rpg.js` + `data/rpg.json`)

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
Een lade die tijdens het spelen van links naar binnen schuift: F2, of het Clawd-lipje aan de linkerrand (klikken of slepen).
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
