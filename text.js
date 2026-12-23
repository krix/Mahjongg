/* All wording, German and English. */
const TEXT = {
  de: {
    time: 'Zeit', left: 'Steine', moves: 'Mögliche Züge', points: 'Punkte',
    undo: 'Zurück', hint: 'Tipp', check: 'Prüfen', mix: 'Mischen', newShort: 'Neu', close: 'Schließen', install: 'App installieren',
    language: 'Sprache: Deutsch oder Englisch', askT: 'Laufendes Spiel beenden?', askP: n => `Du hast noch ${n} Steine auf dem Brett. Dieser Spielstand geht verloren.`, stay: 'Weiterspielen', leave: 'Beenden und neu starten',
    newGame: 'Neues Spiel', settings: 'Einstellungen', help: 'Spielregeln', table: 'Spieltisch',
    full: ['Vollbild', 'Vollbild beenden'], soundOn: 'Ton ist an', soundOff: 'Ton ist aus', daily: 'Tagesspiel', again: 'Dieses Spiel neu starten',
    layouts: { turtle: 'Schildkröte', lotus: 'Lotus', pagoda: 'Pagode', garden: 'Zen-Garten', fortress: 'Festung', cube: 'Würfel' },
    levels: ['', 'leicht', 'mittel', 'schwer'], tiles: n => `${n} Steine`, best: t => `Bestzeit ${t}`, noBest: 'Noch nicht gewonnen', wonOnly: 'Gewonnen, noch ohne Bestzeit',
    wide: 'ideal im Querformat',
    tables: { lacquer: 'Lack', jade: 'Jade', night: 'Indigo' },
    sets: {
      live: ['Live-Prüfung', 'Zeigt nach jedem Zug, ob das Spiel noch zu gewinnen ist'],
      dim: ['Blockierte Steine abdunkeln', 'Freie Steine sind sofort zu erkennen'],
      index: ['Ziffern auf den Steinen', 'Kleine Zahlen und Windbuchstaben in der Ecke'],
      sound: ['Ton', 'Klackern und Klänge'],
      fx: ['Effekte', 'Flugbahnen, Funken und Blütenregen'],
    },
    chip: { yes: 'Noch schaffbar', no: 'Nicht mehr schaffbar', noSub: 'Zum letzten lösbaren Stand zurück', wait: 'Wird geprüft', idle: 'Noch schaffbar? Jetzt prüfen', open: 'Ergebnis offen, weiter prüfen' },
    blocked: 'Dieser Stein ist blockiert',
    yes: n => n === 1 ? 'Ja, noch schaffbar. Nur noch ein Paar.' : `Ja, noch schaffbar. Es fehlen noch ${n} Paare.`,
    no: 'Nein. Bewiesen: Kein Weg räumt dieses Brett noch leer.',
    open: 'In der Rechenzeit nicht entschieden. Spiel ruhig weiter oder prüfe noch einmal.',
    hintDead: 'Dieses Paar passt, gewinnen lässt sich das Spiel so aber nicht mehr.',
    hintOpen: 'Dieses Paar passt. Ob es zum Sieg führt, ist noch offen.', hintGood: 'Dieser Zug hält das Spiel lösbar.',
    mixed: 'Neu gemischt. Das Brett ist wieder lösbar.', noMix: 'Mischen hilft hier nicht: Die letzten Steine versperren sich gegenseitig. Nimm Züge zurück.',
    rewound: n => n === 1 ? 'Ein Zug zurückgenommen. Ab hier ist das Spiel lösbar.' : `${n} Züge zurückgenommen. Ab hier ist das Spiel lösbar.`,
    winT: 'Gewonnen!', winP: l => `Das Brett „${l}“ ist komplett abgeräumt.`, record: 'Neuer Rekord', helped: 'Rekorde zählen nur ohne Tipp, ohne Mischen und beim ersten Versuch.',
    stuckT: 'Kein Zug mehr möglich', stuckP: n => `Es liegen noch ${n} Steine, aber kein freies Paar passt zusammen.`,
    rewind: 'Zum letzten lösbaren Stand', another: 'Neues Spiel', retry: 'Gleiches Brett, neue Steine',
    names: { b: 'Bambus', c: 'Zahl', d: 'Kreis', w: ['Ostwind', 'Südwind', 'Westwind', 'Nordwind'], r: ['Roter Drache', 'Grüner Drache', 'Weißer Drache'], f: ['Pflaume', 'Orchidee', 'Chrysantheme', 'Bambuspflanze'], s: ['Frühling', 'Sommer', 'Herbst', 'Winter'] },
    isBlocked: 'blockiert', winds: 'OSWN',
    app: { title: 'Als App installieren', text: 'Eigenes Symbol, mehr Platz und Spielen ohne Internet', button: 'Installieren', update: 'Neue Version verfügbar', now: 'Aktualisieren',
      ios: ['Tippe im Browser auf „Teilen“ (Quadrat mit Pfeil nach oben).', 'Wähle „Zum Home-Bildschirm“.', 'Bestätige mit „Hinzufügen“.'],
      android: ['Öffne das Menü deines Browsers (meist drei Punkte).', 'Wähle „App installieren“ oder „Zum Startbildschirm hinzufügen“.', 'Bestätige mit „Installieren“.'],
      desktop: ['Chrome oder Edge: Klicke rechts in der Adressleiste auf das Installieren-Symbol.', 'Safari auf dem Mac: Wähle „Ablage“, dann „Zum Dock hinzufügen“.'],
      already: 'Schon installiert? Dann öffne das Spiel über sein Symbol, einen roten Drachenstein.' },
    helpHtml: d => `<p>Räume das Brett leer, indem du immer zwei gleiche Steine antippst.</p>
      <h3>Wann ist ein Stein frei?</h3><p>Wenn kein Stein auf ihm liegt und seine linke oder rechte Seite offen ist. Blockierte Steine sind abgedunkelt.</p>
      <h3>Was passt zusammen?</h3><p>Zwei Steine mit demselben Bild, zum Beispiel:</p>${d(['c5', 'c5', 'b3', 'b3'])}
      <p>Jede Blume passt zu jeder Blume (rosa Grund):</p>${d(['f1', 'f2', 'f3', 'f4'])}
      <p>Jede Jahreszeit passt zu jeder Jahreszeit (blauer Grund):</p>${d(['s1', 's2', 's3', 's4'])}
      <h3>Noch schaffbar?</h3><p>Jedes Spiel ist beim Start lösbar. Von vier gleichen Steinen kann man aber die falschen zwei zuerst nehmen. Die Prüfung rechnet das Brett wirklich durch und sagt dir, ob es noch einen Weg zum Sieg gibt.</p>
      <h3>Punkte</h3><p>Ein Paar bringt 100 Punkte. Schnelle Paare hintereinander zählen bis zu fünffach. Die goldene Leiste am oberen Brettrand zeigt, wie lange du dafür noch Zeit hast. Ein Tipp kostet 50, Mischen 300 Punkte. Ein schneller Sieg gibt Zeitbonus. Rekorde zählen nur ohne Tipp, ohne Mischen und beim ersten Versuch. Züge zurücknehmen ist erlaubt.</p>
      <h3>Tastatur</h3><p>Pfeiltasten bewegen, Enter wählt. U Zurück, H Tipp, P Prüfen, M Mischen, N Neu, F Vollbild.</p>`,
  },
  en: {
    time: 'Time', left: 'Tiles', moves: 'Open moves', points: 'Points',
    undo: 'Undo', hint: 'Hint', check: 'Check', mix: 'Shuffle', newShort: 'New', close: 'Close', install: 'Install app',
    language: 'Language: German or English', askT: 'End the current game?', askP: n => `You still have ${n} tiles on the board. This game will be lost.`, stay: 'Keep playing', leave: 'End and start new',
    newGame: 'New game', settings: 'Settings', help: 'How to play', table: 'Table',
    full: ['Full screen', 'Exit full screen'], soundOn: 'Sound is on', soundOff: 'Sound is off', daily: 'Daily game', again: 'Restart this game',
    layouts: { turtle: 'Turtle', lotus: 'Lotus', pagoda: 'Pagoda', garden: 'Zen garden', fortress: 'Fortress', cube: 'Cube' },
    levels: ['', 'easy', 'medium', 'hard'], tiles: n => `${n} tiles`, best: t => `Best time ${t}`, noBest: 'Not won yet', wonOnly: 'Won, no best time yet',
    wide: 'best in landscape',
    tables: { lacquer: 'Lacquer', jade: 'Jade', night: 'Indigo' },
    sets: {
      live: ['Live check', 'Shows after every move whether the game can still be won'],
      dim: ['Darken blocked tiles', 'Free tiles stand out at a glance'],
      index: ['Numbers on tiles', 'Small numbers and wind letters in the corner'],
      sound: ['Sound', 'Tile clicks and chimes'],
      fx: ['Effects', 'Flying tiles, sparks and falling petals'],
    },
    chip: { yes: 'Still winnable', no: 'No longer winnable', noSub: 'Go back to the last winnable position', wait: 'Checking', idle: 'Still winnable? Check now', open: 'Undecided, keep checking' },
    blocked: 'This tile is blocked',
    yes: n => n === 1 ? 'Yes, still winnable. Just one pair to go.' : `Yes, still winnable. ${n} pairs to go.`,
    no: 'No. Proven: no sequence of moves can clear this board.',
    open: 'Not settled in the time allowed. Keep playing or check again.',
    hintDead: 'This pair matches, but the game can no longer be won this way.',
    hintOpen: 'This pair matches. Whether it leads to a win is still open.', hintGood: 'This move keeps the game winnable.',
    mixed: 'Shuffled. The board can be won again.', noMix: 'Shuffling cannot help here: the last tiles block each other. Undo some moves.',
    rewound: n => n === 1 ? 'Took back one move. The game is winnable from here.' : `Took back ${n} moves. The game is winnable from here.`,
    winT: 'You won!', winP: l => `The ${l} board is completely cleared.`, record: 'New record', helped: 'Records only count without hints or shuffles, on the first try.',
    stuckT: 'No moves left', stuckP: n => `${n} tiles remain, but no two free ones match.`,
    rewind: 'Last winnable position', another: 'New game', retry: 'Same layout, new tiles',
    names: { b: 'Bamboo', c: 'Character', d: 'Dot', w: ['East wind', 'South wind', 'West wind', 'North wind'], r: ['Red dragon', 'Green dragon', 'White dragon'], f: ['Plum', 'Orchid', 'Chrysanthemum', 'Bamboo plant'], s: ['Spring', 'Summer', 'Autumn', 'Winter'] },
    isBlocked: 'blocked', winds: 'ESWN',
    app: { title: 'Install as an app', text: 'Its own icon, more room, and play without internet', button: 'Install', update: 'New version available', now: 'Update',
      ios: ['In your browser, tap “Share” (the square with an arrow pointing up).', 'Choose “Add to Home Screen”.', 'Confirm with “Add”.'],
      android: ['Open your browser’s menu (usually three dots).', 'Choose “Install app” or “Add to Home screen”.', 'Confirm with “Install”.'],
      desktop: ['Chrome or Edge: click the install icon at the right of the address bar.', 'Safari on a Mac: choose “File”, then “Add to Dock”.'],
      already: 'Already installed? Open the game from its icon, a red dragon tile.' },
    helpHtml: d => `<p>Clear the board by tapping two matching tiles at a time.</p>
      <h3>When is a tile free?</h3><p>When nothing lies on top of it and its left or right side is open. Blocked tiles are darkened.</p>
      <h3>What matches?</h3><p>Two tiles with the same picture, for example:</p>${d(['c5', 'c5', 'b3', 'b3'])}
      <p>Any flower matches any flower (pink ground):</p>${d(['f1', 'f2', 'f3', 'f4'])}
      <p>Any season matches any season (blue ground):</p>${d(['s1', 's2', 's3', 's4'])}
      <h3>Still winnable?</h3><p>Every game can be won when it starts. But of four equal tiles you can take the wrong two first. The check really works through the board and tells you whether a way to win remains.</p>
      <h3>Points</h3><p>A pair scores 100 points. Quick pairs in a row count up to five times. The gold bar at the top of the board shows how long you have left. A hint costs 50, a shuffle 300. A fast win earns a time bonus. Records only count without hints or shuffles, on the first try. Undo is allowed.</p>
      <h3>Keyboard</h3><p>Arrow keys move, Enter picks. U undo, H hint, P check, M shuffle, N new, F full screen.</p>`,
  },
};
