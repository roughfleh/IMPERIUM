import type { Look, NpcDef } from "../types";

const L = (o: Partial<Look>): Look => ({ painter: "human", skin: "#c98f66", hair: "short", hairColor: "#2a2230", face: 0, broad: false, outfit: "vest", dye: "#7a5238", headgear: "none", ...o });

/** Координаты в клетках по 16 пикселей. Добавленный сюда персонаж сразу появляется в локации loc. */
export const NPCS: NpcDef[] = [
  { id: "veda", name: "Веда Корш", role: "Хозяйка гостиницы", portrait: "innkeeper", loc: "inn", x: 4.5, y: 5, behave: "stand", look: L({ hair: "knot", hairColor: "#8d8a94", outfit: "vest", dye: "#6a4a34", scarf: "#84283a" }), barks: ["Ноги вытирайте.", "Кто платит, тот и гость.", "Суп вчерашний, зато горячий."] },
  { id: "burk", name: "Бурк", role: "Шахтёр без шахты", portrait: "miner", loc: "inn", x: 13, y: 9, behave: "stand", dir: 1, look: L({ skin: "#a06a48", face: 1, outfit: "jacket", dye: "#4e5160", headgear: "minerHelm", broad: true }), barks: ["Опять скребутся. Отсюда слышу.", "Двадцать лет под землёй, и вот."] },
  { id: "stranger", name: "Странник", role: "Постоялец", portrait: "traveler", loc: "inn", x: 6, y: 9.4, behave: "stand", dir: 2, look: L({ face: 1, hairColor: "#4d3226", outfit: "coat", dye: "#5c4636", headgear: "wideHat", headDye: "#5a4130", scarf: "#84283a" }), work: "smoke", barks: ["Тракт кормит. Тракт и доедает.", "Укрытие дешевле лекаря."] },
  { id: "tarn", name: "Тарн Осек", role: "Инженер", portrait: "engineer", loc: "workshop", x: 7.5, y: 6.4, behave: "wander", radius: 2, look: L({ skin: "#b87d58", hair: "wild", hairColor: "#33262a", face: 1, outfit: "jacket", dye: "#4c5a48", headgear: "goggles" }), work: "sparks", barks: ["Давление держится на честном слове.", "Не трогай. И это не трогай.", "Кто взял ключ на девять?"] },
  { id: "ilva", name: "Илва Ренн", role: "Доктор", portrait: "doctor", loc: "clinic", x: 9.5, y: 6.2, behave: "wander", radius: 2, look: L({ skin: "#e0b9a0", hair: "knot", hairColor: "#33242a", outfit: "coat", dye: "#c9c0aa" }), barks: ["Следующий. Нет, это не очередь.", "Кипятка опять нет."] },
  { id: "soter", name: "Брат Сотер", role: "Служитель храма", portrait: "priest", loc: "temple", x: 8.5, y: 6.6, behave: "stand", faction: "temple", look: L({ skin: "#cdb49c", hair: "none", outfit: "robe", dye: "#3a3444", headgear: "hood", headDye: "#3a3444" }), work: "motes", barks: ["Свечи дорожают быстрее веры.", "Входите. Дверь не спрашивает имён."] },
  { id: "galt", name: "Гальт", role: "Имперский регистратор", portrait: "registrar", loc: "office", x: 8, y: 5, behave: "stand", faction: "empire", look: L({ skin: "#cf9c74", hairColor: "#3a3036", face: 1, outfit: "uniform", dye: "#8a2233" }), barks: ["Форма семь. Нет, семь с приложением.", "Империя помнит всё, кроме ваших жалоб."] },
  { id: "morven", name: "Морвен", role: "Дознаватель Инквизиции", portrait: "inquisitor", loc: "office", x: 13, y: 7.6, behave: "stand", dir: 1, faction: "inquisition", look: L({ skin: "#dccabc", hair: "long", hairColor: "#b8b4b4", outfit: "coat", dye: "#2f2a38", headgear: "wideHat", headDye: "#2b2733", scarf: "#84283a" }), barks: ["Говорите. Молчание я тоже записываю."] },
  { id: "guardOffice", name: "Часовой", role: "Гарнизон", portrait: "guard", loc: "office", x: 3, y: 8, behave: "stand", faction: "empire", look: L({ outfit: "plate", dye: "#84283a", headgear: "crestHelm", broad: true }), barks: ["Руки на виду."] },
  { id: "orush", name: "Оруш", role: "Торговец", portrait: "merchant", loc: "shopA", x: 6.5, y: 4.9, behave: "stand", look: L({ painter: "mammoth", skin: "#8a6f5c", hair: "none", outfit: "robe", dye: "#8a6a3a", scarf: "#d8cdb0" }), barks: ["Цена честная. Честность вчера подорожала.", "Смотри глазами, плати руками."] },
  { id: "grenna", name: "Гренна", role: "Кузнец", portrait: "smith", loc: "shopB", x: 8, y: 4.9, behave: "stand", look: L({ painter: "giant", skin: "#b08a72", hair: "long", hairColor: "#33222a", outfit: "vest", dye: "#54402e", broad: true }), work: "sparks", barks: ["Металл не врёт. Люди врут.", "Точу, гну, чиню. Не мирю."] },
  { id: "hoarse", name: "Сиплый", role: "Скупщик", portrait: "smuggler", loc: "hull", x: 6.5, y: 5.2, behave: "stand", look: L({ hairColor: "#33262a", face: 2, outfit: "coat", dye: "#3c3a4a", headgear: "hood", headDye: "#4a4238", scarf: "#84283a" }), work: "smoke", barks: ["Дверь закрой.", "Ты меня не видел. Я тебя тоже."] },

  { id: "guardEast", name: "Часовой Бран", role: "Восточные ворота", portrait: "guard", loc: "town", x: 51.5, y: 30.6, dir: 0, behave: "stand", faction: "empire", look: L({ outfit: "plate", dye: "#84283a", headgear: "crestHelm", broad: true }), barks: ["За воротами порядок кончается.", "Смена через час. Опять."], greet: ["Стой. А, это ты. Иди."] },
  { id: "guardSouth", name: "Часовой Юта", role: "Южные ворота", portrait: "guard", loc: "town", x: 25.5, y: 43.4, dir: 0, behave: "stand", faction: "empire", look: L({ outfit: "plate", dye: "#84283a", headgear: "crestHelm" }), barks: ["Шахта закрыта. Кроме тех, кто внутри."], greet: ["Ниже первого штрека не лезь один."] },
  { id: "guardPatrol", name: "Патрульный", role: "Гарнизон", portrait: "guard", loc: "town", x: 20, y: 17, behave: "patrol", route: [[20, 17], [36, 17], [36, 27], [20, 27]], faction: "empire", look: L({ outfit: "plate", dye: "#84283a", headgear: "crestHelm", broad: true }), barks: ["Не толпиться.", "Проходи, не задерживай площадь."] },
  { id: "nan", name: "Бабка Нэн", role: "Лоток с травами", portrait: "elder", loc: "town", x: 34.5, y: 20.4, behave: "stand", nightHome: { loc: "house", x: 3.5, y: 6 }, look: L({ skin: "#c49a7c", hair: "long", hairColor: "#d8d2c4", outfit: "robe", dye: "#6b4450", headgear: "hood", headDye: "#55664e" }), barks: ["Травы от кашля! От налогов не помогают!", "Подходи, пока не разобрали."], greet: ["Кожа да кости. Бери паёк."] },
  { id: "pip", name: "Пип", role: "Мальчишка с площади", portrait: "boy", loc: "town", x: 23, y: 26, behave: "wander", radius: 6, nightHome: { loc: "house", x: 7.5, y: 6.6 }, look: L({ skin: "#c98f66", hair: "wild", hairColor: "#33242a", face: 0, outfit: "overalls", dye: "#66503c", small: true }), barks: ["А я вчера дрон видел!", "Не бегаю я. Я тренируюсь."] },
  { id: "pilgrim", name: "Слепой паломник", role: "У ступеней храма", portrait: "pilgrim", loc: "town", x: 24.6, y: 15.2, behave: "stand", nightHome: { loc: "temple", x: 4, y: 9 }, look: L({ skin: "#a5785c", hair: "none", outfit: "robe", dye: "#84283a", headgear: "hood", headDye: "#84283a" }), barks: ["Слышу шаги. Одни из них твои.", "Подайте тому, кто дошёл."] },
  { id: "dorn", name: "Дорн", role: "Грузчик", portrait: "stone", loc: "town", x: 14, y: 30, behave: "patrol", route: [[14, 30], [14, 32], [23, 32], [23, 42], [17, 42]], look: L({ painter: "clay", skin: "#a8845c", hair: "none", outfit: "vest", dye: "#5c4636", broad: true }), barks: ["Тяжёлое. Хорошо.", "Стою, значит, отдыхаю."] },
  { id: "seventh", name: "Седьмой", role: "Уборщик при конторе", portrait: "machine", loc: "town", x: 41, y: 17, behave: "wander", radius: 5, look: L({ painter: "synth", skin: "#d2d6e0", hair: "none", outfit: "robe", dye: "#6d2433" }), work: "dust", barks: ["Пыль: норма превышена.", "Гарантия истекла. Я остался."] },
  { id: "liska", name: "Лиска", role: "Работница", portrait: "worker", loc: "town", x: 30, y: 31, behave: "patrol", route: [[30, 31], [44, 31], [44, 42], [30, 42], [30, 31]], nightHome: { loc: "house", x: 5.5, y: 6.2 }, look: L({ skin: "#dba482", hair: "short", hairColor: "#b03a28", outfit: "overalls", dye: "#4e5160", headgear: "cap", headDye: "#4a4452" }), barks: ["Воды нет, а смена есть.", "Кто-нибудь, почините уже насос."] },
  /* прохожие: днём ходят по своим делам, вечером сидят в гостинице */
  { id: "crowdWater", name: "Водонос", role: "С пустыми вёдрами", portrait: null, loc: "town", x: 20, y: 26.4, behave: "patrol", route: [[20, 26], [13, 15], [20, 26], [44, 15]], nightHome: { loc: "inn", x: 10.4, y: 8.2 }, look: L({ painter: "fourarm", skin: "#b8a8c0", hair: "none", outfit: "vest", dye: "#4a5878" }), barks: ["Вёдра есть, воды нет.", "Спина помнит каждый колодец."] },
  { id: "crowdClerk", name: "Писарь", role: "Младший чин конторы", portrait: null, loc: "town", x: 42, y: 16, behave: "patrol", route: [[42, 16], [26, 18], [31, 26], [44, 30]], nightHome: { loc: "inn", x: 11.6, y: 11 }, look: L({ painter: "dusk", skin: "#b9a6cf", hair: "short", hairColor: "#d8d2c4", outfit: "uniform", dye: "#4a4452" }), barks: ["Форма семь, приложение три.", "Чернила опять замёрзли."] },
  { id: "crowdWoman", name: "Горожанка", role: "Спешит по лавкам", portrait: null, loc: "town", x: 30, y: 28, behave: "patrol", route: [[30, 28], [17, 42], [38, 42], [35, 23]], nightHome: { loc: "house", x: 4.6, y: 7.2 }, look: L({ skin: "#e0b088", hair: "long", hairColor: "#7d4b2a", outfit: "robe", dye: "#63497a" }), barks: ["У Оруша опять всё подорожало.", "Говорят, вечером будет дождь с пеплом."] },
  { id: "crowdNovice", name: "Послушник", role: "При храме", portrait: null, loc: "town", x: 30, y: 15, behave: "patrol", route: [[30, 15], [32, 22], [22, 20], [28, 15]], nightHome: { loc: "temple", x: 13.4, y: 9.2 }, look: L({ skin: "#a06a48", hair: "short", outfit: "robe", dye: "#3a3444" }), work: "motes", barks: ["Свечи, снова свечи.", "Брат Сотер не спит третью ночь."] },
  { id: "crowdHand", name: "Подёнщик", role: "Ищет работу", portrait: null, loc: "town", x: 33, y: 32, behave: "patrol", route: [[33, 32], [48, 32], [22, 32], [12, 31]], nightHome: { loc: "inn", x: 7.6, y: 11 }, look: L({ painter: "giant", skin: "#96745e", hair: "none", outfit: "overalls", dye: "#66503c", broad: true }), barks: ["Есть груз? Нет груза.", "Шахта закрыта, а есть хочется."] },
  { id: "crowdMech", name: "Старый синтет", role: "Чинит фонари", portrait: null, loc: "town", x: 38.6, y: 28.6, behave: "patrol", route: [[38, 28], [19, 28], [19, 16], [37, 16]], look: L({ painter: "synth", skin: "#c4c8d4", hair: "antenna", outfit: "jacket", dye: "#55664e" }), work: "sparks", barks: ["Фонарь двенадцать: исправен.", "Фонарь тринадцать: спорно."] },
  // Караванный перевал
  { id: "umbar", name: "Старейшина Умбар", role: "Память каравана", portrait: null, loc: "pass", x: 26, y: 17, behave: "stand", look: L({ painter: "mammoth", skin: "#6f5a4e", hair: "none", outfit: "robe", dye: "#7a5a2e", scarf: "#d8cdb0" }), barks: ["Память длинная. Дорога длиннее.", "Садись. У костра все одного роста."] },
  { id: "tohra", name: "Тохра", role: "Караванная торговка", portrait: null, loc: "pass", x: 23, y: 15.4, behave: "stand", look: L({ painter: "mammoth", skin: "#9a8474", hair: "none", outfit: "coat", dye: "#84283a" }), barks: ["Товар с перевала дороже. Его сюда несли.", "Торг уместен. Обида нет."] },
  { id: "nereya", name: "Нерея", role: "Ушла из-под воды", portrait: null, loc: "pass", x: 32.5, y: 14.6, behave: "wander", radius: 2, look: L({ painter: "atlant", skin: "#4c8a86", hair: "long", hairColor: "#357a74", outfit: "robe", dye: "#3a5a68" }), barks: ["Здесь воздух сухой, как старая кость.", "Караван идёт к воде. Мне с ним по пути."] },
  { id: "karr", name: "Карр", role: "Охрана каравана", portrait: null, loc: "pass", x: 26, y: 21, behave: "stand", dir: 0, look: L({ painter: "giant", skin: "#96745e", hair: "short", hairColor: "#33262a", face: 1, outfit: "plate", dye: "#4a4452", broad: true }), barks: ["Дальше по тропе стреляют. Чёрная броня, без знаков.", "Бледную тварь видел? Не дразни."] },
  // новые лица на площади
  { id: "crowdAtlant", name: "Беженка с побережья", role: "Ждёт караван к воде", portrait: null, loc: "town", x: 49.5, y: 32.3, behave: "wander", radius: 2, look: L({ painter: "atlant", skin: "#5f9a7a", hair: "knot", hairColor: "#357a74", outfit: "coat", dye: "#4a5878" }), barks: ["Говорят, город под водой больше не прячется.", "Мне бы до моря. Любого."] },
  { id: "crowdObsidian", name: "Ночной сторож", role: "Днём не спит, просто молчит", portrait: null, loc: "town", x: 30.5, y: 42.2, behave: "wander", radius: 2, look: L({ painter: "obsidian", skin: "#23202c", hair: "short", hairColor: "#2a2230", outfit: "jacket", dye: "#453e4e" }), barks: ["Ночью у шахты светятся не только фонари.", "Меня в темноте не видно. Мне видно всех."] },
  { id: "crowdDusk", name: "Травница", role: "Сушит что-то на подоконниках", portrait: null, loc: "town", x: 31.5, y: 26.8, behave: "wander", radius: 2, look: L({ painter: "dusk", skin: "#b9a6cf", hair: "long", hairColor: "#d8d2c4", outfit: "robe", dye: "#55664e" }), barks: ["В сумерках трава честнее.", "От пепла помогает только уйти от пепла."] },
];
export const NPC = Object.fromEntries(NPCS.map((n) => [n.id, n])) as Record<string, NpcDef>;

