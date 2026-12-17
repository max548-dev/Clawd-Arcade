---
name: spel-toevoegen
description: "Stappen en spelcontract om een nieuw arcadespel aan Clawd Arcade toe te voegen of het contract met de engine te wijzigen."
---

# Een spel toevoegen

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
3. Voeg het spel toe aan `data/games.json` en de `FALLBACK` in `js/store.js`. `kort` staat op de kaart, `description` op het startscherm. In `controls` wordt
   `A / B = doen · C = iets` een rij toetsblokjes; `touch` is dezelfde uitleg voor telefoons.
   `server.js` accepteert alleen scores van spellen die in `games.json` staan.
4. Teken een plaatje in `js/plaatjes.js` (zonder plaatje zie je gewoon Clawd). `"uitgelicht": true` in `games.json` geeft de brede kaart bovenaan.
5. Zet het spel in `tests/arcade.js` (gaat automatisch via games.json) en draai `node tests/run.js`.
