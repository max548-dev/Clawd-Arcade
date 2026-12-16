# ✻ Clawd Arcade

> Verveling? Niet meer.

Zeven spelletjes met **Clawd**, het oranje poppetje van Claude Code: zes arcadespellen en een complete RPG met vier hoofdstukken,
vergaderingen als vijanden en een kat die het kristal steelt.

![De startpagina van Clawd Arcade](docs/startpagina.png)

## Waarom dit bestaat

Dit is een **AI-project**. Ik wilde weten hoe ver je komt als je een AI een heel spel laat bouwen, dus heb ik
[Claude Code](https://claude.com/claude-code) aan het werk gezet. Ik bedacht wat ik wilde, koos uit ideeën en speelde het.
De AI schreef de code, het verhaal, de muziek en de tests.

Het is vooral **voor de lol** gemaakt. Geen product, geen groot plan, wel een geheime superbaas die `node_modules` heet.

## De spellen

| Spel | Wat doe je? |
|---|---|
| **Clawd Run** | Ren door de terminal, spring over bugs en pak tokens. |
| **Token Regen** | Vang vallende tokens, bouw combo's op en ontwijk de bugs. |
| **Bug Squash** | Sla bugs plat in je editor. Sla Clawd niet. |
| **Context Snake** | Snake, maar dan met een groeiend context window. |
| **Clawd Hop** | Stuiter zo hoog mogelijk omhoog. |
| **Server Verdediging** | Tower defense: hou golven bugs weg bij je server. |
| **Clawd en het Gebroken Kristal** | De RPG. Zie hieronder. |

![Server Verdediging](docs/server-verdediging.png)

Verder is er elke dag een nieuwe uitdaging, zijn er 19 prestaties, en speel je kleren vrij die Clawd in elk spel draagt.

### De RPG

Het Context Kristal is gebroken, Evil Boss Dennis wil eeuwig vergaderen, en daarna vult een virus de stilte.

- Vier hoofdstukken, drie eindes en keuzes die later gevolgen hebben
- Maatjes die meevechten, zijmissies en een bestiarium met 46 vijanden
- Nieuw spel+ voor wie er geen genoeg van krijgt
- Muziek die in de browser wordt gemaakt, en stemmen als je browser een Nederlandse stem heeft

![Gevecht met Evil Boss Dennis](docs/rpg-gevecht.png)

Geen zin om alles zelf uit te spelen? Druk op **F2** voor het adminmenu: spring naar elk moment, teleporteer, pas je level aan of roep
een baas op. Die potjes tellen niet mee voor de top 10.

![Het adminmenu](docs/rpg-adminmenu.png)

## Zelf spelen

Je hebt alleen [Node.js](https://nodejs.org) nodig. Er is niets te installeren.

```bash
node server.js
```

Open daarna <http://localhost:3000>. Op Windows kun je ook dubbelklikken op `start.bat`.

Elk spel legt zijn eigen knoppen uit. Overal werkt **P** voor pauze, **F** voor fullscreen en **M** voor geluid.

## Hoe het werkt

- **Vanilla HTML, CSS en JavaScript.** Geen frameworks, geen build-stap, geen npm-packages. `node_modules` bestaat hier alleen als eindbaas.
- **Geen database.** De inhoud staat in JSON-bestanden in `data/`. De server bewaart de top 10 in `data/scores.json`, je voortgang staat in je browser.
- **Geen audiobestanden.** Alle muziek en effecten worden live gemaakt met WebAudio.

### Testen

```bash
node tests/run.js
```

Dit laat elk arcadespel drie minuten draaien en laat een bot de hele RPG vijf keer uitspelen, naar alle drie de eindes.

### Verder bouwen

In [AGENTS.md](AGENTS.md) staat hoe alles in elkaar zit: hoe je een spel toevoegt en hoe de kaarten, gesprekken en vijanden werken.
Het is geschreven voor AI-agents, maar mensen mogen het ook lezen.

## Met dank aan

Dennis en Tim, die met hun foto in het spel zitten en dat goed vonden. In het echt zijn ze vast veel minder evil.
Gebruik hun foto's alsjeblieft niet ergens anders voor.

Dit is een onofficieel fanproject en hoort niet bij Anthropic. Clawd en Claude zijn van Anthropic.