/** Короткие разговоры, которые жители ведут между собой. */
export const CHATTER: [string, string][] = [
  ["Говорят, пошлину поднимут.", "Говорят, её и не опускали."],
  ["Слышал взрыв ночью?", "Это Тарн чай грел."],
  ["Инквизиция опять спрашивала.", "И что ты?", ],
  ["В пустоши снова огни.", "Не наши огни. И не их."],
  ["Курьер так и не вернулся.", "Который по счёту?"],
  ["Храм ночью открыт?", "Открыт. Только не спрашивай зачем."],
  ["На доске новый указ.", "Был. Утром."],
  ["Сиплый торгует чем-то старым.", "Сиплый сам что-то старое."],
];
export const NIGHT_CHATTER: [string, string][] = [
  ["Фонарь мигает.", "Фонарь моргает. Разница есть."],
  ["Почему не спишь?", "По той же причине."],
];
export const RAIN_BARKS = ["Льёт. Хоть бочки наберём.", "Дождь с пеплом. Опять стирать."];

/**
 * Портреты, написанные для прежних рас. Вместо них показывается крупный план спрайта,
 * чтобы лицо в диалоге совпадало с фигурой на площади.
 */
export const REDRAWN: Record<string, Look> = Object.fromEntries(
  NPCS.filter((n) => n.portrait && n.look.painter !== "human").map((n) => [n.portrait as string, n.look]),
);
