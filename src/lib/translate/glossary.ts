// Copyright (c) 2026 Rajdeep Biswas. All rights reserved. Not open source: no copying, reuse or AI re-creation; see LICENSE.
/**
 * Game-term glossary for the translation pipeline.
 *
 * Every entry tells the model how to render a Kingshot term in each target
 * language so that "Bear Hunt" is always the same words on every page. A
 * missing language means "use the official in-game term for that language,
 * or keep the English if unsure". `keep: true` means never translate.
 *
 * Add terms here as the kingdom's vocabulary grows; the pipeline sends the
 * relevant subset with every request.
 */
export interface GlossaryEntry {
  term: string;
  /** Keep exactly as written in every language (names, codes, abbreviations). */
  keep?: boolean;
  /** Preferred translation per language code. */
  translations?: Record<string, string>;
  /** Short note for the model about the term. */
  note?: string;
}

export const GLOSSARY: GlossaryEntry[] = [
  { term: "Kingshot", keep: true, note: "The name of the game." },
  { term: "Kingdom 1241", keep: true, note: "Our kingdom. Keep the number." },
  { term: "KvK", keep: true, note: "Kingdom vs Kingdom; also the tag of the kingdom's castle-rally alliance [KvK]. Keep the abbreviation." },
  { term: "R4", keep: true, note: "Alliance rank 4 (officer)." },
  { term: "R5", keep: true, note: "Alliance rank 5 (leader)." },
  { term: "UTC", keep: true },
  { term: "Discord", keep: true },
  { term: "MightPulse", keep: true },
  {
    term: "Kingdom",
    translations: { de: "Königreich", pl: "Królestwo", ko: "왕국", ar: "المملكة", fr: "Royaume", it: "Regno", tr: "Krallık", ja: "王国", "zh-TW": "王國" },
    note: "A game server.",
  },
  {
    term: "Alliance",
    translations: { de: "Allianz", pl: "Sojusz", ko: "연맹", ar: "التحالف", fr: "Alliance", it: "Alleanza", tr: "İttifak", ja: "同盟", "zh-TW": "聯盟" },
  },
  {
    term: "Governor",
    translations: { de: "Gouverneur", pl: "Gubernator", ko: "영주", ar: "الحاكم", fr: "Gouverneur", it: "Governatore", tr: "Vali", ja: "領主", "zh-TW": "領主" },
    note: "A player.",
  },
  {
    term: "Governor ID",
    translations: { de: "Gouverneur-ID", pl: "ID gubernatora", ko: "영주 ID", ar: "معرّف الحاكم", fr: "ID de Gouverneur", it: "ID Governatore", tr: "Vali ID", ja: "領主ID", "zh-TW": "領主ID" },
  },
  {
    term: "Town Center",
    translations: { de: "Stadtzentrum", pl: "Centrum miasta", ko: "도시 센터", ar: "مركز البلدة", fr: "Centre", it: "Centro città", tr: "Şehir Merkezi", ja: "役場", "zh-TW": "城鎮中心" },
    note: "The main building; its level is the player's level (TC 25 etc.).",
  },
  {
    term: "Bear Hunt",
    translations: { de: "Bärenjagd", pl: "Polowanie na niedźwiedzie", ko: "자이언트 베어 사냥", ar: "صيد الدببة", fr: "Chasse à l'ours", it: "Caccia all'Orso", tr: "Ayı Avı", ja: "巨熊狩猟", "zh-TW": "狩獵巨熊" },
    note: "Alliance rally event against a bear.",
  },
  {
    term: "Viking Vengeance",
    translations: { de: "Wikinger-Rache", pl: "Zemsta Wikingów", ko: "바이킹의 약탈", ar: "انتقام الفايكنغ", fr: "Vengeance Viking", it: "Vendetta vichinga", tr: "Viking İntikamı", ja: "バイキングの略奪", "zh-TW": "維京人的掠奪" },
    note: "Alliance defence event with waves of Vikings.",
  },
  {
    term: "Swordland Showdown",
    translations: { de: "Schwertland-Showdown", pl: "Rozgrywka w Krainie Mieczy", ko: "성검 쟁탈", ar: "مواجهة أرض السيوف", fr: "Choc du Glaive", it: "Resa dei conti di Spadalandia", tr: "Kılıçdiyarı Hesaplaşması", ja: "聖剣争奪", "zh-TW": "聖劍爭奪" },
    note: "Cross-kingdom alliance battle.",
  },
  {
    term: "Alliance Championship",
    translations: { de: "Allianzmeisterschaft", pl: "Mistrzostwa Sojuszu", ko: "연맹 챔피언십", ar: "بطولة التحالف", fr: "Championnat de l'Alliance", it: "Campionato dell'Alleanza", tr: "İttifak Şampiyonası", ja: "同盟争覇戦", "zh-TW": "聯盟爭霸賽" },
  },
  {
    term: "Kingdom of Power",
    translations: { de: "Königreich der Macht", pl: "Królestwo Siły", ko: "최강 왕국", ar: "مملكة القوة", fr: "Royaume au Pouvoir", it: "Regno del Potere", tr: "En Güçlü Krallık", ja: "最強王国", "zh-TW": "最強王國" },
    note: "The official name of the KvK event.",
  },
  {
    term: "Strongest Governor",
    translations: { de: "Stärkster Gouverneur", pl: "Najsilniejszy Gubernator", ko: "최강 영주", ar: "أقوى حاكم", fr: "Gouverneur le plus fort", it: "Governatore più forte", tr: "En Güçlü Vali", ja: "最強領主", "zh-TW": "最強領主" },
  },
  {
    term: "Castle",
    translations: { de: "Schloss", pl: "Zamek", ko: "캐슬", ar: "القلعة", fr: "château", it: "castello", tr: "şato", ja: "王城", "zh-TW": "王城" },
    note: "The central castle fought over in KvK.",
  },
  {
    term: "Rally",
    translations: { de: "Rally", pl: "Rajd", ko: "집결", ar: "الحشد", fr: "ralliement", it: "adunata", tr: "seferberlik", ja: "集結", "zh-TW": "集結" },
    note: "A group attack started by one player that others join.",
  },
  {
    term: "March",
    translations: { de: "Marsch", pl: "Marsz", ko: "행군", ar: "المسيرة", fr: "marche", it: "marcia", tr: "sefer", ja: "行軍", "zh-TW": "行軍" },
    note: "A group of troops sent out.",
  },
  {
    term: "Garrison",
    translations: { de: "Garnison", pl: "Garnizon", ko: "수비", ar: "الحامية", fr: "garnison", it: "presidio", tr: "garnizon", ja: "駐屯", "zh-TW": "駐防" },
  },
  {
    term: "Reinforce",
    translations: { de: "Verstärken", pl: "Wzmocnić", ko: "부대 지원", ar: "تعزيز", fr: "Renforcer", it: "Rinforzare", tr: "Güçlendirmek", ja: "部隊援助", "zh-TW": "部隊援助" },
  },
  {
    term: "Rally leader",
    translations: { de: "Rally-Leiter", pl: "lider rajdu", ko: "집결 대장", ar: "قائد الحشد", fr: "chef de ralliement", it: "leader dell'adunata", tr: "seferberlik lideri", ja: "集結リーダー", "zh-TW": "集結隊長" },
    note: "The player who starts a rally; not an alliance leader.",
  },
  {
    term: "Coordinator",
    translations: { de: "Koordinator", pl: "koordynator", ko: "코디네이터", ar: "المنسق", fr: "coordinateur", it: "coordinatore", tr: "koordinatör", ja: "コーディネーター", "zh-TW": "協調員" },
    note: "Runs a team or a Rally Sync room on battle day; not the commander.",
  },
  {
    term: "Commander",
    translations: { de: "Kommandant", pl: "dowódca", ko: "지휘관", ar: "القائد", fr: "commandant", it: "comandante", tr: "komutan", ja: "指揮官", "zh-TW": "指揮官" },
    note: "The one battle commander, above the coordinators.",
  },
  {
    term: "Council",
    translations: { de: "Rat", pl: "rada", ko: "운영진", ar: "المجلس", fr: "conseil", it: "consiglio", tr: "konsey", ja: "評議会", "zh-TW": "議會" },
    note: "The kingdom's leadership that runs this site.",
  },
  {
    term: "Pets",
    translations: { de: "Begleittiere", pl: "zwierzaki", ko: "펫", ar: "الحيوانات الأليفة", fr: "animaux", it: "animaletti", tr: "evcil hayvanlar", ja: "ペット", "zh-TW": "寵物" },
    note: "In-game pets whose skills boost a march for two hours.",
  },
  {
    term: "Hit time",
    translations: { de: "Einschlagzeit", pl: "czas uderzenia", ko: "도착 시간", ar: "وقت الإصابة", fr: "heure d'impact", it: "orario d'impatto", tr: "vuruş zamanı", ja: "着弾時刻", "zh-TW": "命中時間" },
    note: "When the rallies land on the target.",
  },
  {
    term: "Room",
    translations: { de: "Raum", pl: "pokój", ko: "방", ar: "غرفة", fr: "salon", it: "stanza", tr: "oda", ja: "ルーム", "zh-TW": "房間" },
    note: "A Rally Sync room.",
  },
  {
    term: "Rally Sync",
    translations: { de: "Rally-Sync", pl: "Rally Sync", ko: "집결 동기화", ar: "مزامنة الحشود", fr: "Synchro des ralliements", it: "Sincronizzazione Adunate", tr: "Seferberlik Senkronu", ja: "集結同期", "zh-TW": "集結同步" },
    note: "The site's rally timing tool.",
  },
  {
    term: "Infantry",
    translations: { de: "Infanterie", pl: "Piechota", ko: "보병", ar: "المشاة", fr: "Infanterie", it: "Fanteria", tr: "Piyade", ja: "歩兵", "zh-TW": "步兵" },
  },
  {
    term: "Cavalry",
    translations: { de: "Kavallerie", pl: "Kawaleria", ko: "기병", ar: "الفرسان", fr: "Cavalerie", it: "Cavalleria", tr: "Süvari", ja: "騎兵", "zh-TW": "騎兵" },
  },
  {
    term: "Archers",
    translations: { de: "Bogenschützen", pl: "Łucznicy", ko: "궁병", ar: "الرماة", fr: "Archers", it: "Arcieri", tr: "Okçular", ja: "弓兵", "zh-TW": "弓兵" },
  },
  {
    term: "Hero",
    translations: { de: "Held", pl: "Bohater", ko: "영웅", ar: "البطل", fr: "héros", it: "eroe", tr: "kahraman", ja: "英雄", "zh-TW": "英雄" },
  },
  {
    term: "Expedition skill",
    translations: { de: "Expeditionsfähigkeit", pl: "Umiejętność ekspedycyjna", ko: "원정 스킬", ar: "مهارة الحملة", fr: "Compétence d'expédition", it: "Abilità di spedizione", tr: "Sefer Yeteneği", ja: "遠征スキル", "zh-TW": "遠征技能" },
  },
  {
    term: "Top Expedition Skill",
    translations: { de: "Oberste Expeditionsfähigkeit", pl: "Główna umiejętność ekspedycyjna", ko: "최상위 원정 스킬", ar: "مهارة الحملة العليا", fr: "Compétence d'expédition principale", it: "Abilità di spedizione principale", tr: "Ana Sefer Yeteneği", ja: "最上位遠征スキル", "zh-TW": "首要遠征技能" },
    note: "The hero's top-right skill, marked with a flag icon in the game.",
  },
  {
    term: "Lethality",
    translations: { de: "Tödlichkeit", pl: "Śmiercionośność", ko: "치명", ar: "الفتك", fr: "Létalité", it: "Letalità", tr: "Öldürücülük", ja: "致死率", "zh-TW": "致命" },
  },
  {
    term: "Gems",
    translations: { de: "Edelsteine", pl: "Kryształy", ko: "다이아", ar: "الجواهر", fr: "Gemmes", it: "Gemme", tr: "Elmas", ja: "ダイヤ", "zh-TW": "鑽石" },
    note: "Premium currency.",
  },
  {
    term: "Speedup",
    translations: { de: "Beschleunigung", pl: "Przyspieszenie", ko: "가속", ar: "التسريع", fr: "accélérateur", it: "acceleratore", tr: "hızlandırma", ja: "加速", "zh-TW": "加速" },
  },
  {
    term: "Gift code",
    translations: { de: "Geschenkcode", pl: "Kod podarunkowy", ko: "교환 코드", ar: "رمز الهدية", fr: "Code cadeau", it: "Codice regalo", tr: "Hediye Kodu", ja: "交換コード", "zh-TW": "兌換碼" },
  },
  {
    term: "Forgehammer",
    translations: { de: "Schmiedehammer", pl: "Młot Kuźniczy", ko: "제작 망치", ar: "مطرقة الحدادة", fr: "Marteau de forge", it: "Martello da Forgia", tr: "Demirci Çekici", ja: "鍛造ハンマー", "zh-TW": "鍛造錘" },
  },
  {
    term: "Mithril",
    translations: { de: "Mithril", pl: "Mitryl", ko: "미스릴", ar: "الميثريل", fr: "Mithril", it: "Mithril", tr: "Mithril", ja: "ミスリル", "zh-TW": "秘銀" },
  },
  {
    term: "Truegold",
    translations: { de: "Echtgold", pl: "Adamantyt", ko: "순금", ar: "الذهب الخالص", fr: "Or Véritable", it: "Adamantio", tr: "Hasaltın", ja: "黄金", "zh-TW": "黃金" },
  },
  {
    term: "Tempered Truegold",
    translations: { de: "Gehärtetes Echtgold", pl: "Oczyszczony Adamantyt", ko: "정제 순금", ar: "الذهب الخالص المعدل", fr: "Or Véritable Trempé", it: "Adamantio Temprato", tr: "Tavlı Hasaltın", ja: "精製黄金", "zh-TW": "精煉黃金" },
  },
  {
    term: "Truegold Dust",
    translations: { de: "Echtgold-Staub", pl: "Odłamki Adamantytu", ko: "순금 조각", ar: "غبار الذهب الخالص", fr: "Poussière d'Or Véritable", it: "Polvere di Adamantio", tr: "Hasaltın Tozu", ja: "黄金微粒子", "zh-TW": "黃金微粒" },
  },
  {
    term: "Alliance Auto-Help",
    translations: { de: "Allianz-Auto-Hilfe", pl: "auto-pomoc Sojuszu", ko: "연맹 자동 도움", ar: "المساعدة التلقائية للتحالف", fr: "Aide Auto de l'Alliance", it: "auto-aiuto alleanza", tr: "İttifak Oto-Yardımı", ja: "同盟の自動支援", "zh-TW": "聯盟自動幫助" },
    note: "Feature of the Ultra Value Monthly Card: helps allies by itself while the player is online. The game's own wording (its Help screen, Dec 2026).",
  },
  {
    term: "Ultra Value Monthly Card",
    translations: { de: "Ultra-Wert-Monatskarte", pl: "Miesięczna karta o ultra wartości", ko: "특가 월간 카드", ar: "بطاقة القيمة الفائقة الشهرية", fr: "Carte Mensuelle de Valeur Ultra", it: "carta mensile super convenienza", tr: "Ultra Kazanç Aylık Kartı", ja: "超得マンスリーカード", "zh-TW": "超值月卡" },
    note: "A monthly pack in the game's shop. The game's own wording (its Help screen, Dec 2026).",
  },
  {
    term: "Watchtower",
    translations: { de: "Wachturm", pl: "Strażnica", ko: "전망대", ar: "برج المراقبة", fr: "Observatoire", it: "Torre di Guardia", tr: "Bekçi Kulesi", ja: "ハヤブサの塔", "zh-TW": "瞭望塔" },
    note: "Building that gives the daily intel missions.",
  },
  {
    term: "Intel mission",
    translations: { de: "Geheimdienst-Mission", pl: "Misja wywiadowcza", ko: "정보 이벤트", ar: "مهمة المعلومات", fr: "Mission de Renseignements", it: "Missione Intel", tr: "Bilgi Görevi", ja: "情報イベント", "zh-TW": "情報事件" },
  },
  {
    term: "Governor Charm",
    translations: { de: "Gouverneur Talisman", pl: "Talizman Gubernatora", ko: "영주 보석", ar: "تميمة الحاكم", fr: "Talisman du Gouverneur", it: "Talismano Governatore", tr: "Vali Tılsımı", ja: "領主宝石", "zh-TW": "領主寶石" },
  },
  {
    term: "Governor Gear",
    translations: { de: "Gouverneur-Ausrüstung", pl: "Ekwipunek Gubernatora", ko: "영주 장비", ar: "عتاد الحاكم", fr: "Équipement du Gouverneur", it: "Equipaggiamento Governatore", tr: "Vali Donanımı", ja: "領主装備", "zh-TW": "領主裝備" },
  },
  {
    term: "Hero Roulette",
    translations: { de: "Helden Roulette", pl: "Ruletka Bohaterów", ko: "영웅 룰렛", ar: "روليت البطل", fr: "Roulette des héros", it: "Roulette degli Eroi", tr: "Kahraman Ruleti", ja: "英雄ルーレット", "zh-TW": "英雄轉盤" },
  },
  {
    term: "Hero Shard",
    translations: { de: "Helden Fragmente", pl: "Fragment Bohatera", ko: "영웅 파편", ar: "شظية البطل", fr: "Fragment de héros", it: "Frammento di Eroe", tr: "Kahraman Parçası", ja: "英雄の欠片", "zh-TW": "英雄碎片" },
  },
  {
    term: "Widget",
    translations: { de: "Element (Exklusive Ausrüstung)", pl: "Część (Ekskluzywny Ekwipunek)", ko: "부속품", ar: "قطعة فولاذ العتاد الحصري", fr: "Composant (Équipement Exclusif)", it: "Gadget (Equipaggiamento Esclusivo)", tr: "Alet (Özel Donanım)", ja: "英雄専用装備対応パーツ", "zh-TW": "英雄專屬裝備零件" },
  },
  {
    term: "Master Emblem",
    translations: { de: "Meister-Emblem", pl: "Emblemat Mistrza", ko: "거장 배지", ar: "شعار المتخصص", fr: "Emblème d'expert", it: "Emblema Maestro", tr: "Usta Amblemi", ja: "マスターバッジ", "zh-TW": "大師徽記" },
  },
  {
    term: "Master's Manuscript",
    translations: { de: "Meister-Manuskript", pl: "Manuskrypt Mistrza", ko: "거장의 원고", ar: "مخطوطة المتخصص", fr: "Manuscrit d'expert", it: "Manoscritto del Maestro", tr: "Uzmanın El Yazması", ja: "マスターノート", "zh-TW": "大師手稿" },
  },
  {
    term: "Taming Mark",
    translations: { de: "Zähmungszeichen", pl: "Znak oswajania", ko: "훈련 기록", ar: "علامة الترويض", fr: "Marque de Dressage", it: "Marchio del Domatore", tr: "Evcilleştirme İşareti", ja: "調教印", "zh-TW": "馴化印記" },
    note: "Pet upgrade item.",
  },
  {
    term: "War Academy",
    translations: { de: "Kriegsakademie", pl: "Akademia Wojenna", ko: "전쟁 아카데미", ar: "أكاديمية الحرب", fr: "Académie de guerre", it: "Accademia di Guerra", tr: "Savaş Akademisi", ja: "戦争学院", "zh-TW": "戰爭學院" },
  },
  { term: "Master Pan", keep: true, note: "A name in the game; keep it." },
  {
    term: "Bison",
    translations: { de: "Bison", pl: "Bizon", ko: "들소", ar: "البيسون", fr: "Bison", it: "Bisonte", tr: "Bizon", ja: "バイソン", "zh-TW": "野牛" },
    note: "A pet whose skill speeds up gathering.",
  },
  {
    term: "Alliance RSS node",
    translations: { de: "Allianz-Ressourcenfeld", pl: "Węzeł surowców sojuszu", ko: "연맹 자원지", ar: "عقدة موارد التحالف", fr: "Nœud de ressources d'alliance", it: "Nodo risorse dell'alleanza", tr: "İttifak kaynak noktası", ja: "同盟資源地", "zh-TW": "聯盟資源點" },
    note: "A protected resource tile the alliance places (one resource type per day): nobody can attack marches gathering there, they gather up to full capacity, and players recall them before the 00:00 UTC reset to get the rewards.",
  },
  {
    term: "Invasion",
    translations: { de: "Invasion", pl: "Inwazja", ko: "침공", ar: "الغزو", fr: "Invasion", it: "Invasione", tr: "İstila", ja: "侵攻", "zh-TW": "入侵" },
    note: "The KvK phase on Saturday when kingdoms can attack each other.",
  },
  {
    term: "State Medal",
    translations: { de: "Medaille", pl: "Medal", ko: "훈장", ar: "ميدالية", fr: "Médaille", it: "Medaglia", tr: "Madalya", ja: "メダル", "zh-TW": "勳章" },
  },
  {
    term: "Shield",
    translations: { de: "Schild", pl: "Tarcza", ko: "보호막", ar: "الدرع", fr: "Bouclier", it: "Scudo", tr: "Kalkan", ja: "シールド", "zh-TW": "防護罩" },
    note: "Protection that prevents attacks on a town (\"shield up\").",
  },
  {
    term: "Minister",
    translations: { de: "Minister", pl: "Minister", ko: "관료", ar: "الوزير", fr: "Ministre", it: "Ministro", tr: "Bakan", ja: "官員", "zh-TW": "官員" },
    note: "Appointed kingdom position with buffs during KvK.",
  },
  {
    term: "Transfer",
    translations: { de: "Transfer", pl: "Transfer", ko: "이민", ar: "الانتقال", fr: "Transfert", it: "Trasferimento", tr: "Transfer", ja: "移民", "zh-TW": "移民" },
    note: "Moving a player to another kingdom.",
  },
  {
    term: "Daily reset",
    translations: { de: "Täglicher Reset", pl: "Dzienny reset", ko: "일일 초기화", ar: "إعادة التعيين اليومية", fr: "Réinitialisation quotidienne", it: "Reset giornaliero", tr: "Günlük sıfırlama", ja: "日次リセット", "zh-TW": "每日重置" },
  },
  { term: "TMP", keep: true, note: "Tag of one of Kingdom 1241's two battle alliances ([TMP] counter-rallies, [KvK] rallies the castle). Keep the tag." },
  {
    term: "Counter-rally",
    translations: { de: "Gegen-Rally", pl: "Kontr-rajd", ko: "카운터 집결", ar: "حشد مضاد", fr: "Contre-ralliement", it: "Contro-adunata", tr: "Karşı seferberlik", ja: "カウンター集結", "zh-TW": "反集結" },
    note: "A rally launched against the enemy's rally or against the castle they hold.",
  },
  {
    term: "Castle Battle",
    translations: { de: "Schlacht um das Schloss", pl: "Bitwa o Zamek", ko: "캐슬 전투", ar: "معركة القلعة", fr: "Bataille du château", it: "Battaglia del Castello", tr: "Şato Savaşı", ja: "王城決戦", "zh-TW": "決戰王城" },
    note: "The fight for the castle on KvK battle day.",
  },
  {
    term: "Formation",
    translations: { de: "Formation", pl: "Formacja", ko: "편성", ar: "التشكيلة", fr: "Formation", it: "Formazione", tr: "Düzen", ja: "編成", "zh-TW": "編隊" },
    note: "A saved set of heroes + troop ratio.",
  },
  {
    term: "Troop Ratio",
    translations: { de: "Truppenrate", pl: "Wskaźnik oddziałów", ko: "병사 비율", ar: "نسبة القوات", fr: "Taux de Troupes", it: "Rateo truppe", tr: "Birlik Oranı", ja: "兵士比率", "zh-TW": "士兵比例" },
    note: "The in-game preset feature where formations are saved.",
  },
  {
    term: "Rally lead",
    translations: { de: "Rally-Leiter", pl: "Lider rajdu", ko: "집결 대장", ar: "قائد الحشد", fr: "chef de ralliement", it: "leader dell'adunata", tr: "Seferberlik lideri", ja: "集結リーダー", "zh-TW": "集結隊長" },
    note: "The player who starts a rally (attack). Others 'rally join'.",
  },
  {
    term: "Garrison lead",
    translations: { de: "Garnison-Leiter", pl: "Lider garnizonu", ko: "수비 대장", ar: "قائد الحامية", fr: "Chef de garnison", it: "Leader del presidio", tr: "Garnizon lideri", ja: "駐屯リーダー", "zh-TW": "駐防隊長" },
    note: "The defending counterpart of a rally lead: the player whose garrison others join ('garrison join'). Never 'rally' on the defence side.",
  },
  {
    term: "Buff",
    translations: { de: "Buff", pl: "Buff", ko: "버프", ar: "تعزيز", fr: "Bonus", it: "Bonus", tr: "Güçlendirme", ja: "バフ", "zh-TW": "增益" },
  },
  {
    term: "Pet",
    translations: { de: "Begleittier", pl: "Zwierzak", ko: "펫", ar: "الحيوان الأليف", fr: "Animal", it: "Animaletto", tr: "Evcil hayvan", ja: "ペット", "zh-TW": "寵物" },
  },
  {
    term: "Deployment Capacity",
    translations: { de: "Kapazität des Einsatzes", pl: "Dostępne wysłania oddziałów", ko: "출정 수용량", ar: "القدرة على النشر", fr: "Capacité de Déploiement", it: "Capacità di schieramento", tr: "Konuşlandırma Kapasitesi", ja: "出征容量", "zh-TW": "出征數量" },
    note: "A buff that lets a player send more troops.",
  },
  {
    term: "Deployment Capacity Boost II",
    translations: { de: "Einsatz Kapazität Schub II", pl: "Zwiększenie zdolności operacyjnej II", ko: "출정 수용량 증가II", ar: "تعزيز قدرة النشر 2", fr: "Boost de Capacité de Déploiement II", it: "Aumento capacità di schieramento II", tr: "Konuşlandırma Kapasitesi Takviyesi II", ja: "出征容量上昇II", "zh-TW": "出征部隊數量提升II" },
    note: "The City Bonus item that raises Deployment Capacity by 20% for 12 hours; Boost I is the 10%, 2-hour one.",
  },
];

/** Render the glossary for a target language as prompt text. */
export function glossaryForPrompt(targetLocale: string): string {
  const lines: string[] = [];
  for (const entry of GLOSSARY) {
    if (entry.keep) {
      lines.push(`- "${entry.term}": keep exactly as is${entry.note ? ` (${entry.note})` : ""}`);
      continue;
    }
    const preferred = entry.translations?.[targetLocale];
    if (preferred) {
      lines.push(`- "${entry.term}" → "${preferred}"${entry.note ? ` (${entry.note})` : ""}`);
    } else {
      lines.push(`- "${entry.term}": use the official in-game term, or keep English if unsure${entry.note ? ` (${entry.note})` : ""}`);
    }
  }
  return lines.join("\n");
}
