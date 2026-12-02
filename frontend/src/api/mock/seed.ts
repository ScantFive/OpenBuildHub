// Демо-данные: игры, справочники, пользователи и билды с форками.
// На этапе 4 те же данные загружает сервер командой `npm run db:seed`.
import type { Build, BuildRevision, Favorite } from '../../entities/types';
import type { Database, StoredUser } from './mockDb';

/** Фиксированная «текущая дата» демо-данных не нужна: возраст считается от момента сидирования. */
const days = (n: number) => new Date(Date.now() - n * 86_400_000).toISOString();

export const DEMO_PASSWORD = 'buildhub123';

const users: StoredUser[] = [
  { id: 'u-player', username: 'player', avatarUrl: null, password: DEMO_PASSWORD },
  { id: 'u-neroth', username: 'Neroth', avatarUrl: null, password: DEMO_PASSWORD },
  { id: 'u-valkar', username: 'Valkar', avatarUrl: null, password: DEMO_PASSWORD },
  { id: 'u-storm', username: 'Stormblade', avatarUrl: null, password: DEMO_PASSWORD },
  { id: 'u-lumen', username: 'Lumen', avatarUrl: null, password: DEMO_PASSWORD },
  { id: 'u-mira', username: 'Mira', avatarUrl: null, password: DEMO_PASSWORD },
];

const games: Database['games'] = [
  { id: 'g-d4', slug: 'diablo-4', title: 'Diablo IV', coverUrl: null },
  { id: 'g-poe2', slug: 'path-of-exile-2', title: 'Path of Exile 2', coverUrl: null },
  { id: 'g-er', slug: 'elden-ring', title: 'Elden Ring', coverUrl: null },
  { id: 'g-wow', slug: 'world-of-warcraft', title: 'World of Warcraft', coverUrl: null },
];

const classNames: Record<string, string[]> = {
  'g-d4': ['Чародей', 'Рыцарь смерти', 'Варвар', 'Некромант', 'Друид', 'Разбойник'],
  'g-poe2': ['Следопыт', 'Ведьма', 'Воин', 'Наёмник', 'Монах', 'Колдунья'],
  'g-er': ['Паладин', 'Самурай', 'Астролог', 'Бродяга', 'Пророк'],
  'g-wow': ['Паладин', 'Маг', 'Воин', 'Друид', 'Шаман', 'Охотник'],
};
const patchLabels: Record<string, string[]> = {
  'g-d4': ['Сезон 4', 'Сезон 5', 'Сезон 6'],
  'g-poe2': ['0.1.0', '0.2.0'],
  'g-er': ['1.12', '1.14'],
  'g-wow': ['11.0', '11.1'],
};
const purposeNames = ['PvE', 'PvP', 'Прокачка'];

const characterClasses = Object.entries(classNames).flatMap(([gameId, names]) =>
  names.map((name, i) => ({ id: `${gameId}-c${i}`, gameId, name })),
);
const patches = Object.entries(patchLabels).flatMap(([gameId, labels]) =>
  labels.map((label, i) => ({ id: `${gameId}-p${i}`, gameId, label })),
);
const purposes = games.flatMap((g) =>
  purposeNames.map((name, i) => ({ id: `${g.id}-u${i}`, gameId: g.id, name })),
);

const pick = <T extends { id: string; gameId: string }>(
  list: T[],
  gameId: string,
  test: (x: T) => boolean,
) => {
  const found = list.find((x) => x.gameId === gameId && test(x));
  if (!found) throw new Error(`seed: нет справочника для ${gameId}`);
  return found.id;
};
const cls = (gameId: string, name: string) => pick(characterClasses, gameId, (c) => c.name === name);
const patch = (gameId: string, label: string) => pick(patches, gameId, (p) => p.label === label);
const purpose = (gameId: string, name: string) => pick(purposes, gameId, (p) => p.name === name);

type SeedRevision = Omit<BuildRevision, 'id' | 'buildId' | 'version' | 'createdAt'>;

interface SeedBuild {
  id: string;
  authorId: string;
  gameId: string;
  source?: string;
  age: number;
  revs: SeedRevision[];
}

const builds: Build[] = [];
const revisions: BuildRevision[] = [];

function add(s: SeedBuild) {
  const revs = s.revs.map((r, i): BuildRevision => ({
    ...r,
    id: `${s.id}-r${i + 1}`,
    buildId: s.id,
    version: i + 1,
    createdAt: days(s.age - i * 0.5),
  }));
  const source = s.source ? builds.find((b) => b.id === s.source) : undefined;
  builds.push({
    id: s.id,
    authorId: s.authorId,
    gameId: s.gameId,
    sourceBuildId: source?.id ?? null,
    sourceRevisionId: source?.currentRevisionId ?? null,
    currentRevisionId: revs[revs.length - 1].id,
    createdAt: revs[0].createdAt,
  });
  revisions.push(...revs);
}

const contentOf = (revisionId: string): SeedRevision => {
  const r = revisions.find((x) => x.id === revisionId);
  if (!r) throw new Error(`seed: нет ревизии ${revisionId}`);
  const { id: _id, buildId: _b, version: _v, createdAt: _c, ...content } = r;
  return content;
};

