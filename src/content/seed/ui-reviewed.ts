import type { Localized } from "@/lib/i18n/localized";
import type { UiKey } from "./ui-strings";

/**
 * Reviewed translations of interface strings in the languages the pipeline
 * machine-translates (not English and not the hand-written languages of
 * ui-strings.ts). Written by the `/translation-review` skill
 * (.claude/skills/translation-review/SKILL.md), which reads the live strings
 * and fixes what the per-string machine translation got wrong: a button named
 * differently from the button, a game term that changes from one text to the
 * next, a wrong role or meaning.
 *
 * Each entry repeats the English it was reviewed against. `--sync-ui` writes
 * the languages over the machine translation only while that English is
 * still the text (and a test fails on a stale entry: review it again or
 * delete it), so a fix never outlives the sentence it translates. The row's
 * source hash stays the English one, so the pipeline keeps the fix.
 */
export type ReviewedText = { en: string } & Localized;

export const REVIEWED_UI: Partial<Record<UiKey, ReviewedText>> = {
  "checklist.commanderHint": {
    en: "How the battle commander runs the battle and keeps rally leaders and joiners on the plan.",
    it: "Come il comandante di battaglia gestisce lo scontro e mantiene leader delle adunate e partecipanti fedeli al piano.",
    tr: "Savaş komutanı savaşı nasıl yönetir ve seferberlik liderleriyle katılımcıları plana nasıl bağlı tutar.",
  },
  "checklist.locked.body": {
    en: "Enter the commander checklist password from the council. It is not the battle-plan or rally-leader password.",
    it: "Inserisci la password della checklist dei comandanti fornita dal consiglio. Non è la password del piano di battaglia né quella dei leader delle adunate.",
    tr: "Konseyden aldığın komutan kontrol listesi şifresini gir. Bu, savaş planı veya seferberlik lideri şifresi değildir.",
  },
  "home.giftCodes": {
    en: "Gift codes",
    ja: "交換コード",
  },
  "home.giftCodesHint": {
    en: "Redeem in game: Profile → Settings → Gift Code.",
    ja: "ゲーム内で引き換え：プロフィール → 設定 → 交換コード",
  },
  "home.giftCodesSource": {
    en: "New codes come from {site}, checked every hour.",
    ja: "新しい交換コードは{site}から取得され、1時間ごとに確認されます。",
  },
  "home.kvkCard.body": {
    en: "Formations to prepare, coordinators and instructions for the next castle battle or KvK. Password protected — ask your R4/R5.",
    ja: "次の王城決戦またはKvKに向けて準備する編成、コーディネーター、指示。パスワード保護 — R4/R5に聞いてね。",
    "zh-TW": "下一場王城爭奪戰或 KvK 需準備的編隊、協調員與說明。受密碼保護——請向你的 R4/R5 索取。",
    it: "Formazioni da preparare, coordinatori e istruzioni per la prossima Battaglia del Castello o KvK. Protetto da password: chiedi al tuo R4/R5.",
    tr: "Bir sonraki Şato Savaşı veya KvK için hazırlanacak dizilişler, koordinatörler ve talimatlar. Şifre korumalı — R4/R5'ine sor.",
  },
  "home.noGiftCodes": {
    en: "No active gift codes right now.",
    ja: "現在有効な交換コードはありません。",
  },
  "home.transfersOpen": {
    en: "Transfers open",
    ja: "移民受付中",
  },
  "joiners.error.troops": {
    en: "Pick the tier and the Truegold level.",
    fr: "Choisissez le palier et le niveau d'Or Véritable.",
    it: "Scegli il livello e il livello di Adamantio.",
    tr: "Kademeyi ve Hasaltın seviyesini seç.",
    ja: "ティアと黄金レベルを選択してください。",
  },
  "joiners.heroes.hint": {
    en: "Do you have any of these heroes at **4 stars or more**, with the Top Expedition Skill (the top-right skill with the flag icon) at **level 5**? Tick each one you have like that.",
    tr: "Bu kahramanlardan herhangi birine sahip misin; **4 yıldız veya üzeri** olan ve Ana Sefer Yeteneğine (sağ üstte bayraklı beceri) **5. seviyede** sahip olanlardan? Sahip olduğun her birini işaretle.",
  },
  "joiners.heroes.none": {
    en: "None of these at 4★ with the top-right skill at level 5",
    tr: "Hiçbiri 4★ değil ve Ana Sefer Yeteneği seviye 5 değil",
  },
  "joiners.how": {
    en: "One answer per account. The council uses the answers to place joiners with the rally leaders. Check it before you send: a sent answer can't be changed here.",
    it: "Una risposta per account. Il consiglio usa le risposte per assegnare chi si unisce ai leader delle adunate. Controllala prima di inviare: una risposta inviata non può essere modificata qui.",
    tr: "Hesap başına bir cevap. Konsey, katılanları seferberlik liderleriyle eşleştirmek için cevapları kullanır. Göndermeden önce kontrol et: gönderilen cevap burada değiştirilemez.",
  },
  "joiners.subtitle": {
    en: "Tell the council when you can join rallies on battle day, and what you bring.",
    it: "Comunica al consiglio quando puoi unirti alle adunate il giorno della battaglia e cosa porti con te.",
    tr: "Savaş günü hangi seferberliklere katılabileceğini ve neler getirebileceğini konseye bildir.",
  },
  "joiners.tg": {
    en: "Truegold level",
    fr: "Niveau d'Or Véritable",
    it: "Livello Adamantio",
    tr: "Hasaltın seviyesi",
    ja: "黄金レベル",
  },
  "joiners.troops.hint": {
    en: "For each troop type pick the tier and the Truegold level of your best troops. They are two separate things: pick both.",
    fr: "Pour chaque type de troupe, choisissez le niveau et le niveau d'Or Véritable de vos meilleures troupes. Ce sont deux éléments distincts : choisissez les deux.",
    it: "Per ogni tipo di truppa scegli il livello e il livello di Adamantio delle tue truppe migliori. Sono due cose separate: scegline entrambe.",
    tr: "Her birlik türü için en iyi birliklerinizin kademesini ve Hasaltın seviyesini seçin. Bunlar iki ayrı şeydir: ikisini de seçin.",
    ja: "各兵種について、最も強い部隊の階級と黄金レベルを選択してください。両者は別々の項目ですので、どちらも選択してください。",
  },
  "kvk.coordinators": {
    en: "Coordinators",
    ja: "コーディネーター",
    "zh-TW": "協調員",
  },
  "kvk.coordinators.hint": {
    en: "The coordinators run our two battle alliances: [KvK] rallies the castle, [TMP] counter-rallies. Follow their instructions on battle day — they decide who goes where and which formation to use.",
    ja: "コーディネーターが2つの戦闘同盟を率います：[KvK]は王城に集結、[TMP]はカウンター集結を担当。決戦の日はコーディネーターの指示に従ってね — 誰がどこへ行き、どの編成を使うかはコーディネーターが決めます。",
    "zh-TW": "協調員負責帶領我們的兩個作戰聯盟：[KvK] 集結王城，[TMP] 負責反集結。開戰日請聽從他們的指示 — 由他們決定誰去哪裡、使用哪個陣容。",
    it: "I coordinatori guidano le nostre due alleanze di battaglia: [KvK] fa le adunate sul castello, [TMP] le contro-adunate. Segui le loro istruzioni nel giorno della battaglia: decidono loro chi va dove e quale formazione usare.",
    tr: "Koordinatörler iki savaş ittifakımızı yönetir: [KvK] şatoya seferberlik yapar, [TMP] karşı seferberlik yapar. Savaş günü talimatlarına uy — kimin nereye gideceğine ve hangi dizilişin kullanılacağına onlar karar verir.",
  },
  "kvk.coordinators.kvk": {
    en: "[KvK] alliance — castle rallies",
    tr: "[KvK] ittifakı — şato seferberlikleri",
    ja: "[KvK]同盟 — 王城への集結",
  },
  "kvk.cycle": {
    en: "Castle battle and KvK alternate every two weeks. This page always shows the plan for the next one.",
    it: "Battaglia del Castello e KvK si alternano ogni due settimane. Questa pagina mostra sempre il piano per la prossima.",
    tr: "Şato Savaşı ve KvK iki haftada bir dönüşümlü yapılır. Bu sayfa her zaman bir sonrakinin planını gösterir.",
    ja: "王城決戦とKvKは2週間ごとに交互に行われます。このページには常に次回の作戦が表示されます。",
  },
  "kvk.event.castle_battle": {
    en: "Internal castle battle · practice",
    it: "Battaglia del Castello interna · allenamento",
    tr: "İç Şato Savaşı · antrenman",
    ja: "王国内の王城決戦・練習",
  },
  "kvk.formations.hint": {
    en: "Prepare every formation below in advance and save each one in the game's Troop Ratio presets. The coordinators tell you which one to use.",
    ja: "以下の編成をすべて事前に準備し、ゲーム内の兵士比率プリセットにそれぞれ保存してね。どれを使うかはコーディネーターが伝えます。",
    "zh-TW": "請事先準備好以下所有陣容，並分別儲存在遊戲的部隊比例預設中。協調員會告訴你要用哪一個。",
    fr: "Prépare à l'avance toutes les formations ci-dessous et enregistre chacune dans les préréglages de taux de troupes du jeu. Les coordinateurs t'indiqueront laquelle utiliser.",
  },
  "kvk.menu.joinersHint": {
    en: "Say when you can join rallies",
    it: "Indica quando puoi unirti alle adunate",
    tr: "Seferberliğe ne zaman katılabileceğini belirt",
  },
  "kvk.menu.leaders": {
    en: "Rally leaders",
    it: "Leader delle adunate",
    tr: "Seferberlik liderleri",
  },
  "kvk.menu.leadersHint": {
    en: "Who leads which rally",
    fr: "Qui mène quel ralliement",
    it: "Chi guida quale adunata",
    tr: "Hangi seferberliği kim yönetiyor",
  },
  "kvk.menu.ministry": {
    en: "Ministry sign-up",
    ja: "役職任命の申請",
  },
  "kvk.menu.rallySync": {
    en: "Rally Sync",
    ja: "集結同期",
    it: "Sincronizzazione Adunate",
    tr: "Seferberlik Senkronu",
  },
  "kvk.menu.rallySyncHint": {
    en: "Same-second hits for rally leaders",
    fr: "Impacts à la même seconde pour les chefs de ralliement",
    it: "Colpi nello stesso secondo per i leader delle adunate",
    tr: "Seferberlik liderleri için aynı saniyede vuruşlar",
  },
  "kvk.req.skill": {
    en: "Only use heroes whose Top Expedition Skill (the top-right skill with the flag icon) is at level {level}.",
    tr: "Yalnızca Ana Sefer Yeteneği (bayrak simgeli sağ üstteki beceri) {level} seviyesinde olan kahramanları kullan.",
  },
  "kvk.role.garrison_join": {
    en: "Garrison join",
    it: "Unisciti al presidio",
  },
  "kvk.role.garrison_lead": {
    en: "Garrison lead",
    it: "Leader del presidio",
  },
  "kvk.role.join": {
    en: "Rally or garrison join",
    fr: "Rejoindre un ralliement ou une garnison",
    it: "Unisciti ad adunata o presidio",
    tr: "Seferberliğe veya garnizona katıl",
  },
  "kvk.role.lead": {
    en: "Rally or garrison lead",
    fr: "Chef de ralliement ou de garnison",
    it: "Leader di adunata o presidio",
    tr: "Seferberlik veya garnizon lideri",
  },
  "kvk.role.rally_join": {
    en: "Rally join",
    fr: "Rejoindre un ralliement",
    it: "Partecipa all'adunata",
  },
  "kvk.role.rally_lead": {
    en: "Rally lead",
    fr: "Chef de ralliement",
    it: "Guida adunata",
  },
  "kvk.skillLevel": {
    en: "Top Expedition Skill level",
    tr: "Ana Sefer Yeteneği seviyesi",
  },
  "kvk.subtitle": {
    en: "Formations, coordinators and instructions for the next castle battle or KvK. For governors of Kingdom 1241 only.",
    ja: "次の王城決戦またはKvKの編成、コーディネーター、指示。Kingdom 1241の領主専用です。",
    "zh-TW": "下一場王城戰或 KvK 的陣容、協調員與說明。僅限 Kingdom 1241 的領主。",
    it: "Formazioni, coordinatori e istruzioni per la prossima Battaglia del Castello o KvK. Solo per i governatori di Kingdom 1241.",
    tr: "Bir sonraki Şato Savaşı veya KvK için dizilişler, koordinatörler ve talimatlar. Yalnızca Kingdom 1241 valileri için.",
  },
  "kvk.troopRatio": {
    en: "Troop ratio",
    fr: "Taux de Troupes",
    tr: "Birlik Oranı",
    ja: "兵士比率",
  },
  "leaders.audience.garrison": {
    en: "Garrison leads",
    it: "Leader del presidio",
  },
  "leaders.audience.rally": {
    en: "Rally leads",
    it: "Leader delle adunate",
    tr: "Seferberlik liderleri",
  },
  "leaders.locked.body": {
    en: "Enter the rally leaders' password from your coordinator. It is not the battle-plan password.",
    it: "Inserisci la password dei leader delle adunate che ti ha dato il tuo coordinatore. Non è la password del piano di battaglia.",
    tr: "Koordinatöründen aldığın seferberlik liderleri şifresini gir. Bu, savaş planı şifresi değildir.",
  },
  "leaders.noPlan": {
    en: "No rally-leader plan has been published for the next battle yet.",
    it: "Non è ancora stato pubblicato nessun piano dei leader delle adunate per la prossima battaglia.",
    tr: "Bir sonraki savaş için henüz seferberlik lideri planı yayınlanmadı.",
  },
  "leaders.overview": {
    en: "Find your name below. Your card shows your battle team, where to teleport, when to start your rally (in UTC and in your own time) and when to activate your pets: their boost lasts two hours, so the council spreads the activations over the battle. Work out your march time before the battle.",
    it: "Trova il tuo nome qui sotto. La tua scheda mostra la tua squadra di battaglia, dove teletrasportarti, quando avviare la tua adunata (in UTC e nel tuo orario locale) e quando attivare i tuoi animaletti: il loro potenziamento dura due ore, quindi il consiglio distribuisce le attivazioni durante la battaglia. Calcola il tempo di marcia prima della battaglia.",
    fr: "Trouve ton nom ci-dessous. Ta carte indique ton équipe de bataille, où te téléporter, quand lancer ton ralliement (en UTC et à ton heure locale) et quand activer tes animaux : leur bonus dure deux heures, donc le conseil répartit les activations sur toute la bataille. Calcule ton temps de marche avant la bataille.",
    tr: "Aşağıda adını bul. Kartında savaş takımın, nereye ışınlanacağın, seferberliğini ne zaman başlatacağın (UTC ve kendi saatine göre) ve evcil hayvanlarını ne zaman etkinleştireceğin yazıyor: güçlendirmeleri iki saat sürer, bu yüzden konsey etkinleştirmeleri savaş boyunca dağıtır. Savaştan önce sefer süreni hesapla.",
  },
  "leaders.pets": {
    en: "Pets",
    it: "Animaletti",
    fr: "Animaux",
  },
  "leaders.ralliesHint": {
    en: "Each leader uses their own heroes and the troop ratio shown.",
    fr: "Chaque leader utilise ses propres héros et le taux de troupes indiqué.",
    it: "Ogni leader usa i propri eroi e il rateo truppe indicato.",
    ja: "各リーダーは自分の英雄と表示された兵士比率を使用します。",
  },
  "leaders.start": {
    en: "Start the rally",
    fr: "Lancer le ralliement",
    it: "Avvia l'adunata",
    tr: "Seferberliği başlat",
  },
  "leaders.startCalled": {
    en: "When your coordinator calls it",
    "zh-TW": "當你的協調員下令時",
  },
  "leaders.subtitle": {
    en: "Who leads which rally, with which heroes and troop ratio. For the kingdom's rally leaders only.",
    fr: "Qui mène quel ralliement, avec quels héros et quel taux de troupes. Réservé aux chefs de ralliement du royaume.",
    it: "Chi guida quale adunata, con quali Eroi e quale rateo truppe. Solo per i leader delle adunate del Regno.",
    tr: "Hangi seferberlikte kimin lider olduğu, hangi kahramanlar ve birlik oranıyla. Yalnızca krallığın seferberlik liderleri için.",
    ja: "誰がどの集結を、どの英雄と兵士比率で率いるか。王国の集結リーダー専用です。",
  },
  "leaders.title": {
    en: "Rally-leader plan",
    it: "Piano dei leader delle adunate",
    tr: "Seferberlik lideri planı",
  },
  "leaders.unavailable": {
    en: "The rally-leader plan is not available right now. Try again later.",
    it: "Il piano dei leader delle adunate non è disponibile al momento. Riprova più tardi.",
    tr: "Seferberlik lideri planı şu anda kullanılamıyor. Lütfen daha sonra tekrar dene.",
  },
  "ministry.closedDay": {
    en: "Sign-ups for this day are closed. A moderator can still change your entry.",
    "zh-TW": "這一天的報名已截止。版主仍可以修改您的登記內容。",
  },
  "ministry.error.noAmount": {
    en: "Enter what you will use on this day.",
    "zh-TW": "請輸入您這一天要使用的內容。",
  },
  "ministry.mine.another": {
    en: "Sign up another account",
    "zh-TW": "為另一個帳號報名",
  },
  "ministry.mine.locked": {
    en: "A deadline has passed for this sign-up. Ask a moderator to remove it.",
    "zh-TW": "此報名已過截止時間，請聯絡版主將其移除。",
  },
  "ministry.mine.noAppointment": {
    en: "No appointment on this day: every time you picked went to a player with a higher score. Message a moderator in the game for one of the free times.",
    "zh-TW": "這一天沒有任命：您選擇的每個時間都分給了分數較高的玩家。請在遊戲中私訊版主，索取其中一個空閒時段。",
  },
  "ministry.mine.withdraw": {
    en: "Withdraw",
    ja: "取り下げる",
  },
  "ministry.mine.withdraw.confirm": {
    en: "Tap again to withdraw",
    ja: "もう一度タップして取り下げる",
  },
  "ministry.rank.speedups": {
    en: "This day is ranked by your training speedups: {time}",
    fr: "Ce jour est classé selon vos accélérateurs d'entraînement : {time}",
  },
  "ministry.roster.all": {
    en: "All times",
    tr: "Tüm saatler",
  },
  "ministry.roster.col.local": {
    en: "Your time",
    tr: "Sizin saatiniz",
    fr: "Votre heure",
  },
  "ministry.roster.find.noSlot": {
    en: "{name} is signed up but has no appointment on this day.",
    "zh-TW": "{name} 已報名，但這一天沒有安排任何職務。",
  },
  "ministry.roster.find.none": {
    en: "Nobody on this day's list matches.",
    it: "Nessuno nell'elenco di questo giorno corrisponde.",
    ja: "この日のリストに該当する人はいません。",
    "zh-TW": "這一天的名單中沒有符合的人。",
  },
  "ministry.roster.free": {
    en: "Free",
    tr: "Boş",
    it: "Libero",
    ja: "空き",
    "zh-TW": "空閒",
    fr: "Libre",
  },
  "ministry.roster.freeNote": {
    en: "The times marked \"Free\" have nobody yet. Want one? Message a moderator in the game.",
    tr: "\"Boş\" olarak işaretlenen saatlerde henüz kimse yok. Bir tane ister misiniz? Oyun içinden bir moderatöre mesaj gönderin.",
    it: "Gli orari contrassegnati come \"Libero\" non hanno ancora nessuno. Ne vuoi uno? Scrivi a un moderatore nel gioco.",
    ja: "「空き」と表示されている時間枠にはまだ誰もいません。ご希望の場合は、ゲーム内でモデレーターにメッセージをお送りください。",
    "zh-TW": "標示為「空閒」的時段目前還沒有人。想要一個嗎？請在遊戲中私訊版主。",
  },
  "ministry.roster.onlyFree": {
    en: "Free times only",
    tr: "Yalnızca boş saatler",
    it: "Solo orari liberi",
    ja: "空きの時間のみ",
    "zh-TW": "僅顯示空閒時段",
    fr: "Créneaux libres uniquement",
  },
  "ministry.score": {
    en: "Your score for this day: {points} points",
    tr: "Bu gün için puanınız: {points} puan",
    it: "Il tuo punteggio per questo giorno: {points} punti",
    "zh-TW": "你這一天的分數：{points} 分",
    fr: "Votre score pour ce jour : {points} points",
  },
  "ministry.slots.local": {
    en: "My time",
    tr: "Benim saatim",
    ja: "自分の時刻",
    fr: "Mon heure",
  },
  "ministry.speedups.research": {
    en: "Research speedups you will use",
    "zh-TW": "你會使用的研究加速",
  },
  "ministry.submit": {
    en: "Sign up",
    "zh-TW": "報名",
  },
  "ministry.title": {
    en: "Ministry appointments",
    ja: "役職任命",
  },
  // Set before the first machine run: the top bar's label threshold was measured with these words (NavLinks.tsx).
  "nav.transfers": {
    en: "Transfers",
    tr: "Transferler",
    it: "Trasferimenti",
    fr: "Transferts",
    ja: "王国移民",
  },
  "prep.council.hint": {
    en: "Truegold, Tempered Truegold and construction speedups score on Days 1, 2 and 5, and so do Truegold Dust and research speedups. Use each group on its buff day, marked ✅; the other two days are 🆗. Troops are trained on Day 4, the only day they score.",
    tr: "Hasaltın, Tavlı Hasaltın ve inşaat hızlandırmaları 1., 2. ve 5. günlerde puan kazandırır; Hasaltın Tozu ve araştırma hızlandırmaları da öyledir. Her grubu kendi güçlendirme gününde kullanın, ✅ ile işaretli. Diğer iki gün 🆗. Birlikler yalnızca 4. günde eğitilir ve puan kazandıran tek gün odur.",
    ja: "黄金、精製黄金、建設加速は1日目、2日目、5日目に得点対象となり、黄金微粒子と研究加速も同じです。各グループは、✅の付いたそれぞれのバフの日に使用してください。残りの2日は🆗です。兵士の訓練は4日目に行います。得点になるのはその日だけです。",
    "zh-TW": "純金、淬鍊純金和建設加速在第1、2、5天計分，純金粉塵和研究加速也一樣。請在各組標記為✅的增益日使用；其餘兩天為🆗。士兵在第4天訓練，只有這一天計分。",
    fr: "Or Véritable, Or Véritable Trempé et accélérateurs de construction rapportent des points les jours 1, 2 et 5, tout comme la Poussière d'Or Véritable et les accélérateurs de recherche. Utilisez chaque groupe le jour de son bonus, marqué ✅ ; les deux autres jours sont 🆗. L'entraînement des troupes se fait le jour 4, le seul jour où il rapporte des points.",
    it: "Adamantio, Adamantio Temprato e acceleratori di costruzione fanno punti nei Giorni 1, 2 e 5, e così anche Polvere di Adamantio e acceleratori di ricerca. Usa ciascun gruppo nel suo giorno di bonus, contrassegnato con ✅; gli altri due giorni sono 🆗. Le truppe vengono addestrate nel Giorno 4, l'unico giorno in cui fanno punti.",
  },
  "prep.group.best": {
    en: "Use today",
    tr: "Bugün kullan",
    ja: "今日使う",
    "zh-TW": "今天使用",
  },
  "prep.group.tips": {
    en: "Remember",
    ja: "覚えておくこと",
    "zh-TW": "注意事項",
    fr: "À retenir",
  },
  "prep.intel.complete": {
    en: "Complete",
    fr: "Terminer",
  },
  "prep.intel.hint": {
    en: "Save today's intel missions so Day {day} opens with three batches.",
    tr: "Bugünkü Bilgi Görevlerini sakla, böylece {day}. Gün üç partiyle açılsın.",
    ja: "今日の情報イベントを残しておけば、{day}日目に3回分まとめて実行できます。",
  },
  "prep.intel.step.open": {
    en: "Day {day} begins: claim the saved 08:00 rewards, then complete every intel mission available: the waiting ones, the fresh ones and Master Pan's new set.",
    it: "Inizia il giorno {day}: riscatta le ricompense delle 08:00 messe da parte, poi completa tutte le missioni di intel disponibili: quelle in attesa, quelle nuove e il nuovo set di Master Pan.",
    tr: "{day}. gün başlıyor: biriktirdiğin 08:00 ödüllerini al, ardından mevcut tüm Bilgi Görevlerini tamamla: bekleyenleri, yenileri ve Master Pan'ın yeni setini.",
    ja: "{day}日目開始：保存しておいた08:00の報酬を受け取り、受けられる情報イベントをすべて完了しよう：残っていた任務、新しい任務、そしてマスター・パンの新しい任務セット。",
  },
  "prep.item.charms": {
    en: "Governor Charms",
    fr: "Talismans du Gouverneur",
    it: "Talismani Governatore",
    ja: "領主宝石",
  },
  "prep.item.emblem": {
    en: "Master Emblems",
    fr: "Emblèmes d'expert",
    it: "Emblemi Maestro",
    ja: "マスターバッジ",
  },
  "prep.item.gear": {
    en: "Governor Gear",
    tr: "Vali Donanımı",
  },
  "prep.item.hammers": {
    en: "Forgehammers",
    it: "Martelli da Forgia",
    tr: "Demirci Çekiçleri",
  },
  "prep.item.intel": {
    en: "Watchtower intel",
    fr: "Renseignements de l'Observatoire",
    it: "Missioni Intel della Torre di Guardia",
    tr: "Bekçi Kulesi Bilgi Görevleri",
    ja: "ハヤブサの塔の情報イベント",
  },
  "prep.item.manuscript": {
    en: "Master's Manuscripts",
    ja: "マスターノート",
    fr: "Manuscrits d'expert",
    tr: "Uzmanın El Yazmaları",
  },
  "prep.item.pets": {
    en: "Pet XP & taming marks",
    fr: "XP d'animal et marques de dressage",
    it: "XP degli Animaletti e Marchi del Domatore",
    ja: "ペット経験値＆調教印",
  },
  "prep.item.research": {
    en: "Research & speedups",
    fr: "Recherche et accélérateurs",
  },
  "prep.item.shards": {
    en: "Hero Shards",
    it: "Frammenti di Eroe",
  },
  "prep.item.temperedTruegold": {
    en: "Tempered Truegold",
    it: "Adamantio Temprato",
    fr: "Or Véritable Trempé",
    tr: "Tavlı Hasaltın",
    ja: "精製黄金",
  },
  "prep.item.tgDust": {
    en: "Truegold Dust",
    fr: "Poussière d'Or Véritable",
    it: "Polvere di Adamantio",
    tr: "Hasaltın Tozu",
    ja: "黄金微粒子",
  },
  "prep.item.truegold": {
    en: "Truegold",
    fr: "Or Véritable",
    it: "Adamantio",
    tr: "Hasaltın",
    ja: "黄金",
  },
  "prep.item.widgets": {
    en: "Widgets",
    fr: "Composants (Équipement Exclusif)",
    it: "Gadget (Equipaggiamento Esclusivo)",
    tr: "Aletler (Özel Donanım)",
    ja: "英雄専用装備対応パーツ",
  },
  "prep.mark.ok": {
    en: "OK",
    "zh-TW": "可以",
  },
  "prep.points.perScore": {
    en: "{n} pts per +1 score",
    "zh-TW": "每 +1 評分得 {n} 分",
  },
  "prep.points.pets": {
    en: "Advanced mark {advanced} · Common mark {common} · {advancement} per +1 pet advancement",
    fr: "Marque avancée {advanced} · Marque commune {common} · {advancement} par +1 d'évolution d'animal",
    it: "Marchio avanzato {advanced} · Marchio comune {common} · {advancement} per +1 avanzamento dell'Animaletto",
  },
  "prep.save.emblems": {
    en: "Master Emblems",
    fr: "Emblèmes d'expert",
    ja: "マスターバッジ",
  },
  "prep.save.gems": {
    en: "Gems",
    ja: "ダイヤ",
  },
  "prep.save.governor": {
    en: "Governor Gear & Charm materials",
    it: "Materiali per Equipaggiamento e Talismani Governatore",
    tr: "Vali Donanımı ve Tılsımı malzemeleri",
    ja: "領主装備＆領主宝石の素材",
  },
  "prep.save.hammers": {
    en: "Forgehammers",
    it: "Martelli da Forgia",
    tr: "Demirci Çekiçleri",
  },
  "prep.save.manuscripts": {
    en: "Master's Manuscripts",
    fr: "Manuscrits d'expert",
    tr: "Uzmanın El Yazmaları",
    ja: "マスターノート",
  },
  "prep.save.pets": {
    en: "Pet upgrade items",
    fr: "Objets d'amélioration d'animal",
    it: "Oggetti potenziamento Animaletti",
  },
  "prep.save.shards": {
    en: "Hero Shards",
    it: "Frammenti di Eroe",
  },
  "prep.save.truegold": {
    en: "Truegold",
    "zh-TW": "純金",
    fr: "Or Véritable",
    it: "Adamantio",
    tr: "Hasaltın",
    ja: "黄金",
  },
  "prep.save.widgets": {
    en: "Widgets",
    fr: "Composants (Équipement Exclusif)",
    it: "Gadget (Equipaggiamento Esclusivo)",
    tr: "Aletler (Özel Donanım)",
    ja: "英雄専用装備対応パーツ",
  },
  "prep.status.afterBattle": {
    en: "The castle battle is over",
    tr: "Şato Savaşı sona erdi",
    ja: "王城決戦は終了しました",
  },
  "prep.status.battle": {
    en: "Castle battle in progress",
    it: "Battaglia del Castello in corso",
    tr: "Şato Savaşı devam ediyor",
    ja: "王城決戦 進行中",
  },
  "prep.status.battleIn": {
    en: "Castle battle starts in",
    it: "La Battaglia del Castello inizia tra",
    tr: "Şato Savaşı'nın başlamasına kalan süre",
    ja: "王城決戦開始まで",
  },
  "prep.theme.1": {
    en: "Construction",
    it: "Costruzione città",
    tr: "Şehir İnşaatı",
    ja: "都市建設",
  },
  "prep.theme.3": {
    en: "Pet Training",
    fr: "Entraînement Animalier",
    it: "Addestramento Animaletti",
    tr: "Pet Eğitimi",
    ja: "ペット訓練",
  },
  "prep.theme.5": {
    en: "Power Boost",
    fr: "Boost de Puissance",
    it: "Aumento potere",
    tr: "Güç Takviyesi",
    ja: "実力向上",
  },
  "prep.themeAlt.2": {
    en: "Basic Skills Up",
    fr: "Amélioration des Compétences Basiques",
    it: "Potenziamento Abilità di Base",
    tr: "Temel Yetenek Geliştirme",
    ja: "基礎能力上昇",
  },
  "prep.themeAlt.4": {
    en: "Hero Development",
    it: "Sviluppo eroe",
    tr: "Kahraman Geliştirme",
    ja: "英雄成長",
  },
  "prep.tip.battleNext": {
    en: "Castle battle next: Saturday {time} 🏰",
    it: "Prossima Battaglia del Castello: sabato {time} 🏰",
    tr: "Sıradaki Şato Savaşı: Cumartesi {time} 🏰",
    ja: "次の王城決戦：土曜日 {time} 🏰",
  },
  "prep.tip.gatherBoost": {
    en: "Activate the 24 h gathering speed boost (600 gems) when you send out your gatherers.",
    ja: "採集部隊を送り出すときに、24時間の採集速度アップ（600ダイヤ）を有効にしよう。",
  },
  "prep.tip.gatherRecallInvasion": {
    en: "Recall your gatherers before the invasion at {invasion} on Saturday: resources count when the march comes home, and nothing scores after it.",
    tr: "Cumartesi günü {invasion} saatindeki istiladan önce toplayıcılarınızı geri çağırın: kaynaklar, sefer eve döndüğünde sayılır ve sonrasında hiçbir puan kazanılmaz.",
    ja: "土曜日の侵攻（{invasion}）の前に採集部隊を帰還させてください。資源は行軍が戻った時点でカウントされ、侵攻後は何も得点になりません。",
    "zh-TW": "週六入侵開始前（{invasion}），請召回你的採集部隊：資源在行軍返回時才會計入，入侵之後就不再計分。",
  },
  "prep.tip.intelOpen": {
    en: "At 00:00 UTC: claim the saved 08:00 intel rewards, then complete every intel mission available: the waiting 16:00 and Master Pan ones, the fresh ones and Master Pan's new set.",
    tr: "00:00 UTC'de: biriktirdiğin 08:00 Bilgi Görevi ödüllerini al, ardından mevcut tüm Bilgi Görevlerini tamamla: bekleyen 16:00 ve Master Pan görevleri, yeni gelenler ve Master Pan'in yeni seti.",
    ja: "00:00 UTCに：取っておいた08:00の情報イベントの報酬を受け取り、その後、利用可能な情報イベントをすべて完了しよう：待機中の16:00分とマスター・パンの任務、新しい任務、そしてマスター・パンの新しいセット。",
  },
  "prep.tip.intelSaturday": {
    en: "Saturday's 00:00 and 08:00 UTC intel batches still count: complete and claim them before the invasion at {invasion}.",
    ja: "土曜日の00:00と08:00 UTCの情報イベントのバッチは引き続き有効です。侵攻({invasion})の前に完了して受け取ってください。",
  },
  "prep.tip.shield": {
    en: "Shield up on Saturday from {from} to {to}. Fighting in the castle battle? Drop it only for the battle and put it back up afterwards.",
    it: "Attiva lo Scudo sabato dalle {from} alle {to}. Partecipi alla Battaglia del Castello? Toglilo solo per la battaglia e riattivalo subito dopo.",
    tr: "Cumartesi günü {from} ile {to} arasında Kalkanını aç. Şato Savaşı'nda mı savaşıyorsun? Kalkanını sadece savaş için kaldır, sonrasında tekrar aç.",
    ja: "土曜日の{from}から{to}までシールドを張ってください。王城決戦に参加する場合は、戦闘中だけシールドを外し、終わったらすぐに張り直してね。",
  },
  "prep.tip.warAcademy": {
    en: "Do both kinds of research today: normal research and War Academy research. Research speedups work for both; War Academy research also needs Truegold Dust.",
    it: "Fai oggi entrambi i tipi di ricerca: la ricerca normale e la ricerca dell'Accademia di Guerra. Gli acceleratori di ricerca valgono per entrambe; la ricerca dell'Accademia di Guerra richiede anche Polvere di Adamantio.",
    fr: "Fais les deux types de recherche aujourd'hui : la recherche normale et la recherche de l'Académie de guerre. Les accélérateurs de recherche fonctionnent pour les deux ; la recherche de l'Académie de guerre nécessite aussi de la Poussière d'Or Véritable.",
    tr: "Bugün her iki araştırma türünü de yap: normal araştırma ve Savaş Akademisi araştırması. Araştırma hızlandırmaları ikisinde de işe yarar; Savaş Akademisi araştırması ayrıca Hasaltın Tozu gerektirir.",
    ja: "今日は通常研究と戦争学院研究の両方を進めよう。研究加速はどちらにも使えるよ。戦争学院研究には黄金微粒子も必要だよ。",
  },
  "retro.error.duplicate": {
    en: "Feedback for this Governor ID has already been recorded. If that wasn't you, tell the council on Discord.",
    "zh-TW": "此領主ID的回饋已經記錄過了。如果不是你提交的，請在 Discord 上告知議會。",
  },
  "retro.governorId.hint": {
    en: "In the game: tap your avatar; the number under your name. One answer per Governor ID.",
    ja: "ゲーム内でアバターをタップし、名前の下にある番号を確認してね。回答は領主IDごとに1回まで。",
  },
  "retro.privacy": {
    en: "Only the site owner can see your Governor ID and name; the council sees your alliance and your answers.",
    ja: "領主IDと名前はサイト管理者のみが閲覧できます。評議会にはあなたの同盟と回答が表示されます。",
  },
  "retro.q.coordination.hint": {
    en: "Rally calls, timing and the coordinators' instructions.",
    "zh-TW": "集結號召、時機與協調員的指示。",
    it: "Chiamate alle adunate, tempistiche e istruzioni dei coordinatori.",
    tr: "Seferberlik çağrıları, zamanlama ve koordinatörlerin talimatları.",
  },
  "retro.you": {
    en: "About you",
    tr: "Senin hakkında",
  },
  "sync.alert.goHint": {
    en: "Start the rally now",
    fr: "Lance le ralliement maintenant",
    it: "Avvia l'adunata ora",
    tr: "Seferberliği şimdi başlat",
  },
  "sync.alert.now": {
    en: "Start your rally in",
    fr: "Lance ton ralliement dans",
    it: "Avvia la tua adunata tra",
    tr: "Seferberliğini başlatmana kalan süre",
  },
  "sync.alert.ready": {
    en: "Get ready: open the rally screen",
    it: "Preparati: apri la schermata dell'adunata",
    tr: "Hazırlan: seferberlik ekranını aç",
  },
  "sync.back": {
    en: "Back to Rally Sync",
    ja: "集結同期に戻る",
    it: "Torna a Sincronizzazione Adunate",
    tr: "Seferberlik Senkronu'na geri dön",
  },
  "sync.backIn": {
    en: "Back in",
    tr: "Tekrar katıl",
    it: "Rientra",
    ja: "復帰",
    "zh-TW": "重新參加",
    fr: "Revenir",
  },
  "sync.card.body": {
    en: "Coordinate rallies and counter-rallies so they all hit the target at the same second. Moderators open the rooms; rally leaders join with a link or with the room ID and password.",
    it: "Coordina le adunate e le contro-adunate in modo che colpiscano tutte il bersaglio nello stesso secondo. I moderatori aprono le stanze; i leader delle adunate entrano con un link oppure con l'ID della stanza e la password.",
    tr: "Seferberlikleri ve karşı seferberlikleri koordine et, böylece hepsi hedefe aynı saniyede vursun. Odaları moderatörler açar; seferberlik liderleri bir bağlantıyla ya da oda ID'si ve şifreyle katılır.",
  },
  "sync.card.open": {
    en: "Open Rally Sync",
    it: "Apri Sincronizzazione Adunate",
    tr: "Seferberlik Senkronu'nu Aç",
  },
  "sync.chat.counterGapTitle": {
    en: "Counter order, start this long after that rally started:",
    fr: "Ordre du contre-ralliement, à lancer ce délai après le début de ce ralliement :",
    it: "Ordine delle contro-adunate, parti a questa distanza dall'inizio di quell'adunata:",
    tr: "Karşı seferberlik sırası, o seferberlik başladıktan bu kadar sonra başlat:",
  },
  "sync.chat.counterTitle": {
    en: "Counter order ({wait} timer), start when that rally shows:",
    fr: "Ordre de contre-ralliement (minuteur {wait}), lance dès que ce ralliement apparaît :",
    it: "Ordine delle contro-adunate (timer {wait}), parti quando appare quell'adunata:",
    tr: "Karşı seferberlik sırası ({wait} sayacı), o seferberlik görününce başlat:",
  },
  "sync.chat.hint": {
    en: "Everyone in the room reads this; the messages go when the room closes. Your browser can translate the page, chat included.",
    tr: "Odadaki herkes bunu okur; oda kapandığında mesajlar silinir. Tarayıcınız sayfayı, sohbet dahil, çevirebilir.",
    it: "Tutti nella stanza leggono questo; i messaggi spariscono quando la stanza si chiude. Il tuo browser può tradurre la pagina, chat compresa.",
    ja: "ルームにいる全員がこれを読みます。メッセージはルームが閉じると消えます。お使いのブラウザでチャットを含むページを翻訳できます。",
    "zh-TW": "房間裡的每個人都會看到這些訊息；房間關閉時，訊息會一併消失。你的瀏覽器可以翻譯整個頁面，包括聊天內容。",
    fr: "Tout le monde dans le salon lit ceci ; les messages disparaissent à la fermeture du salon. Votre navigateur peut traduire la page, chat compris.",
  },
  "sync.chat.start": {
    en: "Start your rally at:",
    it: "Avvia la tua adunata alle:",
    tr: "Seferberliğini şu saatte başlat:",
  },
  "sync.coord.badge": {
    en: "Coordinator",
    "zh-TW": "協調員",
  },
  "sync.coord.bufferHint": {
    en: "How long the leader with the longest march has to get ready before starting (Re-sync: now + rally timer + longest march + buffer). 0–{max} s.",
    fr: "Temps dont dispose le leader avec la marche la plus longue pour se préparer avant de lancer (Re-sync : maintenant + minuteur du ralliement + marche la plus longue + marge). 0–{max} s.",
    it: "Quanto tempo ha il leader con la marcia più lunga per prepararsi prima di partire (Risincronizzazione: ora + timer dell'adunata + marcia più lunga + margine). 0–{max} s.",
    tr: "En uzun yürüyüşe sahip liderin başlamadan önce hazırlanmak için ne kadar süresi olduğu (Yeniden senkronizasyon: şimdi + seferberlik süresi + en uzun yürüyüş + tampon). 0–{max} sn.",
  },
  "sync.coord.counterOrder": {
    en: "The order updates itself when a march time changes (pets). Edit or sit out a leader in the list below, and copy the order for the game chat.",
    fr: "L'ordre se met à jour automatiquement quand un temps de marche change (animaux). Modifie ou retire un leader dans la liste ci-dessous, puis copie l'ordre pour le chat du jeu.",
    it: "L'ordine si aggiorna da solo quando cambia il tempo di una marcia (animaletti). Modifica o escludi un leader nell'elenco qui sotto e copia l'ordine per la chat di gioco.",
  },
  "sync.coord.minuteHint": {
    en: "The slowest leader starts at :00 of the first minute at least the buffer {buffer} away, the others after them by the difference in march, so all land together.",
    ja: "最も遅い集結リーダーが、少なくとも{buffer}先の最初の:00に開始し、他のリーダーは行軍時間の差の分だけ後に開始するので、全員が同時に着弾します。",
  },
  "sync.coord.resyncHint": {
    en: "Sets the earliest hit everyone can make: now + rally timer {wait} + longest march {march} + buffer {buffer} (so the leader with the longest march has the buffer to get ready before starting; everyone else has longer).",
    it: "Imposta il primo impatto possibile per tutti: ora + timer dell'adunata {wait} + marcia più lunga {march} + margine {buffer} (così il leader con la marcia più lunga ha il margine per prepararsi prima di partire; tutti gli altri hanno più tempo).",
    tr: "Herkesin yapabileceği en erken vuruşu belirler: şimdi + seferberlik süresi {wait} + en uzun yürüyüş {march} + tampon {buffer} (böylece en uzun yürüyüşe sahip lider başlamadan önce hazırlanmak için tampon süreye sahip olur; diğer herkesin daha fazla süresi olur).",
  },
  "sync.coord.title": {
    en: "Coordinator",
    "zh-TW": "協調員",
  },
  "sync.coord.wait": {
    en: "Rally timer (m:ss)",
    it: "Timer adunata (m:ss)",
    tr: "Seferberlik sayacı (m:ss)",
  },
  "sync.coord.waitHint": {
    en: "The rally's wait in the game, usually 5:00.",
    it: "Il tempo di attesa dell'adunata nel gioco, di solito 5:00.",
    tr: "Oyundaki seferberlik bekleme süresi, genelde 5:00.",
  },
  "sync.copyMinute": {
    en: "Copy start order (any minute)",
    tr: "Başlangıç sırasını kopyala (herhangi bir dakika)",
    it: "Copia l'ordine di partenza (qualsiasi minuto)",
    fr: "Copier l'ordre de départ (n'importe quelle minute)",
    "zh-TW": "複製出發順序（任何分鐘）",
  },
  "sync.counter.empty": {
    en: "No counter leaders yet. Join with your march time to get your place in the order.",
    fr: "Pas encore de leaders de contre-ralliement. Inscris-toi avec ton temps de marche pour obtenir ta place dans l'ordre.",
    it: "Ancora nessun leader della contro-adunata. Unisciti con il tuo tempo di marcia per ottenere il tuo posto nell'ordine.",
    tr: "Henüz karşı seferberlik lideri yok. Sıradaki yerini almak için yürüyüş sürenle katıl.",
  },
  "sync.counter.firstHint": {
    en: "Everyone else starts off your rally's countdown, so don't wait.",
    it: "Tutti gli altri partono dal countdown della tua adunata, quindi non aspettare.",
    tr: "Diğer herkes kendi zamanlamasını senin seferberliğin geri sayımına göre ayarlıyor, o yüzden bekleme.",
  },
  "sync.counter.hint": {
    en: "Slowest march first, so every counter rally lands in the same second. Watch that leader's rally in the alliance war list and start when it shows your time.",
    it: "Prima la marcia più lenta, così ogni contro-adunata arriva nello stesso secondo. Tieni d'occhio l'adunata di quel leader nella lista guerra dell'alleanza e parti quando mostra il tuo tempo.",
    tr: "Önce en yavaş yürüyüş başlar, böylece her karşı seferberlik aynı saniyede varır. O liderin seferberliğini ittifak savaş listesinden takip et ve senin süreni gösterdiğinde başlat.",
  },
  "sync.counter.orWhen": {
    en: "or when {name}'s shows {time}",
    tr: "veya {name} rallisi {time} gösterdiğinde",
  },
  "sync.counter.title": {
    en: "Counter order · {wait} rally timer",
    fr: "Ordre de contre · {wait} minuteur de ralliement",
    it: "Ordine counter · timer adunata {wait}",
    tr: "Karşı seferberlik sırası · {wait} seferberlik sayacı",
  },
  "sync.counter.when": {
    en: "Start when {name}'s rally shows",
    fr: "Lancer quand le ralliement de {name} apparaît",
    it: "Parti quando appare l'adunata di {name}",
    tr: "{name} adlı oyuncunun seferberliği görününce başlat",
  },
  "sync.device.leaderHint": {
    en: "Leave it empty to use your rally leader name. Change it if you run this entry for someone else.",
    it: "Lascia vuoto per usare il tuo nome da leader dell'adunata. Modificalo se gestisci questa voce per qualcun altro.",
    tr: "Seferberlik lideri adını kullanmak için boş bırak. Bu kaydı başkası adına yönetiyorsan değiştir.",
  },
  "sync.error.invalidSettings": {
    en: "Rally timer 0:10–60:00, buffer 0–600 s, offset 0–10 s.",
    it: "Timer adunata 0:10–60:00, margine 0–600 s, offset 0–10 s.",
    tr: "Seferberlik zamanlayıcısı 0:10–60:00, tampon 0–600 sn, sapma 0–10 sn.",
  },
  "sync.error.launched": {
    en: "That rally has launched: only “Correct landing time” can change it now.",
    fr: "Ce ralliement est déjà lancé : seul « Corriger l’heure d’arrivée » peut encore le modifier.",
    it: "L'adunata è già partita: ora solo “Correggi orario di arrivo” può modificarla.",
    tr: "Bu seferberlik başladı: artık yalnızca “Varış zamanını düzelt” ile değiştirilebilir.",
  },
  "sync.error.running": {
    en: "A rally is running. Change the rally timer after it lands, or clear the hit time first.",
    it: "È in corso un'adunata. Modifica il timer dell'adunata dopo che è arrivata, oppure cancella prima l'orario d'impatto.",
    tr: "Bir seferberlik devam ediyor. Seferberlik vurduktan sonra seferberlik zamanlayıcısını değiştirin veya önce vuruş zamanını temizleyin.",
  },
  "sync.error.unavailable": {
    en: "Rally Sync is not available right now. Try again in a moment.",
    it: "Sincronizzazione Adunate non è disponibile al momento. Riprova tra poco.",
    tr: "Seferberlik Senkronu şu anda kullanılamıyor. Birazdan tekrar dene.",
  },
  "sync.form.marchHint": {
    en: "The march time the game shows for your rally to the target. Minutes and seconds add up (1 min + 12 s = 72 s).",
    fr: "Le temps de marche affiché par le jeu pour ton ralliement jusqu'à la cible. Les minutes et les secondes s'additionnent (1 min + 12 s = 72 s).",
    it: "Il tempo di marcia che il gioco mostra per la tua adunata verso l'obiettivo. Minuti e secondi si sommano (1 min + 12 s = 72 s).",
    tr: "Oyunun, hedefe yaptığın seferberlik için gösterdiği yürüyüş süresi. Dakika ve saniyeler toplanır (1 dk + 12 sn = 72 sn).",
  },
  "sync.gar.cancelRally": {
    en: "Cancel rally",
    it: "Annulla adunata",
    tr: "Seferberliği iptal et",
  },
  "sync.gar.chatHits": {
    en: "Enemy rallies hit our castle ({clock}):",
    tr: "Düşman seferberlikleri şatomuza vuruyor ({clock}):",
    ja: "敵の集結が王城に着弾（{clock}）：",
  },
  "sync.gar.correct": {
    en: "Correct landing time",
    tr: "Varış zamanını düzelt",
    it: "Correggi orario di arrivo",
    ja: "着弾時間を修正",
    "zh-TW": "修正抵達時間",
    fr: "Corriger l'heure d'arrivée",
  },
  "sync.gar.enemiesHint": {
    en: "Untick a leader who doesn't rally this time. March times are to our castle, from earlier hits.",
    fr: "Décoche un leader qui ne lance pas de ralliement cette fois. Les temps de marche indiqués sont vers notre château, d'après les attaques précédentes.",
    it: "Togli la spunta a un leader che stavolta non avvia l'adunata. I tempi di marcia sono verso il nostro Castello, in base agli attacchi precedenti.",
    tr: "Bu sefer seferberlik yapmayan liderin işaretini kaldır. Yürüyüş süreleri, önceki saldırılara göre şatomuza olan sürelerdir.",
  },
  "sync.gar.enemyMarch": {
    en: "March to our castle",
    tr: "Şatomuza sefer süresi",
    ja: "こちらの王城までの行軍",
  },
  "sync.gar.enemyMarchHint": {
    en: "A guess is fine for a new leader: once their rally launches, “Correct landing time” fixes it.",
    tr: "Yeni bir lider için tahmin yeterli: seferberliği başladığında “Varış zamanını düzelt” bunu düzeltir.",
    fr: "Une estimation suffit pour un nouveau leader : une fois son ralliement lancé, « Corriger l'heure d'arrivée » ajuste le tout.",
    it: "Per un nuovo leader dell'adunata va bene anche una stima: appena la sua adunata parte, «Correggi orario di arrivo» la sistema.",
  },
  "sync.gar.landsInHint": {
    en: "Type it, then tap Now when the game shows it. This also saves their real march time (a new leader, or pets) for the next waves.",
    ja: "入力して、ゲームに表示されたら「今」をタップしてね。これで実際の行軍時間（新しいリーダーやペットの影響）も次のウェーブ用に保存されるよ。",
    fr: "Saisis-le, puis appuie sur « Maintenant » quand le jeu l'affiche. Cela enregistre aussi leur vrai temps de marche (nouveau leader ou animaux) pour les prochaines vagues.",
    it: "Scrivilo, poi tocca Ora quando il gioco lo mostra. Così salvi anche il loro tempo di marcia reale (un nuovo leader o gli animaletti) per le prossime ondate.",
  },
  "sync.gar.landsInTime": {
    en: "Lands in {time}",
    ja: "{time}後に到着",
  },
  "sync.gar.march": {
    en: "Your march to the castle",
    tr: "Şatoya yürüyüşün",
    ja: "王城への行軍",
  },
  "sync.gar.marchLaunchedHint": {
    en: "This rally has launched: the new time counts from their next rally. To fix this one, use “Correct landing time”.",
    tr: "Bu seferberlik başladı: yeni süre bir sonraki seferberliğinden itibaren geçerli. Bunu düzeltmek için “Varış zamanını düzelt” seçeneğini kullan.",
    fr: "Ce ralliement est déjà lancé : le nouveau temps compte à partir de son prochain ralliement. Pour corriger celui-ci, utilise « Corriger l'heure d'arrivée ».",
    it: "Questa adunata è già partita: il nuovo orario vale dalla sua prossima adunata. Per correggere questa, usa “Correggi orario d'arrivo”.",
  },
  "sync.gar.marchOf": {
    en: "march {march}",
    ja: "行軍 {march}",
    "zh-TW": "行軍 {march}",
  },
  "sync.gar.needMarch": {
    en: "Enter your march time to the castle to see when to send.",
    tr: "Ne zaman göndereceğini görmek için şatoya yürüyüş süreni gir.",
    ja: "王城までの行軍時間を入力すると、出発タイミングが表示されます。",
  },
  "sync.gar.noEnemies": {
    en: "Add the enemy rally leaders first, with their march time to our castle.",
    fr: "Ajoute d'abord les chefs de ralliement ennemis, avec leur temps de marche jusqu'à notre château.",
    it: "Aggiungi prima i leader delle adunate nemiche, con il loro tempo di marcia fino al nostro Castello.",
    tr: "Önce düşman seferberlik liderlerini, şatomuza yürüyüş süreleriyle birlikte ekle.",
    ja: "まず敵の集結リーダーを、こちらの王城までの行軍時間と一緒に追加してください。",
  },
  "sync.gar.rallyStarted": {
    en: "Rally started",
    fr: "Ralliement lancé",
    it: "Adunata avviata",
    tr: "Seferberlik başlatıldı",
  },
  "sync.gar.tip": {
    en: "Tip: save a garrison formation in the game, so every send is a single tap.",
    it: "Consiglio: salva una formazione da presidio nel gioco, così ogni invio richiede un solo tocco.",
  },
  "sync.gar.waiting": {
    en: "No enemy rallies marked yet. Keep this page open: your send times appear here on their own.",
    it: "Ancora nessuna adunata nemica segnata. Tieni aperta questa pagina: i tuoi orari di invio appariranno qui automaticamente.",
    tr: "Henüz işaretlenmiş düşman seferberliği yok. Bu sayfayı açık tut: gönderme zamanların burada kendiliğinden görünecek.",
  },
  "sync.gar.when": {
    en: "Tap when the game's rally countdown shows",
    fr: "Appuie quand le compte à rebours du ralliement s'affiche dans le jeu",
    it: "Tocca quando appare il conto alla rovescia dell'adunata nel gioco",
    tr: "Oyundaki seferberlik geri sayımı göründüğünde dokun",
  },
  "sync.gar.windowsSoon": {
    en: "Refill windows appear here once two rallies are marked.",
    it: "Le finestre di rinforzo appariranno qui quando avrai segnato due adunate.",
    tr: "İki seferberlik işaretlendiğinde yeniden doldurma aralıkları burada görünür.",
  },
  "sync.hero.nextRally": {
    en: "You're in from the next rally: this one (lands {time}) was already under way. Your start time appears when the coordinator sets the next hit time.",
    "zh-TW": "你將從下一次集結開始加入：這次集結（{time} 抵達）已在進行中。協調員設定下一次攻擊時間後，就會顯示你的出發時間。",
    it: "Parteciperai dalla prossima adunata: questa (arriva alle {time}) era già in corso. Il tuo orario di partenza apparirà quando il coordinatore imposterà l'orario del prossimo colpo.",
    tr: "Bir sonraki seferberlikte yer alıyorsun: bu seferberlik ({time} tarihinde ulaşıyor) zaten başlamıştı. Koordinatör bir sonraki vuruş zamanını belirlediğinde başlangıç zamanın görünecek.",
  },
  "sync.hero.tooLateHint": {
    en: "Your rally can't make this hit time. Ask the coordinator to re-sync.",
    "zh-TW": "你的集結無法趕上這個命中時間。請聯絡協調員重新同步。",
    fr: "Ton ralliement ne peut pas frapper à cette heure. Demande au coordinateur de resynchroniser.",
    it: "La tua adunata non può rispettare questo orario d'impatto. Chiedi al coordinatore di risincronizzare.",
    tr: "Seferberliğin bu vuruş zamanına yetişemiyor. Koordinatörden yeniden senkronize etmesini iste.",
  },
  "sync.history": {
    en: "Previous hit times ({n})",
    it: "Orari d'impatto precedenti ({n})",
    ja: "過去の着弾時刻（{n}）",
  },
  "sync.how.2": {
    en: "Rally leaders enter their in-game name and their march time to the target.",
    fr: "Les chefs de ralliement saisissent leur pseudo en jeu et le temps de marche de leur troupe jusqu'à la cible.",
    it: "I leader delle adunate inseriscono il loro nome in gioco e il tempo di marcia fino al bersaglio.",
    tr: "Seferberlik liderleri oyun içi adlarını ve hedefe olan sefer sürelerini girer.",
  },
  "sync.how.3": {
    en: "The coordinator sets the hit time. Everyone sees their own start time in UTC and starts the rally when the in-game clock shows it.",
    "zh-TW": "協調員設定命中時間。每個人都會看到自己以 UTC 顯示的出發時間，當遊戲內時鐘顯示該時間時就發起集結。",
    fr: "Le coordinateur fixe l'heure d'impact. Chacun voit sa propre heure de départ en UTC et lance le ralliement quand l'horloge du jeu l'affiche.",
    it: "Il coordinatore stabilisce l'orario d'impatto. Ognuno vede il proprio orario di partenza in UTC e avvia l'adunata quando l'orologio di gioco lo mostra.",
    tr: "Koordinatör vuruş zamanını belirler. Herkes kendi başlangıç zamanını UTC olarak görür ve oyun içi saat bu zamanı gösterdiğinde seferberliği başlatır.",
  },
  "sync.invite.coordLink": {
    en: "Coordinator link",
    "zh-TW": "協調員連結",
  },
  "sync.invite.text": {
    en: "Rally Sync room {code}, password {password}: {url}",
    it: "Stanza Sincronizzazione Adunate {code}, password {password}: {url}",
    tr: "Seferberlik Senkronu odası {code}, şifre {password}: {url}",
  },
  "sync.join.body": {
    en: "Your coordinator shares the room ID and password on Discord, or sends an invite link that opens the room directly.",
    "zh-TW": "你的協調員會在 Discord 上分享房間 ID 和密碼，或傳送可直接開啟房間的邀請連結。",
  },
  "sync.join.leader": {
    en: "Are you a rally leader?",
    "zh-TW": "你是集結隊長嗎？",
    it: "Sei un leader dell'adunata?",
    tr: "Seferberlik lideri misin?",
  },
  "sync.join.leaderSubmit": {
    en: "Join as rally leader",
    fr: "Rejoindre en tant que chef de ralliement",
    it: "Unisciti come leader dell'adunata",
    tr: "Seferberlik lideri olarak katıl",
  },
  "sync.join.toggle": {
    en: "I'm a rally leader: add my march time",
    it: "Sono un leader dell'adunata: aggiungi il mio tempo di marcia",
    tr: "Seferberlik lideriyim: yürüyüş süremi ekle",
  },
  "sync.leader.tooLate": {
    en: "Too late for this hit time",
    "zh-TW": "已來不及趕上這次的命中時間",
  },
  "sync.leaders.empty": {
    en: "No rally leaders yet: join with your march time, or ask the coordinator to add you.",
    it: "Ancora nessun leader dell'adunata: unisciti indicando il tempo della tua marcia, o chiedi al coordinatore di aggiungerti.",
    tr: "Henüz seferberlik lideri yok: yürüyüş sürenle katıl veya koordinatörden seni eklemesini iste.",
  },
  "sync.leaders.title": {
    en: "Rally leaders",
    fr: "Chefs de ralliement",
    it: "Leader delle adunate",
    tr: "Seferberlik liderleri",
  },
  "sync.link.live": {
    en: "Live",
    "zh-TW": "已連線",
  },
  "sync.march.next": {
    en: "next rally {time}",
    fr: "prochain ralliement {time}",
    it: "prossima adunata {time}",
    tr: "sonraki seferberlik {time}",
  },
  "sync.me.hint": {
    en: "Changed your march time (pets, new position)? Update it here; your start time moves with it.",
    fr: "Ton temps de marche a changé (animaux, nouvelle position) ? Mets-le à jour ici ; ton heure de départ s'ajustera en conséquence.",
    it: "Il tempo di marcia è cambiato (animaletti, nuova posizione)? Aggiornalo qui; il tuo orario di partenza si adatterà di conseguenza.",
  },
  "sync.me.running": {
    en: "A rally is under way (lands {time}). A new march time is saved for the next rally; this one keeps {march}.",
    fr: "Un ralliement est en cours (arrivée à {time}). Un nouveau temps de marche est enregistré pour le prochain ralliement ; celui-ci garde {march}.",
    it: "È in corso un'adunata (arriva alle {time}). Il nuovo tempo di Marcia verrà usato per la prossima adunata; questa mantiene {march}.",
    tr: "Bir seferberlik devam ediyor (varış {time}). Yeni yürüyüş süresi bir sonraki seferberlik için kaydedildi; bu seferberlik {march} ile devam ediyor.",
  },
  "sync.me.sitOutRunning": {
    en: "Sitting out takes you out of this rally at once; coming back while it runs counts from the next one.",
    it: "Se ti metti in pausa, esci subito da questa adunata; se rientri mentre è in corso, verrai conteggiato dalla prossima.",
    tr: "Ara verirsen bu seferberliğin dışında hemen kalırsın; seferberlik sürerken geri dönersen bir sonrakinden itibaren sayılırsın.",
  },
  "sync.missing": {
    en: "There is no room with this ID. Check it with your coordinator.",
    fr: "Il n'existe aucun salon avec cet ID. Vérifie-le auprès de ton coordinateur.",
    ja: "このIDのルームはありません。コーディネーターに確認してください。",
  },
  "sync.mode.counter": {
    en: "Counter-rally",
    it: "Contro-adunata",
    tr: "Karşı seferberlik",
  },
  "sync.mode.garrison": {
    en: "Garrison refill",
    it: "Ricarica presidio",
  },
  "sync.mode.rally": {
    en: "Rally",
    fr: "Ralliement",
    it: "Adunata",
    tr: "Seferberlik",
  },
  "sync.roomSubtitle": {
    en: "Start your rally when the in-game clock shows your start time.",
    fr: "Lance ton ralliement quand l'horloge du jeu affiche ton heure de départ.",
    it: "Avvia la tua adunata quando l'orologio di gioco segna il tuo orario di partenza.",
  },
  "sync.row.nextRally": {
    en: "Next rally",
    fr: "Prochain ralliement",
    it: "Prossima adunata",
    tr: "Sonraki seferberlik",
  },
  "sync.sound.off": {
    en: "Sound off",
    tr: "Ses kapalı",
    "zh-TW": "音效已關閉",
  },
  "sync.sound.on": {
    en: "Sound on",
    "zh-TW": "音效已開啟",
  },
  "sync.subtitle": {
    en: "Every rally lands at the same second. Each rally leader gets their own UTC start time, worked out from their march time.",
    it: "Ogni adunata arriva nello stesso secondo. Ogni leader dell'adunata riceve il proprio orario di partenza in UTC, calcolato in base al suo tempo di marcia.",
    tr: "Her seferberlik aynı saniyede varır. Her seferberlik lideri, yürüyüş süresine göre hesaplanmış kendi UTC başlangıç saatini alır.",
  },
  "sync.title": {
    en: "Rally Sync",
    it: "Sincronizzazione Adunate",
    tr: "Seferberlik Senkronu",
  },
  "sync.unavailable": {
    en: "Rally Sync is not available right now. Try again in a moment.",
    it: "Sincronizzazione Adunate non è disponibile al momento. Riprova tra poco.",
    tr: "Seferberlik Senkronu şu anda kullanılamıyor. Birazdan tekrar dene.",
  },
  "sync.untitled": {
    en: "Rally room",
    it: "Sala adunate",
    tr: "Seferberlik odası",
  },
  "sync.watching.label": {
    en: "Your name in this room (optional)",
    "zh-TW": "你在此房間的名稱（選填）",
  },
  "sync.yourStart": {
    en: "Your start",
    "zh-TW": "你的出發時間",
  },
  "tools.pack.baselineGems": {
    en: "Gems for the same money",
    ja: "同額で買えるダイヤ",
  },
  "tools.pack.category.gems": {
    en: "Gems & currency",
    ja: "ダイヤ＆通貨",
  },
  "tools.pack.category.governorGear": {
    en: "Governor gear & charms",
    it: "Equipaggiamento e Talismani Governatore",
    tr: "Vali Donanımı ve Tılsımları",
    ja: "領主装備＆領主宝石",
  },
  "tools.pack.category.pets": {
    en: "Pets",
    fr: "Animaux",
    it: "Animaletti",
  },
  "tools.pack.category.speedups": {
    en: "Speedups",
    fr: "Accélérateurs",
  },
  "tools.pack.description": {
    en: "Rebuild a pack from its contents to see how many gems it is worth compared with buying gems directly.",
    ja: "パックの中身を入力して、ダイヤを直接購入した場合と比べて何ダイヤ分の価値があるか確認しよう。",
  },
  "tools.pack.gemValue": {
    en: "Gems each",
    ja: "1個あたりダイヤ",
  },
  "tools.pack.gemsPerUnit": {
    en: "Gems per 1 currency unit",
    ja: "通貨1単位あたりのダイヤ",
  },
  "tools.pack.gemsPerUnitHint": {
    en: "Default 500 gems per 1 USD when buying gems directly. Adjust for your store currency.",
    ja: "ダイヤ直接購入時のデフォルトは1 USDあたり500ダイヤ。ストアの通貨に合わせて調整してね。",
  },
  "tools.pack.totalGems": {
    en: "Gem value of the pack",
    ja: "パックのダイヤ価値",
  },
  "tools.pack.valuesNote": {
    en: "Gem values are community estimates and can be edited per item.",
    ja: "ダイヤの価値はコミュニティによる推定値で、アイテムごとに編集できます。",
  },
  "tools.refill.capacity": {
    en: "Rally capacity",
    it: "Capacità dell'adunata",
    tr: "Seferberlik kapasitesi",
  },
  "tools.refill.current": {
    en: "In rally",
    it: "Nell'adunata",
    tr: "Seferberlikte",
  },
  "tools.refill.description": {
    en: "Work out how many troops of each type still need to be sent to reach the target ratio of a rally.",
    it: "Calcola quante truppe di ogni tipo mancano ancora per raggiungere la proporzione obiettivo di un'adunata.",
    tr: "Seferberliğin hedef oranına ulaşmak için her türden kaç asker daha gönderilmesi gerektiğini hesapla.",
  },
  "tools.refill.fullWarning": {
    en: "The rally is already full.",
    it: "L'adunata è già piena.",
    tr: "Seferberlik zaten dolu.",
  },
  "tools.refill.inRally": {
    en: "Troops already in the rally",
    it: "Truppe già nell'adunata",
    tr: "Seferberlikte zaten olan askerler",
  },
  "tools.refill.preset.bearGen1": {
    en: "Bear Hunt (gen 1)",
    ja: "巨熊狩猟（第1世代）",
  },
  "tools.refill.preset.bearGen4": {
    en: "Bear Hunt (gen 4+)",
    ja: "巨熊狩猟（第4世代以降）",
  },
  "tools.refill.title": {
    en: "Rally troop refill",
    it: "Rifornimento truppe dell'adunata",
    tr: "Seferberlik asker tamamlama",
  },
  "tour.checklist.board.body": {
    en: "Everything to do, by phase. Tick tasks off as you go: ticks stay on this device, so every coordinator keeps their own.",
    ja: "フェーズごとのやることリストです。終わったタスクにチェックを入れてください。チェックはこの端末に保存されるので、コーディネーターごとに個別に管理できます。",
    "zh-TW": "依階段列出所有待辦事項。完成後就打勾：勾選只會保存在這台裝置上，所以每位協調員都有自己的清單。",
  },
  "tour.checklist.guidelines.body": {
    en: "Rules for everyone who coordinates.",
    ja: "コーディネーター全員へのルール。",
    "zh-TW": "給所有協調員的規則。",
  },
  "tour.checklist.orders.body": {
    en: "How the commander runs the battle and directs the rally leaders and joiners.",
    "zh-TW": "指揮官如何主導戰鬥，並指揮集結隊長與參與集結的玩家。",
    it: "Come il comandante gestisce la battaglia e coordina i leader delle adunate e chi si unisce.",
    tr: "Komutanın savaşı nasıl yönettiği ve seferberlik liderlerine ve katılımcılara nasıl yön verdiği.",
  },
  "tour.counter.copy.body": {
    en: "Two versions of the order: the countdown each leader watches, or the seconds to count after the rally before.",
    fr: "Deux versions de l'ordre : le compte à rebours que chaque chef surveille, ou les secondes à compter après le ralliement précédent.",
    it: "Due versioni dell'ordine: il conto alla rovescia che ogni leader osserva, oppure i secondi da contare dopo l'adunata precedente.",
    tr: "Sıralamanın iki versiyonu: her liderin takip ettiği geri sayım ya da bir önceki seferberlikten sonra sayılacak saniyeler.",
  },
  "tour.counter.focus.body": {
    en: "Start your counter rally when the earlier rally named here shows this countdown in the alliance war list. Or count the seconds after it started.",
    fr: "Lance ton contre-ralliement quand le ralliement indiqué ici affiche ce compte à rebours dans la liste de guerre de l'alliance. Ou compte les secondes depuis son lancement.",
    it: "Avvia la tua contro-adunata quando l'adunata precedente indicata qui mostra questo conto alla rovescia nella lista di guerra dell'alleanza. Oppure conta i secondi dal suo avvio.",
    tr: "Burada adı geçen önceki seferberlik, ittifak savaş listesinde bu geri sayımı gösterdiğinde karşı seferberliğini başlat. Ya da o seferberlik başladıktan sonra saniyeleri say.",
  },
  "tour.counter.focus.title": {
    en: "Your cue",
    tr: "Senin işaretin",
  },
  "tour.counter.order.body": {
    en: "Everyone in order, slowest march first, so all counter rallies land in the same second. The first starts when the main alliance says go.",
    fr: "Tout le monde dans l'ordre, la marche la plus lente en premier, pour que tous les contre-ralliements arrivent à la même seconde. Le premier part quand l'alliance principale donne le signal.",
    it: "Tutti in ordine, partendo dalla marcia più lenta, così tutti i contro-rally arrivano nello stesso secondo. Il primo parte quando l'alleanza principale dà il via.",
    tr: "Herkes sırayla, en yavaş sefer önce; böylece tüm karşı ralliler aynı saniyede varır. İlki, ana ittifak başla dediğinde başlar.",
  },
  "tour.feedback.ratings.body": {
    en: "0 to 5 stars per question; the marked ones are required.",
    ja: "各質問に0〜5個の星をつけてください。印のある質問は必須です。",
  },
  "tour.feedback.you.body": {
    en: "Your Governor ID from your in-game profile. The page checks it and usually fills in your name; one answer per ID.",
    tr: "Oyun içi profilindeki Vali ID'n. Sayfa bunu kontrol eder ve genellikle adını otomatik doldurur; her ID için bir yanıt.",
  },
  "tour.gar.edit.body": {
    en: "Add enemy leaders with their march time to our castle, or untick those who aren't fighting today.",
    "zh-TW": "新增敵方集結隊長及他們行軍到我方王城的時間，或取消勾選今天沒有參戰的人。",
    tr: "Düşman liderlerini şatomuza sefer süreleriyle birlikte ekle ya da bugün savaşmayanların işaretini kaldır.",
    ja: "敵のリーダーと、こちらの王城までの行軍時間を追加してください。今日戦わないリーダーはチェックを外してください。",
  },
  "tour.gar.enemies.body": {
    en: "When one of them starts a rally on us, tap {{ui:sync.gar.rallyStarted}} on their card, then the countdown value the moment the game shows it. Once it launches, the card counts down to the hit.",
    fr: "Quand l'un d'eux lance un ralliement contre nous, appuie sur {{ui:sync.gar.rallyStarted}} sur sa carte, puis sur la valeur du compte à rebours dès que le jeu l'affiche. Une fois le ralliement parti, la carte décompte jusqu'à l'impact.",
    it: "Quando uno di loro avvia un'adunata contro di noi, tocca {{ui:sync.gar.rallyStarted}} sulla sua scheda, poi il valore del conto alla rovescia nel momento in cui il gioco lo mostra. Una volta partita, la scheda conta alla rovescia fino all'impatto.",
    tr: "Biri bize seferberlik başlattığında kartındaki {{ui:sync.gar.rallyStarted}} düğmesine dokun, ardından oyun geri sayımı gösterdiği anda o değere dokun. Seferberlik yola çıkınca kart vuruşa kadar geri sayar.",
    ja: "相手の誰かがこちらに集結を始めたら、そのカードの「{{ui:sync.gar.rallyStarted}}」をタップし、ゲームにカウントダウンの値が出た瞬間にその値をタップしてください。集結が出発すると、カードは着弾までカウントダウンします。",
    "zh-TW": "當其中一人對我們發起集結時，點他卡片上的「{{ui:sync.gar.rallyStarted}}」，再在遊戲顯示倒數的那一刻點選該數值。集結出發後，卡片會倒數到命中。",
  },
  "tour.gar.enemies.title": {
    en: "Enemy rally leaders",
    fr: "Chefs de ralliement ennemis",
    it: "Leader delle adunate nemiche",
    tr: "Düşman seferberlik liderleri",
  },
  "tour.gar.march.body": {
    en: "Type your march time to the castle and how many seconds you need between two sends. Both stay on this device.",
    ja: "王城までの行軍時間と、2回の出発の間に必要な秒数を入力してください。どちらもこの端末にのみ保存されます。",
    "zh-TW": "輸入你行軍到王城所需的時間，以及兩次出兵之間需要間隔的秒數。兩項資料都只會保存在此裝置上。",
    tr: "Şatoya olan sefer süreni ve iki gönderim arasında kaç saniyeye ihtiyacın olduğunu yaz. İkisi de bu cihazda kalır.",
  },
  "tour.gar.march.title": {
    en: "Your march",
    ja: "あなたの行軍",
    "zh-TW": "你的行軍",
  },
  "tour.gar.refills.body": {
    en: "Once the enemy's rallies are marked, each refill shows when to send so it lands between two hits. The next ones are big: send when the countdown says {{ui:sync.gar.sendNow}}.",
    fr: "Une fois les ralliements ennemis marqués, chaque recharge indique quand l'envoyer pour qu'elle arrive entre deux impacts. Les prochaines s'affichent en grand : envoie quand le compte à rebours affiche {{ui:sync.gar.sendNow}}.",
    it: "Una volta segnati i rally nemici, ogni ricarica mostra quando inviarla perché arrivi tra due impatti. Le prossime sono mostrate in grande: invia quando il conto alla rovescia indica {{ui:sync.gar.sendNow}}.",
    tr: "Düşman rallileri işaretlendikten sonra her takviye, iki vuruş arasına denk gelmesi için ne zaman gönderileceğini gösterir. Sıradakiler büyük gösterilir: geri sayım {{ui:sync.gar.sendNow}} dediğinde gönder.",
    ja: "敵の集結をマークすると、各補充をいつ送れば2回の着弾の間に届くかが表示されます。次の補充は大きく表示されます。カウントダウンが「{{ui:sync.gar.sendNow}}」になったら送ってください。",
    "zh-TW": "標記敵方集結後，每次補充都會顯示何時出發，讓它在兩次命中之間抵達。接下來的補充會放大顯示：倒數顯示「{{ui:sync.gar.sendNow}}」時就出發。",
  },
  "tour.gar.windows.body": {
    en: "When our refills should land, between the enemy hits. {{ui:sync.copyChat}} sends the hits and landing times to the alliance chat.",
    fr: "Quand nos recharges doivent arriver, entre les impacts ennemis. « {{ui:sync.copyChat}} » copie les impacts et les heures d'arrivée pour le chat d'alliance.",
    it: "Quando devono arrivare le nostre ricariche, tra gli impatti nemici. «{{ui:sync.copyChat}}» copia gli impatti e gli orari di arrivo per la chat dell'alleanza.",
    tr: "Takviyelerimizin düşman vuruşları arasında ne zaman varması gerektiği. “{{ui:sync.copyChat}}” vuruşları ve varış zamanlarını ittifak sohbeti için kopyalar.",
    ja: "敵の着弾の合間に、こちらの補充が届くべき時刻です。「{{ui:sync.copyChat}}」で着弾と到着の時刻を同盟チャット用にコピーできます。",
    "zh-TW": "我方補充應在敵方命中之間抵達的時間。「{{ui:sync.copyChat}}」會複製命中與抵達時間，方便貼到聯盟聊天。",
  },
  "tour.home.alliances.body": {
    en: "The alliances of Kingdom 1241, strongest first. Open one for its own page: what it asks of new members, its languages, its Discord and how it plays the events. Next to the title: whether transfers into 1241 are open.",
    ja: "王国1241の同盟を強い順に掲載しています。各同盟のページでは、新規メンバーへの条件、使用言語、Discord、イベントへの取り組み方をご確認いただけます。タイトルの横には、1241への移民受付中かどうかを表示しています。",
  },
  "tour.home.giftCodes.body": {
    en: "Gift codes that work right now, newest first; new ones appear by themselves within the hour. {{ui:common.copy}} puts a code on your clipboard. Then, in the game, open your profile, Settings and Gift Code, and paste it.",
    it: "Codici regalo validi in questo momento, dal più recente al più vecchio; i nuovi compaiono da soli entro un'ora. {{ui:common.copy}} copia un codice negli appunti. Poi, nel gioco, apri il tuo profilo, Impostazioni e Codice regalo, e incollalo.",
    ja: "現在有効な交換コードを新しい順に表示しています。新しいコードは1時間以内に自動的に追加されます。{{ui:common.copy}}を押すと、コードがクリップボードにコピーされます。その後、ゲーム内でプロフィール、設定、交換コードの順に開き、コードを貼り付けてください。",
  },
  "tour.home.prep.title": {
    en: "KvK prep days",
    ja: "KvK準備日",
  },
  "tour.joiners.troops.body": {
    en: "For infantry, cavalry and archers, pick the tier of your best troops and, apart from it, their Truegold level. The council counts these to decide who joins which rally.",
    fr: "Pour l'infanterie, la cavalerie et les archers, indiquez le palier de vos meilleures troupes et, à part, leur niveau d'Or Véritable. Le conseil s'en sert pour décider qui rejoint quel ralliement.",
    it: "Per fanteria, cavalleria e arcieri, scegli il livello più alto delle tue truppe migliori e, a parte, il loro livello di Adamantio. Il consiglio conta questi dati per decidere chi si unisce a quale adunata.",
    tr: "Piyade, süvari ve okçular için en iyi birliklerinizin kademesini ve bunun yanı sıra Hasaltın seviyelerini seçin. Konsey, hangi seferberliğe kimin katılacağına karar verirken bunları dikkate alır.",
    ja: "歩兵、騎兵、弓兵について、最も強い兵の階級と、それとは別に黄金レベルを選択してください。評議会はこれらをもとに、どの集結に参加するかを決めます。",
  },
  "tour.kvk.feedback.body": {
    en: "After the battle: a few stars and short answers on how it went. It takes a minute.",
    ja: "戦闘後に、星といくつかの短い回答で、どうだったか教えてください。1分で終わります。",
  },
  "tour.kvk.feedback.title": {
    en: "Tell the council",
    fr: "Dis-le au conseil",
    it: "Dillo al consiglio",
  },
  "tour.kvk.formations.body": {
    en: "The troop presets to save in the game before the battle. Tap {{ui:kvk.markNotSaved}} on each one you've saved; your ticks stay on this device.",
    fr: "Les préréglages de troupes à enregistrer dans le jeu avant la bataille. Appuie sur « {{ui:kvk.markNotSaved}} » pour chacun que tu as enregistré ; tes coches restent sur cet appareil.",
    it: "I preset delle truppe da salvare nel gioco prima della battaglia. Tocca «{{ui:kvk.markNotSaved}}» su ognuno che hai salvato; le tue spunte restano su questo dispositivo.",
    tr: "Savaştan önce oyunda kaydetmen gereken birlik ön ayarları. Kaydettiğin her birinde “{{ui:kvk.markNotSaved}}” düğmesine dokun; işaretlerin bu cihazda kalır.",
    ja: "戦闘前にゲーム内で保存しておく部隊プリセットです。保存したものごとに「{{ui:kvk.markNotSaved}}」をタップしてください。チェックはこの端末に保存されます。",
    "zh-TW": "戰鬥前要在遊戲中儲存的部隊預設。每儲存好一個，就點一下「{{ui:kvk.markNotSaved}}」；你的勾選會保留在這台裝置上。",
  },
  "tour.kvk.rules.title": {
    en: "Instructions",
    ja: "指示",
  },
  "tour.kvk.unlock.body": {
    en: "Type the password your alliance leaders shared. This device then stays unlocked for 30 days, or until the council changes the password.",
    ja: "同盟のリーダーから共有されたパスワードを入力してください。この端末は30日間、または評議会がパスワードを変更するまでロック解除されたままになります。",
  },
  "tour.leaders.glance.body": {
    en: "Who leads which rally, by battle team. Tap a row to jump to that rally.",
    fr: "Qui mène quel ralliement, par équipe de combat. Touche une ligne pour aller à ce ralliement.",
    it: "Chi guida quale adunata, per squadra di battaglia. Tocca una riga per passare a quell'adunata.",
    tr: "Savaş ekibine göre hangi seferberliği kimin yönettiği. İlgili seferberliğe gitmek için bir satıra dokun.",
  },
  "tour.leaders.rallies.body": {
    en: "Target, where to stand, when to start (in your time zone), when to use pets, the heroes and the troop ratio.",
    fr: "Cible, où te placer, quand commencer (dans ton fuseau horaire), quand utiliser les animaux, les héros et le taux de troupes.",
    it: "Obiettivo, dove posizionarti, quando iniziare (nel tuo fuso orario), quando usare gli animaletti, gli eroi e il rateo truppe.",
    tr: "Hedef, nerede duracağın, ne zaman başlayacağın (kendi saat diliminde), evcil hayvanları ne zaman kullanacağın, kahramanlar ve birlik oranı.",
    ja: "ターゲット、配置場所、開始時刻（あなたのタイムゾーン）、ペットを使うタイミング、英雄と兵士比率。",
  },
  "tour.leaders.rallies.title": {
    en: "Each rally",
    fr: "Chaque ralliement",
    it: "Ogni adunata",
    tr: "Her seferberlik",
  },
  "tour.leaders.rules.body": {
    en: "What every leader, or only the rally or garrison leads, should do: march times, when to start, pets, where to stand.",
    fr: "Ce que chaque chef, ou seulement les chefs de ralliement ou de garnison, doit faire : temps de marche, moment du lancement, animaux, positionnement.",
    tr: "Her liderin ya da yalnızca seferberlik veya garnizon liderlerinin yapması gerekenler: sefer süreleri, ne zaman başlanacağı, evcil hayvanlar, nerede durulacağı.",
    "zh-TW": "每位隊長，或只有集結隊長或駐防隊長要做的事：行軍時間、何時出發、寵物、站位。",
    it: "Cosa deve fare ogni leader, o solo i leader delle adunate o del presidio: tempi di marcia, quando iniziare, animaletti, dove posizionarsi.",
  },
  "tour.leaders.rules.title": {
    en: "Instructions for leaders",
    ja: "集結リーダー向けの指示",
    "zh-TW": "給集結隊長的說明",
  },
  "tour.leaders.unlock.body": {
    en: "This page is only for rally leaders and has its own password, not the battle plan's. Ask your coordinator for it.",
    fr: "Cette page est réservée aux chefs de ralliement et a son propre mot de passe, différent de celui du plan de bataille. Demande-le à ton coordinateur.",
    it: "Questa pagina è solo per i leader delle adunate e ha una password propria, diversa da quella del piano di battaglia. Chiedila al tuo coordinatore.",
    ja: "このページは集結リーダー専用で、作戦プランとは別の専用パスワードがあります。コーディネーターに聞いてください。",
    "zh-TW": "此頁面僅限集結隊長使用，並有獨立密碼（與作戰計畫的密碼不同）。請向你的協調員索取。",
    tr: "Bu sayfa yalnızca seferberlik liderleri içindir ve savaş planınınkinden farklı, kendine ait bir şifresi vardır. Şifreyi koordinatörüne sor.",
  },
  "tour.leaders.unlock.title": {
    en: "Leaders' password",
    "zh-TW": "集結隊長密碼",
  },
  "tour.ministry.send.body": {
    en: "Saves your sign-up. You can change it on this device until each day's deadline; after that the council assigns the appointments.",
    ja: "登録内容を保存します。各日の締め切りまでは、このデバイスで変更できます。締め切り後は、評議会が任命を割り当てます。",
  },
  "tour.prep.council.body": {
    en: "The council's buff days for this round, and the training day the game fixes. Truegold, Tempered Truegold and construction speedups take their ✅ on the construction day, Truegold Dust and research speedups on the research day; the other two scoring days are 🆗.",
    tr: "Bu turun konseyin güçlendirme günleri ve oyunun belirlediği eğitim günü. Hasaltın, Tavlı Hasaltın ve inşaat hızlandırmaları ✅ işaretini inşaat günü alır, Hasaltın Tozu ve araştırma hızlandırmaları ise araştırma günü alır; diğer iki puanlama günü 🆗 olarak işaretlenir.",
    ja: "今回のラウンドの評議会のバフ日と、ゲームで固定されている訓練日です。黄金、精製黄金、建設加速は建設日に✅、黄金微粒子と研究加速は研究日に✅となります。残りの2つの得点日は🆗です。",
    "zh-TW": "本輪議會的增益日，以及遊戲固定的訓練日。純金、淬鍊純金與建設加速會在建設日標上✅，純金粉塵與研究加速則在研究日標上✅；另外兩個計分日為🆗。",
    fr: "Les jours de bonus du conseil pour ce tour, ainsi que le jour d'entraînement fixé par le jeu. Or Véritable, Or Véritable Trempé et accélérateurs de construction obtiennent leur ✅ le jour de construction, la Poussière d'Or Véritable et les accélérateurs de recherche le jour de recherche ; les deux autres jours de points sont 🆗.",
    it: "I giorni di bonus del consiglio per questo round e il giorno di addestramento fissato dal gioco. Adamantio, Adamantio Temprato e acceleratori di costruzione prendono il loro ✅ nel giorno di costruzione, Polvere di Adamantio e acceleratori di ricerca nel giorno di ricerca; gli altri due giorni di punteggio sono 🆗.",
  },
  "tour.prep.day.body": {
    en: "What to use, what also counts, what to get ready and what to keep, with the points each item scores and the council's tips.",
    fr: "Ce qu'il faut utiliser, ce qui compte aussi, ce qu'il faut préparer et ce qu'il faut garder, avec les points rapportés par chaque objet et les astuces du conseil.",
  },
  "tour.site.nav.body": {
    en: "Events, rules, guides, the KvK pages and tools such as {{ui:kvk.menu.rallySync}}. On a phone this menu sits at the bottom of the screen.",
    fr: "Événements, règles, guides, les pages KvK et des outils comme {{ui:kvk.menu.rallySync}}. Sur téléphone, ce menu se trouve en bas de l'écran.",
    it: "Eventi, regole, guide, le pagine KvK e strumenti come {{ui:kvk.menu.rallySync}}. Sul telefono questo menu si trova in fondo allo schermo.",
    tr: "Etkinlikler, kurallar, rehberler, KvK sayfaları ve {{ui:kvk.menu.rallySync}} gibi araçlar. Telefonda bu menü ekranın altındadır.",
    ja: "イベント、ルール、ガイド、KvKページ、{{ui:kvk.menu.rallySync}}などのツールはこちらです。スマホでは、このメニューは画面の下にあります。",
    "zh-TW": "活動、規則、攻略、KvK 頁面，以及{{ui:kvk.menu.rallySync}}等工具。在手機上，這個選單位於畫面底部。",
  },
  "tour.sync.clock.body": {
    en: "Every time here is a game time (UTC). If the game's clock is a second off, tap the clock and nudge it until both tick together.",
    ja: "ここに表示される時刻はすべてゲーム内時刻（UTC）です。ゲームの時計と1秒ずれている場合は、時計をタップして、両方が同時に進むまで調整してください。",
  },
  "tour.sync.coordinator.body": {
    en: "Only you see this panel: from here you run the room for everyone in it.",
    fr: "Toi seul vois ce panneau : d'ici, tu gères le salon pour tous ceux qui s'y trouvent.",
  },
  "tour.sync.coordinator.title": {
    en: "Coordinator panel",
    "zh-TW": "協調員面板",
  },
  "tour.sync.copy.body": {
    en: "Copies the hit time and every leader's start time, ready to paste into the alliance chat.",
    fr: "Copie l'heure d'impact et l'heure de lancement de chaque chef de ralliement, prêtes à coller dans le chat d'alliance.",
  },
  "tour.sync.focus.body": {
    en: "When all rallies land and, once you've joined, your own start time. Start your rally when the game clock shows it; the countdown turns amber in the last minute, red in the last 15 seconds and green at GO.",
    it: "Quando arrivano tutte le adunate e, una volta che ti sei unito, il tuo orario di partenza. Avvia la tua adunata quando l'orologio di gioco lo indica; il conto alla rovescia diventa ambra nell'ultimo minuto, rosso negli ultimi 15 secondi e verde al VIA.",
    tr: "Tüm seferberliklerin ne zaman ineceği ve katıldıktan sonra senin kendi başlama zamanın. Oyun saati bu zamanı gösterdiğinde seferberliğini başlat; geri sayım son dakikada turuncuya, son 15 saniyede kırmızıya ve GO anında yeşile döner.",
  },
  "tour.sync.focus.title": {
    en: "Hit and start time",
    ja: "着弾と開始時刻",
  },
  "tour.sync.hit.body": {
    en: "Or type the hit time yourself, as the game clock shows it. Every leader's start time follows at once.",
    ja: "または、ゲーム内の時計に表示されている着弾時刻を自分で入力してください。各リーダーの開始時刻がすぐに表示されます。",
    "zh-TW": "或依遊戲時鐘顯示的時間，自行輸入命中時間。每位集結隊長的開始時間會立即算出。",
  },
  "tour.sync.leaders.body": {
    en: "Everyone else in the room, with their march time and start time.",
    tr: "Odadaki diğer herkes, sefer süreleri ve başlangıç zamanlarıyla birlikte.",
  },
  "tour.sync.leaders.title": {
    en: "The other leaders",
    fr: "Les autres chefs",
    "zh-TW": "其他隊長",
  },
  "tour.sync.me.body": {
    en: "Join as a rally leader with your name and your march time to the castle. Your entry then shows here: tap {{ui:sync.edit}} to change your march time or to sit a rally out.",
    fr: "Inscris-toi comme chef de ralliement avec ton nom et ton temps de marche jusqu'au château. Ta participation s'affiche ensuite ici : appuie sur {{ui:sync.edit}} pour changer ton temps de marche ou pour passer un ralliement.",
    it: "Unisciti come leader dell'adunata con il tuo nome e il tuo tempo di marcia fino al castello. La tua iscrizione compare poi qui: tocca {{ui:sync.edit}} per cambiare il tempo di marcia o per saltare un'adunata.",
    tr: "Adın ve şatoya sefer sürenle seferberlik lideri olarak katıl. Kaydın sonra burada görünür: sefer süreni değiştirmek ya da bir seferberliği pas geçmek için {{ui:sync.edit}} düğmesine dokun.",
    ja: "名前と王城までの行軍時間を入力して、集結リーダーとして参加してください。参加するとここに表示されます。行軍時間を変えるときや集結を休むときは「{{ui:sync.edit}}」をタップしてください。",
    "zh-TW": "以集結隊長身分加入，填寫你的名字和到王城的行軍時間。之後你的登錄資料會顯示在這裡：點「{{ui:sync.edit}}」即可修改行軍時間，或選擇不參加某次集結。",
  },
  "tour.sync.resync.body": {
    en: "Sets the earliest hit time every leader can still make. While a rally runs it asks for a second tap, so a stray tap can't change it.",
    fr: "Définit l'heure d'impact la plus tôt que chaque chef de ralliement peut encore tenir. Pendant un ralliement en cours, un second appui est demandé, pour qu'un appui accidentel ne puisse pas la changer.",
    tr: "Her liderin hâlâ yetişebileceği en erken vuruş zamanını ayarlar. Bir seferberlik sürerken ikinci bir dokunuş ister; böylece yanlışlıkla yapılan bir dokunuş onu değiştiremez.",
    "zh-TW": "設定所有集結隊長都還能趕上的最早命中時間。集結進行中時需要再點一次確認，避免誤觸更改。",
    it: "Imposta l'orario d'impatto più vicino che ogni leader può ancora rispettare. Mentre un'adunata è in corso, chiede un secondo tocco, così un tocco accidentale non può modificarlo.",
  },
  "tour.sync.wake.body": {
    en: "Keeps your screen from going dark while the room is open. Tap it to switch this off.",
    fr: "Empêche ton écran de s'éteindre tant que le salon est ouvert. Appuie dessus pour désactiver cette option.",
  },
  "transfers.closed": {
    en: "Closed",
    it: "Chiusi",
    fr: "Fermés",
    ja: "受付終了",
  },
  "transfers.contactTitle": {
    en: "Ask about a transfer",
    ja: "移民について質問する",
    "zh-TW": "詢問轉移事宜",
  },
  "transfers.joinDiscord": {
    en: "Join the transfer Discord",
    ja: "移民用Discordに参加する",
    "zh-TW": "加入轉移 Discord",
  },
  "transfers.kingdoms": {
    en: "Transfer group",
    ja: "移民グループ",
    "zh-TW": "轉移分組",
  },
  "transfers.open": {
    en: "Open",
    tr: "Açık",
    it: "Aperti",
    fr: "Ouverts",
    ja: "受付中",
    "zh-TW": "開放中",
  },
  "transfers.powerCap": {
    en: "Max. Transfer Power",
    ja: "移民戦力の上限",
  },
  "transfers.statusClosed": {
    en: "Transfers into 1241 are closed right now.",
    ja: "現在、1241王国への移民は受け付けておりません。",
  },
  "transfers.statusOpen": {
    en: "Transfers into 1241 are open.",
    ja: "1241王国への移民を受け付けています。",
  },
  "transfers.title": {
    en: "Transfers",
    ja: "王国移民",
  },
  "transfers.window": {
    en: "Transfer window",
    ja: "移民期間",
  },
};

/** The text of a key with its reviewed languages laid over it, while they were reviewed against this English. */
export function withReviewed(key: string, text: Localized): Localized {
  const reviewed = (REVIEWED_UI as Record<string, ReviewedText | undefined>)[key];
  if (!reviewed || reviewed.en !== text.en) return text;
  return { ...text, ...reviewed, en: text.en };
}
