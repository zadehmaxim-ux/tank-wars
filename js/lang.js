/* ===== languages: English, German, Persian =====
   The game itself is written in English. Everything that appears on the page passes through tr(), which looks the sentence up here,
   so a new text only needs a line in WORDS. {0} is a part that is translated as well, {=0} is a player's name and stays as it is. */
const LANGS = { en: 'English', de: 'Deutsch', fa: 'فارسی' };
let lang = 'en';
try {
  const l = localStorage.getItem('tanklang');
  const own = String(navigator.language).slice(0, 2);
  lang = l in LANGS ? l : own in LANGS ? own : 'en'; // until somebody chooses: the language of the phone
} catch {}
const WORDS = [
  /* menu */
  ['Battle', 'Kampf', 'نبرد'],
  ['Deck', 'Deck', 'دسته'],
  ['Heroes', 'Helden', 'قهرمان‌ها'],
  ['Friends', 'Freunde', 'دوستان'],
  ['Settings', 'Optionen', 'تنظیمات'],
  ['A new version is ready', 'Eine neue Version ist da', 'نسخهٔ جدید آماده است'],
  ['Update', 'Aktualisieren', 'آپدیت'],
  ['Updating…', 'Wird geladen…', 'در حال آپدیت…'],
  ['Version {0}', 'Version {0}', 'نسخهٔ {0}'],
  ['Language', 'Sprache', 'زبان'],
  ['Easy', 'Leicht', 'آسان'],
  ['Medium', 'Mittel', 'متوسط'],
  ['Hard', 'Schwer', 'سخت'],
  ['2 Players', '2 Spieler', '۲ نفره'],
  ['Battlefield', 'Schlachtfeld', 'میدان نبرد'],
  ['Tanks move', 'Panzer fahren', 'حرکت تانک‌ها'],
  ['Every 2 shots', 'Alle 2 Schüsse', 'هر ۲ شلیک'],
  ['Every 4 shots', 'Alle 4 Schüsse', 'هر ۴ شلیک'],
  ['Every 10 sec', 'Alle 10 Sek.', 'هر ۱۰ ثانیه'],
  ['Drive yourself', 'Selbst fahren', 'خودت بران'],
  ['Every round', 'Jede Runde', 'هر راند'],
  ['Every 2 rounds', 'Alle 2 Runden', 'هر ۲ راند'],
  ['Shot timer: on', 'Schusszeit: an', 'زمان شلیک: روشن'],
  ['Shot timer: off', 'Schusszeit: aus', 'زمان شلیک: خاموش'],
  ['Play online', 'Online spielen', 'بازی آنلاین'],
  ['2 to 4 players', '2 bis 4 Spieler', '۲ تا ۴ بازیکن'],
  ['Play', 'Spielen', 'بازی'],
  ['Menu', 'Menü', 'منو'],
  ['Back', 'Zurück', 'برگشت'],
  ['Name', 'Name', 'نام'],
  ['Player', 'Spieler', 'بازیکن'],
  ['Frontline', 'Front', 'خط مقدم'],
  ['Ruined City', 'Ruinenstadt', 'شهر ویران'],
  ['Desert', 'Wüste', 'کویر'],
  ['Snow Peak', 'Schneegipfel', 'قلهٔ برفی'],
  ['Green Valley', 'Grünes Tal', 'درهٔ سبز'],
  ['Moon', 'Mond', 'ماه'],
  /* settings */
  ['Menu music', 'Musik im Menü', 'موسیقی منو'],
  ['Battle music', 'Musik im Kampf', 'موسیقی هنگام بازی'],
  ['Effects', 'Effekte', 'صدای افکت‌ها'],
  ['Menu background', 'Menü-Hintergrund', 'پررنگی منو'],
  ['Menu see-through or solid', 'Menü durchsichtig oder voll', 'منو شیشه‌ای یا کامل'],
  ['off', 'aus', 'خاموش'],
  ['on', 'an', 'روشن'],
  ['Mute all', 'Alles stumm', 'بی‌صدا'],
  ['Sound on', 'Ton an', 'صدا روشن'],
  /* deck */
  ['Deck builder', 'Deck bauen', 'ساخت دسته'],
  ['Your deck', 'Dein Deck', 'دستهٔ تو'],
  ['{=0}: your deck', '{0}: dein Deck', '{0}: دستهٔ تو'],
  ['All cards', 'Alle Karten', 'همهٔ کارت‌ها'],
  ['{0} in deck', '{0} im Deck', '{0} در دسته'],
  ['+ New deck', '+ Neues Deck', '+ دستهٔ جدید'],
  ['Deck {0} deleted.', 'Deck {0} gelöscht.', 'دستهٔ {0} حذف شد.'],
  ['Undo', 'Rückgängig', 'برگردان'],
  ['Delete', 'Löschen', 'حذف'],
  ['endless', 'endlos', 'بی‌پایان'],
  ['{0} per battle', '{0} pro Kampf', '{0} تا در هر نبرد'],
  ['Take out', 'Entfernen', 'بردار'],
  ['Add', 'Hinzufügen', 'اضافه کن'],
  ['Deck full', 'Deck voll', 'دسته پر است'],
  ['Always in', 'Immer dabei', 'همیشه هست'],
  [
    'Tap any card to see how it works. Tap it again to add it or take it out. Decks save by themselves.',
    'Tippe auf eine Karte, um sie anzusehen. Tippe noch einmal, um sie hinzuzufügen oder zu entfernen. Decks speichern sich selbst.',
    'روی هر کارت بزن تا کارش را ببینی. دوباره بزن تا اضافه یا برداشته شود. دسته‌ها خودشان ذخیره می‌شوند.',
  ],
  ['New deck.', 'Neues Deck.', 'دستهٔ جدید.'],
  ['Tap a card to see it, then add up to 6.', 'Tippe auf eine Karte und füge bis zu 6 hinzu.', 'روی کارت بزن و تا ۶ تا اضافه کن.'],
  ['Battle!', 'Los!', 'نبرد!'],
  ['Battle! {0}', 'Los! {0}', 'نبرد! {0}'],
  ['Deck {0}', 'Deck {0}', 'دستهٔ {0}'],
  /* guide */
  ['Try your ammo', 'Munition testen', 'مهماتت را امتحان کن'],
  ['Near hits do half damage', 'Knapp daneben macht halben Schaden', 'نزدیک خوردن نصف آسیب دارد'],
  ['Start battle', 'Kampf starten', 'شروع نبرد'],
  ['Back to battle', 'Zurück zum Kampf', 'برگشت به نبرد'],
  ['Again', 'Nochmal', 'دوباره'],
  ['Damage {0}', 'Schaden {0}', 'آسیب {0}'],
  ['Blast', 'Explosion', 'انفجار'],
  ['Speed', 'Tempo', 'سرعت'],
  [
    'No way through from here. Try after the next move.',
    'Von hier kein Durchkommen. Nach dem nächsten Zug probieren.',
    'از اینجا راهی نیست. بعد از حرکت بعدی امتحان کن.',
  ],
  ['From here: {0}°, power about {1}', 'Von hier: {0}°, Kraft etwa {1}', 'از اینجا: {0} درجه، قدرت حدود {1}'],
  ['From here: {0}°', 'Von hier: {0}°', 'از اینجا: {0} درجه'],
  ['{0}°, power {1}', '{0}°, Kraft {1}', '{0} درجه، قدرت {1}'],
  /* weapons */
  ['Standard', 'Standard', 'معمولی'],
  ['Swift', 'Blitz', 'تندرو'],
  ['Heavy', 'Wucht', 'سنگین'],
  ['Triple', 'Dreier', 'سه‌تایی'],
  ['Driller', 'Bohrer', 'مته'],
  ['Inferno', 'Inferno', 'آتشین'],
  ['Bouncer', 'Hüpfer', 'جهنده'],
  ['Breaker', 'Brecher', 'دیوارشکن'],
  ['Burst', 'Salve', 'رگبار'],
  ['Seeker', 'Sucher', 'ردیاب'],
  ['Laser', 'Laser', 'لیزر'],
  ['Megaray', 'Strahl', 'ابرپرتو'],
  ['Bomber', 'Bomber', 'بمب‌افکن'],
  ['Net', 'Netz', 'تور'],
  ['Shaker', 'Rüttler', 'لرزاننده'],
  ['All-rounder that never runs out', 'Allrounder, der nie ausgeht', 'همه‌کاره و بی‌پایان'],
  [
    'Lightning fast. A direct hit freezes the enemy: only the standard shell on its next turn',
    'Blitzschnell. Ein Volltreffer friert den Gegner ein: im nächsten Zug nur die Standardgranate',
    'خیلی سریع. ضربهٔ مستقیم حریف را یخ می‌زند: نوبت بعد فقط گلولهٔ معمولی دارد',
  ],
  [
    'Strongest hit, big blast. A direct hit covers the enemy in dust: its green is only half as wide next turn',
    'Stärkster Treffer, große Explosion. Ein Volltreffer hüllt den Gegner in Staub: Sein Grün ist im nächsten Zug nur halb so breit',
    'قوی‌ترین ضربه با انفجار بزرگ. برخورد مستقیم دشمن را در گرد و خاک می‌پوشاند: سبز او در نوبت بعد نصف می‌شود',
  ],
  ['Splits into three at the top of its flight', 'Teilt sich am höchsten Punkt in drei', 'در اوج پرواز سه تکه می‌شود'],
  [
    'Digs through the hill and comes out the other side',
    'Gräbt sich durch den Hügel und kommt drüben raus',
    'تپه را سوراخ می‌کند و از آن طرف بیرون می‌آید',
  ],
  [
    'Sets the ground on fire. A direct hit also sets the tank on fire: 5 damage on each of its next 2 turns',
    'Setzt den Boden in Brand. Ein Volltreffer auch den Panzer: 5 Schaden in jedem seiner nächsten 2 Züge',
    'زمین را آتش می‌زند. ضربهٔ مستقیم تانک را هم آتش می‌زند: در ۲ نوبت بعدی هر بار ۵ آسیب',
  ],
  ['Bounces twice, then explodes', 'Springt zweimal, dann explodiert er', 'دو بار می‌پرد و بعد منفجر می‌شود'],
  [
    'Smashes walls, sandbags and sky plates and keeps going',
    'Zerschlägt Mauern, Sandsäcke und Plattformen und fliegt weiter',
    'دیوار، کیسهٔ شن و سکوها را می‌شکند و ادامه می‌دهد',
  ],
  ['Four small shells at once', 'Vier kleine Granaten auf einmal', 'چهار گلولهٔ کوچک با هم'],
  ['Curves toward the enemy after its highest point', 'Lenkt nach dem höchsten Punkt zum Gegner', 'بعد از اوج به سمت حریف می‌پیچد'],
  [
    'Instant beam. A mirror high in the sky sends it down on the enemy. Shocks the enemy: no laser defence against the next shot',
    'Sofortstrahl. Ein Spiegel hoch am Himmel lenkt ihn auf den Gegner. Schockt den Gegner: keine Laserabwehr gegen den nächsten Schuss',
    'پرتوی آنی. آینه‌ای بالای آسمان آن را روی حریف می‌فرستد. حریف را شوک می‌دهد: برای شلیک بعدی دفاع لیزری ندارد',
  ],
  [
    'Beam that cuts through hills and walls. Shocks the enemy: no laser defence against the next shot',
    'Strahl, der Hügel und Mauern durchschneidet. Schockt den Gegner: keine Laserabwehr gegen den nächsten Schuss',
    'پرتویی که از تپه و دیوار رد می‌شود. حریف را شوک می‌دهد: برای شلیک بعدی دفاع لیزری ندارد',
  ],
  [
    'Land it near the enemy and a plane drops four bombs. Smashes sky plates',
    'Lande ihn nah beim Gegner, dann wirft ein Flugzeug vier Bomben. Zerschlägt Plattformen',
    'نزدیک حریف بینداز تا هواپیما چهار بمب بریزد. سکوها را می‌شکند',
  ],
  [
    'Traps the enemy: it cannot move for two rounds',
    'Fängt den Gegner: Er kann zwei Runden nicht fahren',
    'حریف را گیر می‌اندازد: دو راند نمی‌تواند حرکت کند',
  ],
  [
    'Makes the enemy barrel shake on its next shot',
    'Lässt das Rohr des Gegners beim nächsten Schuss wackeln',
    'لولهٔ حریف در شلیک بعدی می‌لرزد',
  ],
  ['Use it when you are not sure.', 'Nimm ihn, wenn du unsicher bist.', 'وقتی مطمئن نیستی از این استفاده کن.'],
  [
    'Freeze an enemy that has strong cards left.',
    'Friere Gegner ein, die noch starke Karten haben.',
    'حریفی را یخ بزن که هنوز کارت قوی دارد.',
  ],
  ['Hit first, then the enemy has to guess.', 'Triff zuerst, dann muss der Gegner raten.', 'اول بزن، بعد حریف باید حدس بزند.'],
  [
    'Shoot high so the pieces fall around the enemy.',
    'Schieß hoch, dann fallen die Teile um den Gegner.',
    'بالا بزن تا تکه‌ها دور حریف بریزند.',
  ],
  [
    'Enemy behind a hill? Lower the barrel and shoot straight.',
    'Gegner hinter einem Hügel? Rohr senken und gerade schießen.',
    'حریف پشت تپه است؟ لوله را پایین بیاور و مستقیم بزن.',
  ],
  [
    'A direct hit burns on, even if they drive away.',
    'Ein Volltreffer brennt weiter, auch wenn er wegfährt.',
    'ضربهٔ مستقیم می‌سوزاند، حتی اگر فرار کند.',
  ],
  ['Aim a little short so it bounces into them.', 'Ziel etwas kürzer, dann springt er hinein.', 'کمی کوتاه‌تر بزن تا بپرد روی حریف.'],
  ['Enemy behind a wall? Lower the barrel.', 'Gegner hinter einer Mauer? Rohr senken.', 'حریف پشت دیوار است؟ لوله را پایین بیاور.'],
  ['Best up close, where all four hit.', 'Am besten aus der Nähe, wo alle vier treffen.', 'از نزدیک بهتر است تا هر چهار تا بخورند.'],
  ['Shoot high and it finds the way.', 'Schieß hoch, er findet den Weg.', 'بالا بزن، خودش راه را پیدا می‌کند.'],
  [
    'Needs no power. With a hill in the way, bounce it off the plate above.',
    'Braucht keine Kraft. Ist ein Hügel im Weg, lass ihn oben an der Plattform abprallen.',
    'قدرت لازم ندارد. اگر تپه جلویت است، از سکوی بالا کمانه کن.',
  ],
  [
    'Needs no power. Point the barrel right at the enemy.',
    'Braucht keine Kraft. Ziel genau auf den Gegner.',
    'قدرت لازم ندارد. لوله را درست به طرف حریف بگیر.',
  ],
  ['Great for an enemy in a deep pit.', 'Super gegen Gegner in tiefen Gruben.', 'برای حریفی که ته گودال است عالی است.'],
  [
    'After it, the angle stays the same, so shoot again.',
    'Danach bleibt der Winkel gleich, also nochmal schießen.',
    'بعدش زاویه همان می‌ماند، پس دوباره بزن.',
  ],
  ['Low on health? Spoil their next shot.', 'Wenig Leben? Verdirb ihm den nächsten Schuss.', 'جانت کم است؟ شلیک بعدی‌اش را خراب کن.'],
  /* upgrades */
  ['Choose an upgrade', 'Wähle ein Upgrade', 'یک ارتقا انتخاب کن'],
  ['{=0}: choose an upgrade', '{0}: Wähle ein Upgrade', '{0}: یک ارتقا انتخاب کن'],
  ['Defence', 'Abwehr', 'دفاع'],
  ['Twin Shot', 'Doppelschuss', 'شلیک دوتایی'],
  ['Triple Shot', 'Dreifachschuss', 'شلیک سه‌تایی'],
  ['Railgun', 'Railgun', 'تفنگ ریلی'],
  ['Lightning', 'Donnerblitz', 'صاعقه'],
  ['Mega Bomb', 'Megabombe', 'ابربمب'],
  ['Doomsday', 'Weltuntergang', 'آخرالزمان'],
  ['Four Stars', 'Vier Sterne', 'چهار ستاره'],
  ['Star Rain', 'Sternenregen', 'باران ستاره'],
  ['Earth Drill', 'Erdbohrer', 'متهٔ زمین'],
  ['Core Drill', 'Kernbohrer', 'متهٔ هسته'],
  ['Firestorm', 'Feuersturm', 'توفان آتش'],
  ['Volcano', 'Vulkan', 'آتشفشان'],
  ['Boom Ball', 'Bummball', 'توپ انفجاری'],
  ['Chaos Ball', 'Chaosball', 'توپ آشوب'],
  ['Wrecking Ball', 'Abrissbirne', 'گوی ویرانگر'],
  ['Titan', 'Titan', 'تایتان'],
  ['Six Pack', 'Sechserpack', 'شش‌تایی'],
  ['Shell Storm', 'Granatsturm', 'توفان گلوله'],
  ['Hunter', 'Jäger', 'شکارچی'],
  ['Predator', 'Raubtier', 'درنده'],
  ['Plasma', 'Plasma', 'پلاسما'],
  ['Nova Beam', 'Novastrahl', 'پرتوی نوا'],
  ['Gigaray', 'Gigastrahl', 'پرتوی غول'],
  ['Sun Ray', 'Sonnenstrahl', 'پرتوی خورشید'],
  ['Air Raid', 'Luftangriff', 'حملهٔ هوایی'],
  ['Carpet Bombs', 'Bombenteppich', 'فرش بمب'],
  ['Steel Net', 'Stahlnetz', 'تور فولادی'],
  ['Spider Web', 'Spinnennetz', 'تار عنکبوت'],
  ['Earthquake', 'Erdbeben', 'زلزله'],
  ['Meltdown', 'Kernschmelze', 'ذوب کامل'],
  ['One more shell every time you fire', 'Bei jedem Schuss eine Granate mehr', 'در هر شلیک یک گلولهٔ بیشتر'],
  ['Far more damage at the same speed', 'Viel mehr Schaden, gleiches Tempo', 'آسیب خیلی بیشتر با همان سرعت'],
  ['Huge blast and far more damage', 'Riesige Explosion, viel mehr Schaden', 'انفجار عظیم و آسیب خیلی بیشتر'],
  ['Splits into one more piece', 'Teilt sich in ein Stück mehr', 'یک تکهٔ بیشتر می‌شود'],
  ['Digs deeper and hits harder', 'Gräbt tiefer und trifft härter', 'عمیق‌تر می‌کند و محکم‌تر می‌زند'],
  ['Burns longer, hotter and wider', 'Brennt länger, heißer und breiter', 'طولانی‌تر، داغ‌تر و پهن‌تر می‌سوزد'],
  ['Explodes at every bounce', 'Explodiert bei jedem Sprung', 'در هر پرش منفجر می‌شود'],
  ['Wider blast and more damage', 'Größere Explosion, mehr Schaden', 'انفجار بزرگ‌تر و آسیب بیشتر'],
  ['Two more shells at once', 'Zwei Granaten mehr auf einmal', 'دو گلولهٔ بیشتر با هم'],
  ['Turns harder toward the enemy and hits harder', 'Lenkt stärker und trifft härter', 'تیزتر می‌پیچد و محکم‌تر می‌زند'],
  ['Thicker beam, more damage', 'Dickerer Strahl, mehr Schaden', 'پرتوی کلفت‌تر و آسیب بیشتر'],
  ['The plane drops two more bombs', 'Das Flugzeug wirft zwei Bomben mehr', 'هواپیما دو بمب بیشتر می‌اندازد'],
  ['Holds one round longer, more damage', 'Hält eine Runde länger, mehr Schaden', 'یک راند بیشتر نگه می‌دارد، آسیب بیشتر'],
  ['Energy Shield', 'Energieschild', 'سپر انرژی'],
  ['Steel Armour', 'Stahlpanzer', 'زره فولادی'],
  ['Repair', 'Reparatur', 'تعمیر'],
  ['Laser Pack', 'Laserpaket', 'بستهٔ لیزر'],
  ['Mirror', 'Spiegel', 'آینه'],
  ['Swallows the next 30 damage', 'Schluckt die nächsten 30 Schaden', '۳۰ آسیب بعدی را می‌بلعد'],
  [
    'Every shell does 20% less, for the whole battle',
    'Jede Granate macht 20% weniger, den ganzen Kampf',
    'هر گلوله ۲۰٪ کمتر آسیب می‌زند، تا آخر نبرد',
  ],
  ['Fixes your tank at once', 'Repariert deinen Panzer sofort', 'تانکت را فوری تعمیر می‌کند'],
  ['Three more shots for your defence laser', 'Drei Schüsse mehr für deinen Abwehrlaser', 'سه شلیک بیشتر برای لیزر دفاعی'],
  ['The next hit throws half its damage back', 'Der nächste Treffer wirft die Hälfte zurück', 'نصف آسیب ضربهٔ بعدی برمی‌گردد'],
  ['+{0} shield', '+{0} Schild', '+{0} سپر'],
  ['+{0} health', '+{0} Leben', '+{0} جان'],
  ['+{0} laser', '+{0} Laser', '+{0} لیزر'],
  ['{0}% back', '{0}% zurück', '{0}٪ برگشت'],
  /* battle */
  ['Wind', 'Wind', 'باد'],
  ['angle', 'Winkel', 'زاویه'],
  ['Fuel', 'Sprit', 'سوخت'],
  ['Fire', 'Feuer', 'آتش'],
  ['hold, then let go', 'halten, dann loslassen', 'نگه دار و رها کن'],
  ['Ready', 'Fertig', 'آماده'],
  ['stay here', 'hier bleiben', 'همین‌جا می‌مانم'],
  ['You', 'Du', 'تو'],
  ['Enemy', 'Gegner', 'حریف'],
  ['Friend', 'Freund', 'دوست'],
  ['Player 1', 'Spieler 1', 'بازیکن ۱'],
  ['Player 2', 'Spieler 2', 'بازیکن ۲'],
  ['Your turn', 'Du bist dran', 'نوبت توست'],
  ["Enemy's turn", 'Gegner ist dran', 'نوبت حریف'],
  ["{=0}'s turn", '{0} ist dran', 'نوبت {0}'],
  ['{0}, frozen!', '{0}, eingefroren!', '{0}، یخ زده!'],
  ['{0}, full of dust!', '{0}, voller Staub!', '{0}، پر از گرد و غبار!'],
  ['{0}, barrel shaking!', '{0}, das Rohr wackelt!', '{0}، لوله می‌لرزد!'],
  ['Everybody drives!', 'Alle fahren!', 'همه حرکت کنید!'],
  ['Everybody drives now', 'Jetzt fahren alle', 'حالا همه حرکت می‌کنند'],
  ['Waiting for the others', 'Warten auf die anderen', 'منتظر بقیه'],
  ['Tanks on the move', 'Panzer unterwegs', 'تانک‌ها در حرکت‌اند'],
  ['Tanks on the move!', 'Panzer unterwegs!', 'تانک‌ها در حرکت‌اند!'],
  ['Stuck in the net!', 'Im Netz gefangen!', 'در تور گیر کرده!'],
  ['A tank is stuck in the net!', 'Ein Panzer hängt im Netz!', 'یک تانک در تور گیر کرده!'],
  ['No fuel left', 'Kein Sprit mehr', 'سوخت تمام شد'],
  ['This is your border', 'Hier ist deine Grenze', 'اینجا مرز توست'],
  ['Time is up!', 'Zeit vorbei!', 'وقت تمام شد!'],
  ['Out of time!', 'Zeit abgelaufen!', 'وقتش تمام شد!'],
  ['Faster!', 'Schneller!', 'سریع‌تر!'],
  ['Now {0} seconds per shot', 'Jetzt {0} Sekunden pro Schuss', 'حالا {0} ثانیه برای هر شلیک'],
  ['Intercepted!', 'Abgefangen!', 'رهگیری شد!'],
  ['Bombs incoming!', 'Bomben im Anflug!', 'بمب‌ها در راه‌اند!'],
  ['Base hit!', 'Basis getroffen!', 'پایگاه ضربه خورد!'],
  ['Base destroyed!', 'Basis zerstört!', 'پایگاه نابود شد!'],
  ['Near hit', 'Knapp daneben', 'نزدیک خورد'],
  ['Direct hit!', 'Volltreffer!', 'ضربهٔ مستقیم!'],
  ['The shield holds!', 'Der Schild hält!', 'سپر مقاومت کرد!'],
  ['Shield broken!', 'Schild zerbrochen!', 'سپر شکست!'],
  ['Enemy fires: {0}', 'Gegner schießt: {0}', 'حریف شلیک کرد: {0}'],
  ['{0}: set the angle, let go in the green', '{0}: zielen, im Grünen loslassen', '{0}: زاویه را بگیر و در سبز رها کن'],
  [
    'The barrel turns to where this shell can hit',
    'Das Rohr dreht dorthin, wo dieses Geschoss trifft',
    'لوله به جایی می‌چرخد که این گلوله می‌خورد',
  ],
  ['Yellow: a platform is in the way, wait a moment', 'Gelb: Eine Plattform ist im Weg, warte kurz', 'زرد: یک سکو سر راه است، کمی صبر کن'],
  ['Mirrored!', 'Gespiegelt!', 'آینه برگرداند!'],
  ['Netted!', 'Im Netz!', 'در تور افتاد!'],
  ['Jammed!', 'Gestört!', 'لوله لرزید!'],
  ['Behind a wall', 'Hinter einer Mauer', 'پشت دیوار'],
  ['tap others', 'tippe auf andere', 'روی بقیه بزن'],
  [
    'Frozen! Only the standard shell works this turn',
    'Eingefroren! Diesmal geht nur die Standardgranate',
    'یخ زده! این نوبت فقط گلولهٔ معمولی کار می‌کند',
  ],
  [
    'Dust everywhere! The green is only half as wide',
    'Überall Staub! Das Grün ist nur halb so breit',
    'همه‌جا گرد و خاک است! سبز نصف شده است',
  ],
  ['You are out! Watch the rest', 'Du bist raus! Schau zu', 'تو حذف شدی! بقیه را تماشا کن'],
  ['{=0} is out!', '{0} ist raus!', '{0} حذف شد!'],
  ['Intercept', 'Abfangen', 'رهگیری'],
  ['{0} left', 'noch {0}', '{0} مانده'],
  ['{=0}, defend! {0}', '{0}, abwehren! {1}', '{0}، دفاع کن! {1}'],
  ['Lasers cannot be stopped!', 'Laser kann man nicht abwehren!', 'لیزر را نمی‌شود متوقف کرد!'],
  ['Green ring? Tap!', 'Grüner Ring? Tippen!', 'حلقهٔ سبز؟ بزن!'],
  ['Defence used', 'Abwehr benutzt', 'دفاع استفاده شد'],
  ['Get ready: aim your laser', 'Mach dich bereit: Laser ausrichten', 'آماده شو: لیزرت را نشانه بگیر'],
  ['burning', 'brennt', 'در حال سوختن'],
  /* pause and end */
  ['Paused', 'Pause', 'توقف'],
  ['Resume', 'Weiter', 'ادامه'],
  ['Restart', 'Neu starten', 'شروع دوباره'],
  ['Give up', 'Aufgeben', 'تسلیم'],
  ['Give up?', 'Aufgeben?', 'تسلیم می‌شوی؟'],
  ['Exit to menu', 'Zum Menü', 'خروج به منو'],
  ['Leave', 'Verlassen', 'خروج'],
  ['Leave the battle?', 'Kampf verlassen?', 'از نبرد خارج می‌شوی؟'],
  ['Keep fighting', 'Weiterkämpfen', 'ادامهٔ نبرد'],
  ['The battle keeps running online.', 'Der Kampf läuft online weiter.', 'نبرد آنلاین ادامه دارد.'],
  [
    'Your tank is destroyed. The others play on.',
    'Dein Panzer wird zerstört. Die anderen spielen weiter.',
    'تانکت نابود می‌شود. بقیه ادامه می‌دهند.',
  ],
  ['Your friend wins this battle.', 'Dein Freund gewinnt diesen Kampf.', 'دوستت این نبرد را می‌برد.'],
  [
    'You only watch. The battle goes on without you.',
    'Du schaust nur zu. Der Kampf geht ohne dich weiter.',
    'تو فقط تماشا می‌کنی. نبرد بدون تو ادامه دارد.',
  ],
  ['This battle will not be saved.', 'Dieser Kampf wird nicht gespeichert.', 'این نبرد ذخیره نمی‌شود.'],
  ['The enemy wins this battle.', 'Der Gegner gewinnt diesen Kampf.', 'حریف این نبرد را می‌برد.'],
  ['{=0} wins this battle.', '{0} gewinnt diesen Kampf.', '{0} این نبرد را می‌برد.'],
  ['You win!', 'Du gewinnst!', 'بردی!'],
  ['You lose', 'Du verlierst', 'باختی'],
  ['Your team wins!', 'Dein Team gewinnt!', 'تیم تو برد!'],
  ['Your team loses', 'Dein Team verliert', 'تیم تو باخت'],
  ["{=0}'s team wins!", 'Das Team von {0} gewinnt!', 'تیم {0} برد!'],
  ['{=0} wins!', '{0} gewinnt!', '{0} برد!'],
  ['Nobody is left!', 'Keiner ist übrig!', 'هیچ‌کس نماند!'],
  ['Both destroyed!', 'Beide zerstört!', 'هر دو نابود شدند!'],
  ['Play again', 'Nochmal spielen', 'دوباره بازی'],
  ['Same battlefield', 'Gleiches Schlachtfeld', 'همین زمین'],
  ['New battlefield: {0}', 'Neues Schlachtfeld: {0}', 'زمین جدید: {0}'],
  ['{=0} wants to play again: {0}', '{0} möchte nochmal spielen: {1}', '{0} می‌خواهد دوباره بازی کند: {1}'],
  ['My moustache is on fire!', 'Mein Schnurrbart brennt!', 'سبیلم آتش گرفت!'],
  ['Give me a medal!', 'Her mit dem Orden!', 'مدال من کو؟'],
  ['Popcorn! What a show!', 'Popcorn! Was für eine Show!', 'پاپ‌کورن بیار، چه فیلمی!'],
  ['Who ate my sausage?', 'Wer hat meine Wurst gegessen?', 'کی سوسیسم را خورد؟'],
  ['Hammer time!', 'Jetzt kommt der Hammer!', 'چکش آمد!'],
  ['My lipstick broke!', 'Mein Lippenstift ist hin!', 'رژ لبم شکست!'],
  ['Selfie with the winner!', 'Selfie mit der Siegerin!', 'سلفی با برنده!'],
  ['Wake me when you hit!', 'Weck mich, wenn du triffst!', 'هر وقت زدی بیدارم کن!'],
  ['Sorry, Daddy!', 'Sorry, Daddy!', 'Sorry, Daddy!'],
  ['Target locked!', 'Ziel erfasst!', 'هدف قفل شد!'],
  ['I am a volcano!', 'Ich bin ein Vulkan!', 'من آتشفشانم!'],
  ['Unicorn power!', 'Einhorn-Power!', 'قدرت تک‌شاخ!'],
  ['Slip on this!', 'Rutsch mal aus!', 'بیا لیز بخور!'],
  ['Tomato attack!', 'Tomatenangriff!', 'حملهٔ گوجه‌ای!'],
  ['A crab pinched me!', 'Ein Krebs hat mich gezwickt!', 'خرچنگ گازم گرفت!'],
  ['Party on deck!', 'Party an Deck!', 'روی عرشه جشن است!'],
  ['I win while asleep!', 'Ich gewinne im Schlaf!', 'توی خواب هم می‌برم!'],
  ['My teeth flew away!', 'Mein Gebiss ist weg!', 'دندان مصنوعی‌ام پرید!'],
  ['Feed the shark!', 'Futter für den Hai!', 'غذای کوسه شدی!'],
  ['Who pulled the plug?', 'Wer hat den Stecker gezogen?', 'کی برق را کشید؟'],
  ['Watch my moonwalk!', 'Schau, mein Moonwalk!', 'مون‌واکم را ببین!'],
  ['The saddest song ever!', 'Das traurigste Lied der Welt!', 'غمگین‌ترین آهنگ دنیا!'],
  ['Bass cannon ready!', 'Bass-Kanone bereit!', 'توپ باس آماده است!'],
  ['Practice', 'Training', 'تمرین'],
  ['Hit the targets', 'Triff die Ziele', 'هدف‌ها را بزن'],
  ['Tap a target to aim at it', 'Tippe ein Ziel an', 'روی یک هدف بزن تا نشانه بگیری'],
  ['Shots left: {0}', 'Noch {0} Schüsse', '{0} شلیک مانده'],
  ['Targets', 'Ziele', 'هدف'],
  ['All targets hit!', 'Alle Ziele getroffen!', 'همهٔ هدف‌ها را زدی!'],
  ['Shots left over: +{0}', 'Übrige Schüsse: +{0}', 'شلیک‌های مانده: +{0}'],
  ['Points', 'Punkte', 'امتیاز'],
  ['Shots', 'Schüsse', 'شلیک'],
  ['Green on', 'Grün an', 'سبز روشن'],
  ['Green off ×2', 'Grün aus ×2', 'سبز خاموش ×۲'],
  ['{0}: no green, double points', '{0}: kein Grün, doppelte Punkte', '{0}: بدون سبز، امتیاز دو برابر'],
  ['Score: {0}', 'Punkte: {0}', 'امتیاز: {0}'],
  ['Record: {0}', 'Rekord: {0}', 'رکورد: {0}'],
  ['New record!', 'Neuer Rekord!', 'رکورد جدید!'],
  ['Targets hit: {0}', 'Ziele getroffen: {0}', 'هدف‌های زده‌شده: {0}'],
  ['Bullseye!', 'Volltreffer!', 'وسط هدف!'],
  ['Chain reaction!', 'Kettenreaktion!', 'انفجار زنجیره‌ای!'],
  ['Combo ×{0}', 'Kombo ×{0}', 'کمبو ×{0}'],
  ['Finish practice?', 'Training beenden?', 'تمرین تمام شود؟'],
  ['Finish', 'Beenden', 'تمام کن'],
  ['Keep going', 'Weiter üben', 'ادامه بده'],
  ['Your points count.', 'Deine Punkte zählen.', 'امتیازهایت حساب می‌شود.'],
  ['Send a face', 'Gesicht schicken', 'فرستادن ایموجی'],
  ['Host starts the next one', 'Der Host startet den nächsten', 'میزبان بعدی را شروع می‌کند'],
  ['Back to the room', 'Zurück zum Raum', 'برگشت به اتاق'],
  /* heroes */
  ['The Colonel. Loud voice, louder moustache.', 'Der Oberst. Laute Stimme, noch lauterer Schnurrbart.', 'سرهنگ. صدای بلند، سبیل بلندتر.'],
  [
    'The Ace. Never misses, never ruins her hair.',
    'Das Ass. Trifft immer, die Frisur sitzt.',
    'تک‌تیرانداز. نه تیرش خطا می‌رود، نه مویش خراب می‌شود.',
  ],
  ['The Rookie. Small pilot, huge cannon.', 'Der Neuling. Klein am Steuer, riesige Kanone.', 'تازه‌کار. رانندهٔ کوچک، توپ غول‌پیکر.'],
  ['The Captain. Older than the tank he drives.', 'Der Kapitän. Älter als sein Panzer.', 'ناخدا. پیرتر از تانکی که می‌راند.'],
  ['The Rocker. Fights to his own beat.', 'Der Rocker. Kämpft im eigenen Takt.', 'راکر. با ریتم خودش می‌جنگد.'],
  ['Boom! Got you!', 'Bumm! Erwischt!', 'بوم! گرفتمت!'],
  ['Like a colonel!', 'Wie ein Oberst!', 'مثل یک سرهنگ!'],
  ['Want some more?', 'Noch mehr davon?', 'باز هم می‌خواهی؟'],
  ['You rascal!', 'Du Schlingel!', 'ای ناقلا!'],
  ['Ouch, my moustache!', 'Au, mein Schnurrbart!', 'آخ، سبیلم!'],
  ['Take cover!', 'In Deckung!', 'پناه بگیرید!'],
  ['At ease! Victory is ours!', 'Rührt euch! Der Sieg ist unser!', 'آزاد! پیروزی مال ماست!'],
  ['What a shot!', 'Was für ein Schuss!', 'عجب شلیکی!'],
  ['Kisses!', 'Küsschen!', 'بوس!'],
  ['Pretty deadly!', 'Ganz schön tödlich!', 'خوشگل و خطرناک!'],
  ['My hair is ruined!', 'Meine Frisur ist hin!', 'موهایم خراب شد!'],
  ['Now you will see!', 'Jetzt kannst du was erleben!', 'حالا می‌بینی!'],
  ['Oh nooo!', 'Oh neiiin!', 'وای نههه!'],
  ['Queen of the battlefield!', 'Königin des Schlachtfelds!', 'ملکهٔ میدان نبرد!'],
  ['Hoorayyy!', 'Hurraaa!', 'هورااا!'],
  ['Did that tickle?', 'Hat das gekitzelt?', 'قلقلکت آمد؟'],
  ['Na na na na!', 'Ätsch bätsch!', 'دلت بسوزه!'],
  ['I am telling mum!', 'Das sag ich Mama!', 'به مامانم می‌گویم!'],
  ['You are so mean!', 'Du bist so gemein!', 'خیلی بدجنسی!'],
  ['Ow, my nose!', 'Au, meine Nase!', 'آخ، دماغم!'],
  ['I won! I won!', 'Gewonnen! Gewonnen!', 'بردم! بردم!'],
  ['Ho ho ho, kiddo!', 'Hohoho, Kleiner!', 'هو هو هو، کوچولو!'],
  ['Experience, my boy!', 'Erfahrung, mein Junge!', 'تجربه است، پسرم!'],
  ['Just like old times!', 'Wie in alten Zeiten!', 'مثل قدیم‌ها!'],
  ['Oof, my back!', 'Uff, mein Rücken!', 'آخ، کمرم!'],
  ['No manners at all!', 'Keine Manieren!', 'چه بی‌ادب!'],
  ['Where are my glasses?', 'Wo ist meine Brille?', 'عینکم کجاست؟'],
  ['Time to dance!', 'Zeit zum Tanzen!', 'وقت رقص است!'],
  ['Feel the beat!', 'Spür den Beat!', 'ریتم را حس کن!'],
  ["Rock 'n' roll!", "Rock 'n' Roll!", 'راک اند رول!'],
  ['Did you see that?', 'Hast du das gesehen?', 'دیدی؟'],
  ['You cut my song!', 'Mitten in meinem Lied!', 'آهنگم را قطع کردی!'],
  ['No way, man!', 'Echt jetzt, Mann!', 'نه بابا!'],
  ['My headphones broke!', 'Mein Kopfhörer ist kaputt!', 'هدفونم شکست!'],
  ['And that is the encore!', 'Und das war die Zugabe!', 'این هم برای آخرش!'],
  /* room */
  ['Players online: {0}', 'Spieler online: {0}', 'بازیکنان آنلاین: {0}'],
  ['Open to all: on', 'Offen für alle: an', 'باز برای همه: روشن'],
  ['Open to all: off', 'Offen für alle: aus', 'باز برای همه: خاموش'],
  ['Waiting for the other player', 'Warten auf den anderen Spieler', 'منتظر بازیکن دیگر'],
  [
    'Request sent to {0} player. Waiting for a yes',
    'Anfrage an {0} Spieler geschickt. Warten auf ein Ja',
    'درخواست برای {0} بازیکن رفت. منتظر جواب',
  ],
  [
    'Request sent to {0} players. Waiting for a yes',
    'Anfrage an {0} Spieler geschickt. Warten auf ein Ja',
    'درخواست برای {0} بازیکن رفت. منتظر جواب',
  ],
  [
    'Nobody else is online yet. Your request stays open',
    'Noch ist niemand online. Deine Anfrage bleibt offen',
    'هنوز کسی آنلاین نیست. درخواستت باز می‌ماند',
  ],
  ['Each team needs 1 or 2 players', 'Jedes Team braucht 1 oder 2 Spieler', 'هر تیم ۱ یا ۲ بازیکن لازم دارد'],
  ['Connecting…', 'Verbinden…', 'در حال اتصال…'],
  [
    'You are watching. The next battle starts soon',
    'Du schaust zu. Der nächste Kampf beginnt bald',
    'تو تماشاگری. نبرد بعدی به‌زودی شروع می‌شود',
  ],
  ['Loading the battle…', 'Kampf wird geladen…', 'در حال باز کردن نبرد…'],
  ['This room is full (4 players)', 'Dieser Raum ist voll (4 Spieler)', 'این اتاق پر است (۴ بازیکن)'],
  [
    'A battle is running. You join the next one',
    'Ein Kampf läuft. Beim nächsten bist du dabei',
    'یک نبرد در جریان است. از بعدی وارد می‌شوی',
  ],
  ['Ready! Up to 4 can play', 'Bereit! Bis zu 4 können spielen', 'آماده! تا ۴ نفر می‌توانند بازی کنند'],
  ['Ready!', 'Bereit!', 'آماده!'],
  ['Waiting for {=0} to start', 'Warten, bis {0} startet', 'منتظر شروع از طرف {0}'],
  ['Waiting for the host…', 'Warten auf den Host…', 'منتظر میزبان…'],
  ['Free place', 'Freier Platz', 'جای خالی'],
  ['Host', 'Host', 'میزبان'],
  ['{0} win', '{0} Sieg', '{0} برد'],
  ['{0} wins', '{0} Siege', '{0} برد'],
  ['Team A', 'Team A', 'تیم A'],
  ['Team B', 'Team B', 'تیم B'],
  ['Free for all', 'Jeder gegen jeden', 'همه با همه'],
  ['Teams', 'Teams', 'تیمی'],
  [
    'Teams need 3 or 4 players. With 2 it is a duel.',
    'Teams brauchen 3 oder 4 Spieler. Zu zweit ist es ein Duell.',
    'تیمی ۳ یا ۴ بازیکن لازم دارد. با ۲ نفر دوئل است.',
  ],
  [
    '2 against 1: the single tank has more health and shoots every second turn.',
    '2 gegen 1: Der einzelne Panzer hat mehr Leben und schießt jede zweite Runde.',
    '۲ به ۱: تانک تنها جان بیشتری دارد و یک نوبت در میان شلیک می‌کند.',
  ],
  [
    '2 against 2. Your shells never hurt your partner.',
    '2 gegen 2. Deine Granaten verletzen den Partner nie.',
    '۲ به ۲. گلوله‌هایت به هم‌تیمی آسیب نمی‌زنند.',
  ],
  ['Last tank standing wins.', 'Der letzte Panzer gewinnt.', 'آخرین تانک برنده است.'],
  ['Start', 'Start', 'شروع'],
  ['Host starts', 'Host startet', 'میزبان شروع می‌کند'],
  ['Invite on WhatsApp', 'Per WhatsApp einladen', 'دعوت در واتساپ'],
  ['Copy link', 'Link kopieren', 'کپی لینک'],
  ['Copied', 'Kopiert', 'کپی شد'],
  ['Press and hold the link to copy it.', 'Link gedrückt halten, um ihn zu kopieren.', 'لینک را نگه دار تا کپی شود.'],
  [
    "Let's play Tank Wars! Open this link:",
    'Lass uns Tank Wars spielen! Öffne diesen Link:',
    'بیا Tank Wars بازی کنیم! این لینک را باز کن:',
  ],
  ['Connecting again…', 'Neu verbinden…', 'اتصال دوباره…'],
  ['Waiting for {=0}…', 'Warten auf {0}…', 'منتظر {0}…'],
  ['You were away too long', 'Du warst zu lange weg', 'خیلی وقت نبودی'],
  ['{=0} has left the battle', '{0} hat den Kampf verlassen', '{0} از نبرد خارج شد'],
  ['{=0} is away. You win in {1} s', '{0} ist weg. Du gewinnst in {1} s', '{0} نیست. تا {1} ثانیه دیگر می‌بری'],
  ['No internet. The battle has ended', 'Kein Internet. Der Kampf ist beendet', 'اینترنت قطع است. نبرد تمام شد'],
  ['{=0} was away too long', '{0} war zu lange weg', '{0} خیلی وقت نبود'],
  ['{=0} is offline. The battle goes on', '{0} ist offline. Der Kampf geht weiter', '{0} آفلاین شد. نبرد ادامه دارد'],
  ['{0} people are watching', '{0} schauen zu', '{0} نفر بازی را تماشا می‌کنند'],
  ['{=0} is watching', '{0} schaut zu', '{0} تماشا می‌کند'],
  ['Could not open the battle', 'Der Kampf ließ sich nicht öffnen', 'نبرد باز نشد'],
  ['The battle is over', 'Der Kampf ist vorbei', 'نبرد تمام شد'],
  ['👁 Watching live', '👁 Live dabei', '👁 تماشای زنده'],
  ['Stop', 'Beenden', 'پایان'],
  /* friends */
  ['Requests from everyone: on', 'Anfragen von allen: an', 'درخواست از همه: روشن'],
  ['Requests from everyone: off', 'Anfragen von allen: aus', 'درخواست از همه: خاموش'],
  [
    'Nobody else has the game open right now. Friends appear here as soon as they open it.',
    'Gerade hat sonst niemand das Spiel offen. Freunde erscheinen hier, sobald sie es öffnen.',
    'الان کس دیگری بازی را باز ندارد. دوستان همین که بازی را باز کنند اینجا دیده می‌شوند.',
  ],
  ['Friend requests', 'Freundschaftsanfragen', 'درخواست‌های دوستی'],
  ['Played with lately', 'Zuletzt gespielt', 'اخیراً با هم بازی کرده‌اید'],
  ['Players online', 'Spieler online', 'بازیکنان آنلاین'],
  [
    'No friends yet. Press "+ Friend" next to a player who is online.',
    'Noch keine Freunde. Drücke „+ Freund“ neben einem Spieler, der online ist.',
    'هنوز دوستی نداری. کنار یک بازیکن آنلاین «+ دوست» را بزن.',
  ],
  ['Offline', 'Offline', 'آفلاین'],
  ['Online', 'Online', 'آنلاین'],
  ['Online, playing alone', 'Online, spielt allein', 'آنلاین، تنها بازی می‌کند'],
  ['In a room', 'In einem Raum', 'در یک اتاق'],
  ['In a battle', 'Im Kampf', 'در حال نبرد'],
  ['Watching a battle', 'Schaut einem Kampf zu', 'در حال تماشای نبرد'],
  ['Has to reload the page', 'Muss die Seite neu laden', 'باید صفحه را دوباره باز کند'],
  ['Wants to be your friend', 'Möchte dein Freund sein', 'می‌خواهد دوستت باشد'],
  ['wants to be your friend', 'möchte dein Freund sein', 'می‌خواهد دوستت باشد'],
  ['wants to play. Join?', 'möchte spielen. Mitmachen?', 'می‌خواهد بازی کند. می‌آیی؟'],
  ['challenges you!', 'fordert dich heraus!', 'تو را به نبرد دعوت می‌کند!'],
  ['wants to join you', 'möchte zu dir kommen', 'می‌خواهد به اتاقت بیاید'],
  ['Accept', 'Annehmen', 'قبول'],
  ['No', 'Nein', 'نه'],
  ['Join', 'Beitreten', 'ورود'],
  ['Watch', 'Zuschauen', 'تماشا'],
  ['Asked', 'Gefragt', 'فرستاده شد'],
  ['+ Friend', '+ Freund', '+ دوست'],
  ['Friend asked', 'Angefragt', 'درخواست رفت'],
  ['Remove?', 'Entfernen?', 'حذف شود؟'],
  ['{=0} is online', '{0} ist online', '{0} آنلاین شد'],
  ['{=0} is your friend now', '{0} ist jetzt dein Freund', '{0} حالا دوست توست'],
  ['{=0} did not accept', '{0} hat nicht angenommen', '{0} قبول نکرد'],
  ['{=0} accepted!', '{0} hat angenommen!', '{0} قبول کرد!'],
  ['{=0} said no', '{0} hat abgelehnt', '{0} گفت نه'],
  ['{=0} is busy right now', '{0} ist gerade beschäftigt', '{0} الان مشغول است'],
  ['Asked {=0}. Waiting for the answer', '{0} gefragt. Warten auf die Antwort', 'از {0} پرسیدیم. منتظر جواب'],
  ['Asked {=0} to let you in', '{0} gefragt, ob du reinkommen darfst', 'از {0} اجازهٔ ورود خواستیم'],
  ['Opening the battle of {=0}', 'Kampf von {0} wird geöffnet', 'نبرد {0} باز می‌شود'],
  ['Friend request sent to {=0}', 'Freundschaftsanfrage an {0} geschickt', 'درخواست دوستی برای {0} رفت'],
  ['This battle cannot be watched right now', 'Diesem Kampf kann man gerade nicht zuschauen', 'این نبرد را الان نمی‌شود تماشا کرد'],
  [
    '{=0} has an old version and must open the page again',
    '{0} hat eine alte Version und muss die Seite neu öffnen',
    '{0} نسخهٔ قدیمی دارد و باید صفحه را دوباره باز کند',
  ],
  ['{=0} is in a battle right now', '{0} ist gerade im Kampf', '{0} الان در نبرد است'],
  ['{=0} is in another room', '{0} ist in einem anderen Raum', '{0} در اتاق دیگری است'],
  ['The player did not answer', 'Der Spieler hat nicht geantwortet', 'بازیکن جواب نداد'],
  ['{=0} did not answer', '{0} hat nicht geantwortet', '{0} جواب نداد'],
  ['No answer', 'Keine Antwort', 'جوابی نیامد'],
  ['That room is full', 'Der Raum ist voll', 'آن اتاق پر است'],
  ['That room is closed', 'Der Raum ist geschlossen', 'آن اتاق بسته شده است'],
  /* read aloud, not shown */
  ['Previous', 'Zurück', 'قبلی'],
  ['Next', 'Weiter', 'بعدی'],
  ['Opponent', 'Gegner', 'حریف'],
  ['Full screen', 'Vollbild', 'تمام‌صفحه'],
  ['Pause menu', 'Pausemenü', 'منوی توقف'],
  ['Ammo guide', 'Munitionshilfe', 'راهنمای مهمات'],
  ['Drive left', 'Nach links fahren', 'حرکت به چپ'],
  ['Drive right', 'Nach rechts fahren', 'حرکت به راست'],
  ['Barrel up', 'Rohr hoch', 'لوله بالا'],
  ['Barrel down', 'Rohr runter', 'لوله پایین'],
  ['Air defence up', 'Abwehr hoch', 'دفاع بالا'],
  ['Air defence down', 'Abwehr runter', 'دفاع پایین'],
  ['Kind of battle', 'Art des Kampfes', 'نوع نبرد'],
  ['Change team', 'Team wechseln', 'تغییر تیم'],
  ['Menu music on or off', 'Musik im Menü an oder aus', 'موسیقی منو روشن یا خاموش'],
  ['Battle music on or off', 'Musik im Kampf an oder aus', 'موسیقی نبرد روشن یا خاموش'],
  ['Effects on or off', 'Effekte an oder aus', 'افکت‌ها روشن یا خاموش'],
  /* very general forms come last */
  ['{0} at {=1}', '{0} auf {1}', '{0} به {1}'],
  ['{0} −{=1}', '{0} −{1}', '{0} −{1}'],
  ['{=0}: {0}', '{0}: {1}', '{0}: {1}'],
];
const PLAIN = new Map(),
  FORMS = [];