const fireSorc = {
  title: 'Огненный чародей',
  description: 'Мощный билд на урон от огня с отличной расчисткой и стабильным уроном в эндгейме.',
  characterClassId: cls('g-d4', 'Чародей'),
  purposeId: purpose('g-d4', 'PvE'),
  patchId: patch('g-d4', 'Сезон 5'),
  equipment: [
    { slot: 'Оружие', item: 'Посох Пылающего Ока' },
    { slot: 'Шлем', item: 'Корона Лидии' },
    { slot: 'Нагрудник', item: 'Мантия Пироманта' },
    { slot: 'Амулет', item: 'Амулет Пламени Сердца' },
    { slot: 'Кольцо', item: 'Кольцо Звёздного Огня' },
  ],
  skills: ['Огненная стрела', 'Метеор', 'Огненная стена', 'Телепорт', 'Огненный щит', 'Инферно'],
  attributes: [
    { name: 'Интеллект', value: '1450' },
    { name: 'Шанс крит. удара', value: '45%' },
    { name: 'Урон от огня', value: '+320%' },
  ],
  progression:
    '1–15: Огненная стрела + Огненный щит.\n15–35: берём Метеор и Инферно.\n35–50: переходим на Огненную стену, фармим Корону Лидии.\n50+: Глиф «Пиромант», доводим крит до 45%.',
  playstyle:
    'Ставим Огненную стену под пачку, бросаем Метеор, держим врагов в огне. Телепорт — для перемещения и ухода от урона.',
  changeNote: '',
};

add({
  id: 'b-firesorc',
  authorId: 'u-neroth',
  gameId: 'g-d4',
  age: 9,
  revs: [
    { ...fireSorc, skills: fireSorc.skills.slice(0, 5), changeNote: 'Первая версия' },
    { ...fireSorc, changeNote: 'Добавлен Инферно, обновлена прокачка' },
  ],
});
add({
  id: 'b-firesorc-pvp',
  authorId: 'u-mira',
  gameId: 'g-d4',
  source: 'b-firesorc',
  age: 5,
  revs: [
    {
      ...fireSorc,
      title: 'Огненный чародей (PvP)',
      description: 'Форк для Полей Ненависти: больше защиты и контроля, меньше AoE.',
      purposeId: purpose('g-d4', 'PvP'),
      skills: ['Огненная стрела', 'Ледяная броня', 'Огненная стена', 'Телепорт', 'Ледяные оковы', 'Инферно'],
      attributes: [...fireSorc.attributes, { name: 'Сопротивление контролю', value: '+40%' }],
      playstyle: 'Держим дистанцию, оковы → стена → добиваем стрелами. Телепорт строго от прыжков.',
      changeNote: 'Форк под PvP',
    },
  ],
});
add({
  id: 'b-firesorc-lvl',
  authorId: 'u-storm',
  gameId: 'g-d4',
  source: 'b-firesorc',
  age: 3,
  revs: [
    {
      ...fireSorc,
      title: 'Огненный чародей — быстрая прокачка',
      description: 'Упрощённая версия для быстрой прокачки до 50 без редких предметов.',
      purposeId: purpose('g-d4', 'Прокачка'),
      equipment: [{ slot: 'Оружие', item: 'Любой посох с +к Огненной стреле' }],
      progression: '1–50: Огненная стрела + Огненная стена, всё в урон от огня и скорость передвижения.',
      changeNote: 'Без уникальных предметов',
    },
  ],
});

add({
  id: 'b-bloodknight',
  authorId: 'u-valkar',
  gameId: 'g-d4',
  age: 5,
  revs: [
    {
      title: 'Кровавый рыцарь',
      description: 'Выживаемость, контроль и высокий урон через кровавые навыки. Подходит для соло-игры.',
      characterClassId: cls('g-d4', 'Рыцарь смерти'),
      purposeId: purpose('g-d4', 'PvE'),
      patchId: patch('g-d4', 'Сезон 5'),
      equipment: [
        { slot: 'Оружие', item: 'Клинок Кровавой Луны' },
        { slot: 'Нагрудник', item: 'Доспех Тирании' },
        { slot: 'Перчатки', item: 'Хватка Пиявки' },
      ],
      skills: ['Кровавый удар', 'Кровавая волна', 'Костяной доспех', 'Кровавый туман', 'Армия мертвецов'],
      attributes: [
        { name: 'Сила', value: '1210' },
        { name: 'Вампиризм', value: '12%' },
        { name: 'Броня', value: '9800' },
      ],
      progression:
        'До 30 — Кровавый удар и Костяной доспех. С 30 — Кровавая волна как основной источник урона.',
      playstyle: 'Входим в пачку через Кровавый туман, держим доспех, волнами лечимся и наносим урон.',
      changeNote: 'Первая версия',
    },
  ],
});

