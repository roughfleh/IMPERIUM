import type { GameState, Quest } from "../types";

/** -1 не начато, 0..n этап, 99 завершено */
export const stageOf = (s: GameState, id: string) => { const q = s.quests[id]; return !q ? -1 : q.done ? 99 : q.stage; };
export const count = (s: GameState, id: string) => s.inv.reduce((n, i) => n + (i.id === id ? i.n : 0), 0);

/**
 * Этап закрывается сам, когда приходит событие goal (сбор, победа, ярус, event),
 * либо из диалога вызовом api.stage / api.finish.
 */
export const QUESTS: Quest[] = [
  {
    id: "courier",
    title: "Пропавший курьер",
    giver: "veda",
    about: "Трое суток в гостинице и ни кроны в кармане. Веда готова подождать, если вы найдёте работу.",
    offered: () => false,
    stages: [
      { text: "Поговорить с Ведой в гостинице на западе площади", goal: { type: "talk", target: "veda" } },
      { text: "Найти инженера Тарна в мастерской", goal: { type: "talk", target: "tarn" } },
      { text: "Выйти через восточные ворота и найти вездеход курьера", goal: { type: "event", target: "wreck" } },
      { text: "Осмотреть разбитый вездеход", goal: { type: "event", target: "cargo" } },
      { text: "Отнести силовой элемент Тарну", goal: { type: "talk", target: "tarn" } },
      { text: "Решить, кому достанется опечатанный ящик", goal: { type: "event", target: "box", ask: [["tarn", "box"], ["galt", "box"], ["soter", "box"], ["hoarse", "box"]] } },
      { text: "Вернуть Веде сорок крон", goal: { type: "talk", target: "veda" } },
    ],
    outro: "Долг закрыт, вода пошла. Никто не назовёт это подвигом, и это правда.",
    reward: { xp: 120, score: 500, items: [["redVial", 1]] },
  },
  {
    id: "mushrooms",
    title: "Сизый гриб",
    giver: "ilva",
    about: "Доктору Илве не хватает грибов для лекарства. Растут они в пустоши, в тени скал.",
    offered: (s) => stageOf(s, "mushrooms") === -1,
    stages: [
      { text: "Собрать сизые грибы в Пепельной пустоши", goal: { type: "collect", target: "mushroom", count: 3 } },
      { text: "Вернуться к доктору Илве", goal: { type: "talk", target: "ilva" } },
    ],
    outro: "Илва пересчитала грибы дважды и впервые за день улыбнулась.",
    reward: { xp: 60, score: 200, crowns: 35, items: [["redVial", 2]] },
  },
  {
    id: "mine",
    title: "Тишина в штреке",
    giver: "burk",
    about: "Бурк хочет вернуться в забой. Забой занят.",
    offered: (s) => stageOf(s, "mine") === -1 && s.level >= 2,
    stages: [
      { text: "Победить обитателей Старой шахты", goal: { type: "kill", target: "*", count: 5, where: "mine" } },
      { text: "Рассказать Бурку в гостинице", goal: { type: "talk", target: "burk" } },
    ],
    outro: "Бурк молча отдал вам свой молот. Новый он купит с первой смены.",
    reward: { xp: 130, score: 350, crowns: 60, items: [["warHammer", 1]] },
  },
  {
    id: "decrees",
    title: "Сорванные указы",
    giver: "galt",
    about: "С доски на площади третью ночь пропадают имперские указы. Регистратору нужно имя.",
    offered: (s) => stageOf(s, "decrees") === -1,
    stages: [
      { text: "Расспросить людей на площади об указах", goal: { type: "event", target: "clue", count: 2, ask: [["nan", "clueNan"], ["pilgrim", "cluePilgrim"]] } },
      { text: "Поговорить с Пипом у колодца", goal: { type: "talk", target: "pip" } },
      { text: "Доложить регистратору Гальту", goal: { type: "talk", target: "galt" } },
    ],
    outro: "Папка закрыта. Что в ней написано, зависело от вас.",
    reward: { xp: 90, score: 260, crowns: 40 },
  },
  {
    id: "depth",
    title: "Свет внизу",
    giver: "soter",
    about: "Брат Сотер слышал, что в руинах горит свет, который никто не зажигал. Он просит проверить третий ярус.",
    offered: (s) => stageOf(s, "depth") === -1 && stageOf(s, "courier") >= 5,
    stages: [
      { text: "Дойти до третьего яруса руин", goal: { type: "floor", target: "3" } },
      { text: "Рассказать брату Сотеру, что вы видели", goal: { type: "talk", target: "soter" } },
    ],
    outro: "Сотер долго молчал, потом записал ваши слова и сжёг страницу.",
    reward: { xp: 180, score: 500, items: [["sunAmulet", 1], ["blueVial", 2]] },
  },
  {
    id: "gate",
    title: "Тот, кто не пускает",
    giver: "morven",
    about: "Дознавательница знает о Привратнике на пятом ярусе. Ей нужен исполнитель без громкого имени.",
    offered: (s) => stageOf(s, "gate") === -1 && s.maxFloor >= 3,
    stages: [
      { text: "Победить Привратника на пятом ярусе руин", goal: { type: "kill", target: "gatekeeper", count: 1 } },
      { text: "Доложить дознавателю Морвен", goal: { type: "talk", target: "morven" } },
    ],
    outro: "В отчёте Инквизиции вы записаны как «местный житель». Вас это устраивает.",
    reward: { xp: 320, score: 1200, crowns: 180, items: [["ring", 1]] },
  },
];
/** Послесловие первого задания. Номер совпадает с флагом box: кому достался ящик. */
export const EPILOGUE: Record<number, string> = {
  1: "Ящик увезли в закрытой повозке ещё до рассвета. В журнале конторы появилась строка без подписи, и с тех пор Гальт здоровается первым.",
  2: "Под плитой в храме гудит тише, чем сердце. Брат Сотер перестал гасить свечи на ночь и никому не объясняет почему.",
  3: "Через неделю такой же сургуч видели на трёх других ящиках. Сиплый сменил замок и теперь спит сидя.",
  4: "Табличка греет карман. Иногда ночью кажется, что знак на ней повёрнут иначе, чем вечером.",
};
export const QUEST = Object.fromEntries(QUESTS.map((q) => [q.id, q])) as Record<string, Quest>;