for (const [en, de, fa] of WORDS)
  if (/\{=?\d\}/.test(en)) {
    const raw = [];
    FORMS.push({
      re: new RegExp(
        '^' + en.replace(/[.*+?^$()|[\]\\]/g, '\\$&').replace(/\{(=?)\d\}/g, (_, e) => (raw.push(!!e), '((?:(?![.!?] | · ).)+?)')) + '$',
      ),
      raw,
      de,
      fa,
    });
  } else PLAIN.set(en, { de, fa });
const SELF = /^(You|Enemy|Friend|Player [12])$/,
  digits = s => (lang === 'fa' ? s.replace(/\d/g, d => '۰۱۲۳۴۵۶۷۸۹'[d]) : s),
  known = new Map();
/* one sentence or word; undefined if it is not in the list */
function find(s) {
  const p = PLAIN.get(s);
  if (p) return p[lang];
  const dot = /[.!]$/.test(s) && PLAIN.get(s.slice(0, -1));
  if (dot) return dot[lang] + s.slice(-1);
  /* the own name may carry little pictures for burning, frozen and so on */
  const me = /^(You|Enemy|Friend|Player [12])(:? [^A-Za-z]+)$/.exec(s);
  if (me) return PLAIN.get(me[1])[lang] + digits(me[2]);
  for (const f of FORMS) {
    const m = f.re.exec(s);
    if (!m) continue;
    const v = m.slice(1).map((q, i) => (f.raw[i] ? (SELF.test(q) ? PLAIN.get(q)[lang] : q) : tr(q)));
    return f[lang].replace(/\{(\d)\}/g, (_, i) => v[i]);
  }
}
function tr(s) {
  if (lang === 'en' || !/[A-Za-z]/.test(s)) return digits(s);
  if (known.has(s)) return known.get(s);
  const [, a, t, b] = /^(\s*)([\s\S]*?)(\s*)$/.exec(s);
  let r = find(t);
  /* several parts in one line */
  if (r === undefined && t.includes(' · '))
    r = t
      .split(' · ')
      .map(q => tr(q))
      .join(lang === 'fa' ? ' | ' : ' · ');
  if (r === undefined && / ▸$/.test(t)) r = tr(t.slice(0, -2)) + ' ▸';
  if (r === undefined && / ★+$/.test(t)) r = t.replace(/^(.*) (★+)$/, (_, n, q) => tr(n) + ' ' + q);
  if (r === undefined) {
    const l = t.split(/(?<=[.!?]) +/),
      o = [];
    for (let i = 0; i < l.length;) {
      let j = l.length,
        v;
      for (; j > i; j--) {
        const q = l.slice(i, j).join(' ');
        v = i || j < l.length ? find(q) : undefined;
        if (v !== undefined) break;
      }
      if (v === undefined) {
        j = i + 1;
        v = l[i];
        if (window.tankLost) window.tankLost.add(l[i]); // the tests collect what is missing
      }
      o.push(v);
      i = j;
    }
    r = o.join(' ');
  }
  r = a + digits(r) + b;
  if (/[\u0600-\u06ff]/.test(r)) r = '\u200f' + r; // read from right to left, even if a Latin name comes first
  if (known.size > 800) known.clear();
  known.set(s, r);
  return r;
}
/* for the drawing surface, which does not sort out the reading direction by itself */
const trc = s => (lang === 'fa' ? '\u2067' + tr(s) + '\u2069' : tr(s));