add({
  id: 'b-lightning',
  authorId: 'u-storm',
  gameId: 'g-poe2',
  age: 7,
  revs: [
    {
      title: 'Следопыт молний',
      description: 'Скорость, мобильность и разрушительный урон от молний. Отличный выбор для эндгейма.',
      characterClassId: cls('g-poe2', 'Следопыт'),
      purposeId: purpose('g-poe2', 'PvE'),
      patchId: patch('g-poe2', '0.2.0'),
      equipment: [
        { slot: 'Лук', item: 'Грозовой лук Ловца' },
        { slot: 'Колчан', item: 'Колчан Искр' },
        { slot: 'Ботинки', item: 'Сапоги Ветра (+30% скорости)' },
      ],
      skills: ['Цепная молния', 'Стрела бури', 'Ветряной рывок', 'Грозовое облако'],
      attributes: [
        { name: 'Ловкость', value: '310' },
        { name: 'Урон от молнии', value: '+180%' },
        { name: 'Скорость атаки', value: '+42%' },
      ],
      progression: 'Акт 1–3: Стрела бури. Акт 4+: Цепная молния, вознесение «Охотник за ветром».',
      playstyle: 'Двигаемся постоянно, облако ставим на боссов, мобов чистим цепной молнией.',
      changeNote: 'Первая версия',
    },
  ],
});

add({
  id: 'b-paladin',
  authorId: 'u-lumen',
  gameId: 'g-er',
  age: 6,
  revs: [
    {
      title: 'Паладин света',
      description: 'Сбалансированный билд с лечением, аурами и высоким уроном по площади.',
      characterClassId: cls('g-er', 'Паладин'),
      purposeId: purpose('g-er', 'PvE'),
      patchId: patch('g-er', '1.14'),
      equipment: [
        { slot: 'Правая рука', item: 'Священный клинок' },
        { slot: 'Левая рука', item: 'Священная печать Золотого порядка' },
        { slot: 'Броня', item: 'Доспех Крепости' },
        { slot: 'Талисман', item: 'Талисман Священного Скарабея' },
      ],
      skills: ['Благословение Эрдтри', 'Черное пламя', 'Золотая вспышка', 'Священный удар'],
      attributes: [
        { name: 'Вера', value: '60' },
        { name: 'Сила', value: '30' },
        { name: 'Живучесть', value: '50' },
      ],
      progression: 'Старт — Пророк. Вера до 25, затем живучесть до 40, после — вера до 60.',
      playstyle: 'Держим бафф, атакуем Священным ударом, лечимся Благословением между волнами.',
      changeNote: 'Первая версия',
    },
  ],
});
add({
  id: 'b-paladin-coop',
  authorId: 'u-neroth',
  gameId: 'g-er',
  source: 'b-paladin',
  age: 2,
  revs: [
    {
      ...contentOf('b-paladin-r1'),
      title: 'Паладин света — кооп-поддержка',
      description: 'Форк для кооперативной игры: больше лечения союзников и баффов.',
      skills: ['Благословение Эрдтри', 'Великое исцеление', 'Золотая вспышка', 'Священный удар'],
      changeNote: 'Акцент на поддержку союзников',
    },
  ],
});

add({
  id: 'b-wow-mage',
  authorId: 'u-mira',
  gameId: 'g-wow',
  age: 4,
  revs: [
    {
      title: 'Маг огня для арены',
      description: 'Бурст-маг для 2v2/3v3 с сильным контролем и взрывным уроном.',
      characterClassId: cls('g-wow', 'Маг'),
      purposeId: purpose('g-wow', 'PvP'),
      patchId: patch('g-wow', '11.1'),
      equipment: [{ slot: 'Комплект', item: 'PvP-сезон 2, уровень предметов 636' }],
      skills: ['Огненный шар', 'Огненная глыба', 'Возгорание', 'Превращение', 'Ледяная глыба'],
      attributes: [
        { name: 'Критический удар', value: '38%' },
        { name: 'Скорость', value: '18%' },
        { name: 'Универсальность', value: '22%' },
      ],
      progression: 'Таланты: Пламя Пироманта, Ускорение, Кольцо холода.',
      playstyle: 'Овца на хила → Возгорание → Огненная глыба с крита.',
      changeNote: 'Первая версия',
    },
  ],
});

const favorites: Favorite[] = [
  ['u-valkar', 'b-firesorc'],
  ['u-storm', 'b-firesorc'],
  ['u-lumen', 'b-firesorc'],
  ['u-mira', 'b-firesorc'],
  ['u-neroth', 'b-bloodknight'],
  ['u-lumen', 'b-bloodknight'],
  ['u-mira', 'b-bloodknight'],
  ['u-neroth', 'b-lightning'],
  ['u-valkar', 'b-lightning'],
  ['u-storm', 'b-paladin'],
  ['u-mira', 'b-paladin'],
  ['u-player', 'b-lightning'],
  ['u-neroth', 'b-wow-mage'],
].map(([userId, buildId]) => ({ userId, buildId, createdAt: days(1) }));

export function seedDatabase(): Database {
  return structuredClone({ users, games, characterClasses, purposes, patches, builds, revisions, favorites });
}
