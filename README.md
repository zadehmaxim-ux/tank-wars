# Tank Valor

Two games, one family:

| Game | Was called | Play | Folder |
|---|---|---|---|
| **Tank Valor Duel** | Tank Wars | https://zadehmaxim-ux.github.io/tank-wars/ | this folder |
| **Tank Valor Arena**, seen from inside the tank | Tanks War 2 | https://zadehmaxim-ux.github.io/tank-wars/tanks-war-2/ | [`tanks-war-2/`](tanks-war-2/) |

How to change them: [`CLAUDE.md`](CLAUDE.md). The rest of this page is about the first game.

# Tank Valor Duel

3D-Panzerschlachten im Browser für 2 bis 4 Spieler. Kein Konto, keine Installation: Raum öffnen, Link schicken, spielen.

## Online spielen

1. Im Menü auf **Play online** tippen und einen Namen eintragen.
2. Den Link per WhatsApp verschicken oder kopieren. Bis zu 4 Spieler passen in einen Raum.
3. Der Host wählt **Free for all** oder **Teams**, das Schlachtfeld und tippt auf **Start**.

- **Free for all:** 2 bis 4 Spieler, der letzte Panzer gewinnt.
- **Teams:** 2 gegen 2 oder 2 gegen 1. Der einzelne Panzer hat 160 statt 100 Leben und schießt jede zweite Runde. Eigene Granaten treffen den Partner nicht.
- **Ziel wechseln:** auf einen Gegner oder seine Karte oben tippen.
- **Online ohne Link:** „Play online“ schickt eine Anfrage an alle, die das Spiel gerade offen haben. Wer „Accept“ drückt, ist im Raum. „Open to all“ schaltet das ab, „Requests from everyone“ blendet fremde Anfragen aus.
- **Freunde:** Im Menü unter „Friends“. Freundschaft gilt erst nach „Accept“. Freunde sehen, wer online ist, und fordern sich mit „Play“ direkt heraus. Ist ein Freund schon in einem Raum, fragt „Join“, ob man dazukommen darf. Die Liste liegt nur auf dem eigenen Gerät.
- **Fahren:** Nach jedem Schuss dürfen alle gleichzeitig 6 Sekunden fahren, mit den Pfeilen ◀ ▶ (am PC auch A und D). „Ready“ beendet das früher. Übriger Treibstoff gilt auch im eigenen Zug.
- **Karte:** Mit 3 oder 4 Spielern hat jeder einen eigenen Bereich, dazwischen liegen Hügel. Treffer reißen Krater in den Boden.
- **Querformat:** Auf dem Handy liegt das Spiel immer quer, auch bei gesperrter Drehung.
- **Grenze:** Jeder Panzer hat einen eigenen Bereich und kommt nicht auf die Seite des Gegners. Aus Kratern fährt er immer heraus.
- **Upgrades:** In jeder zweiten Runde wählt jeder eins von drei Angeboten: zwei stärkere Waffen oder eine Verteidigung. Jede Waffe hat zwei Stufen, mit neuem Namen, neuem Aussehen und mehr Wirkung.
- **Nachwirkungen:** Inferno brennt weiter, Swift friert ein (nur Standardgranaten), Heavy nimmt die Zielhilfe, Laser und Megaray schalten die Laserabwehr einmal ab.
- **Verteidigung:** Energy Shield, Steel Armour, Mirror, Repair und Laser Pack.
- **Laser:** Es verteidigt immer der Spieler, auf den die Granate zufliegt.
- **Weg oder eingeschlafen:** Wer eine andere App öffnet, hält niemanden auf. Nach 4 Sekunden geht es ohne ihn weiter, kommt er zurück, holt er auf. Nach 60 Sekunden scheidet er aus, wer die Seite schließt sofort. Geht der Host, übernimmt der Nächste.
- **Zuschauen:** Neben Spielern „In a battle“ steht „Watch“. Zuschauer sehen die Partie live und bleiben auch für die nächste dabei.