/* ----- keeps the whole page in the chosen language ----- */
const wasEn = new WeakMap(),
  nowIs = new WeakMap(),
  labels = new WeakMap();
function fixText(n) {
  const v = n.data;
  if (!v.trim()) return;
  const p = n.parentElement;
  if (!p || p.closest('body [translate="no"],script,style,svg')) return;
  const en = nowIs.get(n) === v ? wasEn.get(n) : v,
    t = tr(en);
  wasEn.set(n, en);
  nowIs.set(n, t);
  if (t !== v) n.data = t;
}
function fixLabels(e) {
  const o = labels.get(e) || {};
  for (const k of ['aria-label', 'placeholder'])
    if (e.hasAttribute(k)) {
      const v = e.getAttribute(k),
        en = o[k] && o[k][1] === v ? o[k][0] : v,
        t = tr(en).replace('\u200f', '');
      o[k] = [en, t];
      if (t !== v) e.setAttribute(k, t);
    }
  labels.set(e, o);
}
function fixAll(root) {
  if (root.nodeType === 3) {
    fixText(root);
    return;
  }
  if (root.nodeType !== 1) return;
  const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT),
    l = [];
  while (w.nextNode()) l.push(w.currentNode);
  l.forEach(fixText);
  if (root.matches('[aria-label],[placeholder]')) fixLabels(root);
  root.querySelectorAll('[aria-label],[placeholder]').forEach(fixLabels);
}
const seePage = new MutationObserver(l => {
  if (lang === 'en') return;
  for (const m of l)
    if (m.type === 'characterData') {
      if (nowIs.get(m.target) !== m.target.data) fixText(m.target);
    } else m.addedNodes.forEach(fixAll);
  seePage.takeRecords(); // the changes just made are no news
});
function setLang(l) {
  if (!(l in LANGS)) return;
  lang = l;
  known.clear();
  try {
    localStorage.setItem('tanklang', l);
  } catch {}
  document.documentElement.lang = l;
  fixAll(document.body);
  seePage.takeRecords();
}
document.documentElement.lang = lang;
seePage.observe(document.body, { subtree: true, childList: true, characterData: true });
if (lang !== 'en') setLang(lang);