## Ins Internet stellen

**GitHub Pages:** Settings → Pages → Deploy from a branch → `main` und `/ (root)` → Save. Bei einem kostenlosen GitHub-Konto muss das Repository dafür öffentlich sein.

**Eine einzelne Datei:** `npm run build` erzeugt `dist/index.html`, zum Beispiel für Cloudflare Drop.

## Aufbau

| Datei | Inhalt |
|---|---|
| `js/battle.js` | Regeln: Waffen, Gelände, Flugbahn, Züge, Teams, Basen und Laser |
| `js/online.js` | Räume, Plätze, Abgleich zwischen den Handys |
| `js/room.js` | Verbindung über zwei öffentliche MQTT-Server |
| `js/scene3d.js`, `js/render2d.js` | 3D-Bild und die Zeichnungen darüber |
| `js/fx3d.js`, `js/hero3d.js` | Effekte (Feuer, Rauch, Funken) und die Figuren in 3D |
| `js/ui.js`, `js/main.js` | Anzeigen, Decks, Helden, Menü und Eingaben |
| `js/sound.js`, `audio/` | Effekte und Musik |
| `js/lang.js` | Alle Texte auf Englisch, Deutsch und Persisch |
| `tests/` | Ganze Partien mit 2 bis 4 simulierten Handys |

Übertragen werden nur Raumcode, Name und Spielzüge. Die Server sind öffentlich, also bitte Spitznamen verwenden.

## Neue Version

Vor jedem Veröffentlichen die Zahl hinter `?v=` in `index.html` und in `tools/build.mjs` erhöhen, damit kein Handy alte und neue Dateien mischt. Passt eine neue Version nicht mehr zur alten, auch `tankV` in `js/room.js` erhöhen: Wer die alte offen hat, lädt dann im Menü von selbst neu.

## Entwickeln

```
npm install
npx playwright install chromium
npm start        # http://localhost:8080
npm test
```

## Fremde Bausteine

[three.js](https://threejs.org) und [MQTT.js](https://github.com/mqttjs/MQTT.js), beide MIT-Lizenz. Schriften: Lilita One und Nunito von Google Fonts.

### Sprachen und Einstellungen

Unter "Settings" stellt man Menümusik, Kampfmusik, Effekte und die Sprache ein (Englisch, Deutsch, Persisch). Der Code ist auf Englisch geschrieben; neue Texte bekommen eine Zeile in `WORDS` in `js/lang.js`. `node tests/lang.mjs de menu` (auch `battle`, `room`; `en`, `fa`) prüft, ob etwas nicht übersetzt ist oder aus einem Knopf ragt.

Eine offene Seite lädt im Menü von selbst neu, wenn eine höhere Nummer `?v=` in `index.html` online ist (`tests/newer.mjs`).

### Zielen, Gesichter, noch einmal spielen

- Der grüne Bereich (`findZone` in `js/ui.js`) wird für genau den Winkel berechnet, den das Rohr gerade hat; loslassen im Grünen trifft. Gelb gestrichelt: gerade ist eine Plattform im Weg.
- `tests/robot.mjs <Spieler 1-4> <Minuten> [3d] [Sekunden zwischen Störungen]`: ein Roboter tippt auf die echten Knöpfe, spielt allein oder online gegen andere Roboter und schreibt jeden Fehler auf. `tests/green.mjs` misst, ob jeder Schuss aus dem Grünen trifft.
- Die Luftabwehr zielt auf die Stelle, von der ein Gegner zuletzt geschossen hat (`t.fx`). Test: `tests/raid.mjs`.
- `js/emote.js`: vier Gesichter je Figur und die Wahl des Schlachtfelds nach dem Kampf. Test: `tests/rematch.mjs`.
- Wer zusammen gespielt hat, steht unter "Played with lately" (`hall.past`).
