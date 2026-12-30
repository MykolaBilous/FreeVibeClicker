import {guideDiagram} from '../../shared/control-guide.js';
import {actionIcons} from '../../shared/game-icons.js';
import {stamp} from '../../shared/scene.js';
import {label} from './catalog.js';
import {actors,arsenal,arsenalIndex,bestiary,foes,icons,iconIndex,landmarks,night,portraits,relicArt,runeArt,runeIndex,sniperArt,wardens,wild,wildIndex} from './sprites.js';
import {relics} from './relics.js';
import {maxRank,passives,recipes,unfused,weapons} from './powers.js';

const icon=(source,index)=>`<svg aria-hidden="true" viewBox="0 0 100 100" width="38" height="38">${source.icon(index)}</svg>`;
const backdrop='<rect width="160" height="76" rx="12" fill="#102131"/>';
const arrows='<path d="M13 12 24 24 13 36M25 12 36 24 25 36" stroke="currentColor" stroke-width="5" stroke-linejoin="round" fill="none"/>';
const dashIcon='<svg aria-hidden="true" width="38" height="38" viewBox="0 0 48 48"><circle cx="24" cy="24" r="23" fill="#184542"/><g color="#aeffee">'+arrows+'</g></svg>';
const dashName=label('Ривок','Dash');
const recharging=label('Ривок за {n} с','Dash in {n}s');
const joystick='<g transform="translate(58 40)"><circle r="23" fill="#123e3b" stroke="#a1e9bb" stroke-width="2"/><path d="M-7 7 20-20m-12 0h12v12" fill="none" stroke="#fcda94" stroke-width="4"/><circle cx="14" cy="-14" r="7" fill="#ffdf88"/></g>';
export const names={
  bolt:label('Арбалет','Crossbow'),sickle:label('Серпи','Sickles'),nova:label('Вогняне кільце','Fire ring'),
  chain:label('Блискавка','Lightning'),ruby:label('Рубін','Ruby'),boots:label('Крилаті чоботи','Winged boots'),
  magnet:label('Магніт','Magnet'),sand:label('Пісочний годинник','Hourglass'),
  life:label('Еліксир життя','Elixir of life'),shield:label('Оберіг','Ward'),
  meteor:label('Небесний молот','Sky hammer'),frostRay:label('Крижаний промінь','Ice ray'),
  fan:label('Нефритові ножі','Jade knives'),quake:label('Землетрус','Quake'),
  vine:label('Тернова лоза','Thorn vine'),sun:label('Сонячний диск','Sun disc'),
  void:label('Чорна діра','Black hole'),spirit:label('Лисиця-дух','Spirit fox'),
  tide:label('Приплив','Tidal wave'),prism:label('Призма','Prism'),bell:label('Дзвін','Tolling bell'),
  raven:label('Крук','Raven'),lotus:label('Кривавий лотос','Blood lotus'),comet:label('Зорепад','Starfall'),
  scythe:label('Коса сутінків','Dusk scythe'),swarm:label('Бджолиний рій','Bee swarm'),
  hunter:label('Знак мисливця','Hunter’s mark'),armor:label('Броня','Armor'),
  regen:label('Чаша життя','Chalice of life'),haste:label('Перо вітру','Wind feather'),
  sniper:label('Снайпер','Sniper'),
  frost:label('Крижаний туман','Frost mist'),blaze:label('Поклик жарини','Ember call'),
  heal:label('Відновлення','Recovery'),storm:label('Вогняний шквал','Firestorm'),vacuum:label('Поклик лісу','Forest call')
};
const info={
  bolt:label('Ще одна стріла в залпі, сильніші влучання.','One more bolt per volley and harder hits.'),
  sickle:label('Додає леза, які обертаються навколо тебе.','Adds blades that orbit you.'),
  nova:label('Випускає хвилю вогню навколо тебе.','Releases a pulse of fire around you.'),
  chain:label('Б’є струмом і перескакує на сусідні цілі.','Arcs from one enemy to the next.'),
  ruby:label('+23% до сили всієї зброї.','+23% damage to all weapons.'),
  boots:label('Швидкість бігу зростає на 14% від базової.','Gain 14% of base speed.'),
  magnet:label('Збирай кристали з більшої відстані.','Collect crystals from farther away.'),
  sand:label('На 16% швидше спрацьовує вся зброя.','All weapons attack 16% faster.'),
  life:label('+25 до межі здоров’я. Відновлює 45.','Gain 25 max health and heal 45.'),
  shield:label('Блокує одне влучання, потім заряджається.','Blocks one hit, then recharges.'),
  meteor:label('Б’є по найближчій цілі й ворогах поруч. Земля горить 2 с.','Hits the nearest foe and those nearby. The ground burns for 2s.'),
  frostRay:label('Пробиває всіх ворогів на лінії пострілу.','Pierces all enemies in a straight line.'),
  fan:label('Метай віяло ножів крізь стрій ворогів.','Fan out knives that pierce enemy lines.'),
  quake:label('Удар молота розколює землю й відкидає ворогів.','A hammer cracks the ground and knocks foes back.'),
  vine:label('Шипи обплутують ворогів навколо цілі.','Thorns root enemies around the target.'),
  sun:label('Підпалює ворогів у кільці на середній відстані.','Burns enemies in a ring at medium range.'),
  void:label('Стягує ворогів до центру вихору.','Pulls enemies into a vortex.'),
  spirit:label('Перескакує між слабкими цілями. За вбивство відновлює 1 здоров’я.','Leaps between weak foes. Heals 1 HP on a kill.'),
  tide:label('Широка хвиля б’є й сповільнює ворогів попереду.','A broad wave damages and slows foes ahead.'),
  prism:label('Промінь заломлюється в цілі й розлітається віялом.','A beam splits into a fan of rays on impact.'),
  bell:label('Звукова хвиля б’є навколо й гасить ворожі кулі.','A sonic pulse hits nearby foes and clears enemy orbs.'),
  raven:label('Мітить сильних ворогів. Вони отримують на 30% більше шкоди на 2 с.','Marks tough foes for 2s. They take 30% more damage.'),
  lotus:label('Пелюстки ріжуть по колу. Впритул удар сильніший.','Petals slash in a circle. Stronger at close range.'),
  comet:label('Зорі падають на кількох ворогів одночасно.','Stars fall on several different foes at once.'),
  scythe:label('Удар по дузі добиває ослаблених рядових ворогів.','A sweeping cut executes weakened regular foes.'),
  swarm:label('Рій жалить одну ціль. Сила кожного укусу зростає.','Bees sting one foe with increasing force.'),
  hunter:label('+12% шкоди вартовим і босам.','Deal 12% more damage to wardens and bosses.'),
  armor:label('Отримуй на 1 менше шкоди від кожного удару.','Take 1 less damage per hit.'),
  regen:label('Відновлюй ще 1 здоров’я кожні 5 секунд.','Recover 1 more health every 5 seconds.'),
  haste:label('Ривок заряджається на 0,5 с швидше.','Dash recharges 0.5 seconds faster.'),
  sniper:label('Віддаляє камеру. +5% до ширини огляду за ранг.','Zooms out. +5% view width per rank.'),
  frost:label('Сповільни всіх ворогів, крім босів, на 5 секунд.','Slow all enemies except bosses for 5 seconds.'),
  blaze:label('Віднови ривок і зроби 6 вогняних залпів.','Refresh your dash and fire six burning volleys.'),
  heal:label('Повністю відновлює здоров’я.','Fully restores health.'),
  storm:label('Спали ворогів одним потужним спалахом.','Scorch enemies with a powerful pulse.'),
  vacuum:label('Притягни всі кристали.','Draw in all crystals.')
};
export function weaponIcon(id){
  if(id==='sniper') return icon(sniperArt,0);
  if(id in wildIndex) return icon(wild,wildIndex[id]);
  if(id in arsenalIndex) return icon(arsenal,arsenalIndex[id]);
  return id in runeIndex ? icon(runeArt,runeIndex[id]) : icon(icons,iconIndex[id]);
}

export const controls=[
  {label:label('Рух','Move'),example:[guideDiagram(backdrop+stamp(actors.icon(2),113,34,67)+joystick),
    label('Притисни палець і веди в бік руху. Герой атакує сам.','Hold and drag to move. Your hero attacks automatically.')],
    rows:[
      [actionIcons.tap,label('Біг','Run'),label('Джойстик з’явиться під пальцем. Відпусти, щоб зупинитися. На клавіатурі працюють WASD і стрілки.','The joystick appears under your finger. Release to stop. On a keyboard, use WASD or the arrow keys.')],
      [icon(landmarks,1),label('Перешкоди','Obstacles'),label('Оминай стіни, скелі й зарості. Вони зупиняють навіть ривок. Вороги шукають прохід, а стріли й магія долають перешкоди.','Go around walls, rocks and thickets. They stop even a dash. Enemies look for a path, while bolts and magic pass through.')],
      [dashIcon,dashName,label('Натисни стрілки праворуч або пробіл. Однією рукою відпусти джойстик під час бігу й одразу торкнися того ж місця. Ривок діє в напрямку бігу. Базова перезарядка — 5 секунд.','Tap the chevrons on the right or press Space. With one hand, release the stick while running and immediately tap the same spot. Dash in your running direction. Base recharge is 5 seconds.')],
      [icon(icons,2),label('Вогняна відповідь','Fire counter'),label('Під час ривка тебе не можна поранити. Проскочи крізь ворога чи його атаку, щоб випустити вогняні стріли по колу.','You are invulnerable during a dash. Pass through an enemy or an attack to fire a ring of blazing bolts.')],
      [icon(icons,10),label('Кристали досвіду','Experience crystals'),label('Збирай кристали з ворогів. Фіолетові й золоті дають більше досвіду за блакитні. За кожну повну шкалу обери підсилення. Залишок досвіду переходить на наступний рівень.','Collect crystals from enemies. Purple and gold give more XP than blue. Pick an upgrade each time the bar fills. Extra XP carries over to the next level.')],
      [icon(foes,1),label('Прорив','Break through'),label('Веди орду по дузі та уникай зіткнень. Вовк завмирає перед ривком уздовж червоної лінії.','Lead the horde in a curve and avoid contact. Wolves stop before lunging along a red line.')]
    ]},
  {label:label('Зброя','Weapons'),example:[guideDiagram(backdrop+stamp(arsenal.icon(0),40,38,61)+stamp(arsenal.icon(5),116,38,61)),
    label('Герой починає з однією зброєю I рангу. Обирай її знову, щоб досягти V рангу.','Start with one rank I weapon. Pick it again to work up to rank V.')],
    rows:weapons.map(id=>[weaponIcon(id),names[id],info[id]])},
  {label:label('Предмети','Items'),example:[guideDiagram(backdrop+stamp(icons.icon(4),40,38,61)+stamp(icons.icon(5),116,38,61)),
    label('Предмети діють постійно. Як і зброя, кожен має п’ять рангів.','Items grant passive bonuses. Like weapons, each has five ranks.')],
    rows:passives.map(id=>[weaponIcon(id),names[id],info[id]])},
  {label:label('Еволюція','Evolution'),example:[guideDiagram(backdrop+stamp(icons.icon(0),25,38,40)+
    '<path d="M49 38h14M56 31v14m58-7h18l-7-7m7 7-7 7" stroke="#ffdb99" stroke-width="4" fill="none"/>'+
    stamp(icons.icon(3),88,38,40)+'<path d="m145 20 4 13 9 5-9 5-4 13-4-13-9-5 9-5Z" fill="#eca7ff"/>'),
    label('Арбалет V + Блискавка V = Спис грому','Crossbow V + Lightning V = Lance of Thunder')],rows:[
    [icon(icons,4),label('Збери пару','Build a pair'),label('Доведи дві різні навички до V рангу. Підійдуть два види зброї, зброя й предмет або два предмети.','Raise two different skills to rank V. Pair two weapons, a weapon and an item, or two items.')],
    [icon(foes,5),label('Лише зі скрині','Chests only'),label('Коли пара готова, кожен вибір у скрині дає 55% шансу побачити картку еволюції. За підвищення рівня героя вона не випадає.','Once a pair is ready, each chest pick has a 55% chance to offer an evolution card. Leveling up your hero never grants one.')],
    [actionIcons.tap,label('Обери картку','Choose the card'),label('Перевір обидва значки й обери картку еволюції, щоб об’єднати навички. Кожну можна використати лише в одній парі.','Check both icons and pick the evolution card to combine the skills. Each skill can join just one pair.')],
    [icon(icons,3),label('Спільна атака','Combined attack'),label('Обидві навички зберігають свою дію. Коли поруч є вороги, пара додатково атакує кожні 3 секунди.','Both skills keep their effects. With enemies nearby, the pair adds a combined attack every 3 seconds.')]
  ]},
  {label:label('Здобич','Loot'),example:[guideDiagram(backdrop+stamp(night.icon(0),37,48,52)+
    stamp(foes.icon(5),37,15,27)+'<path d="M72 39h22l-8-8m8 8-8 8" fill="none" stroke="#ffdb99" stroke-width="4"/>'+stamp(foes.icon(5),126,38,55)),
    label('Значок над ворогом гарантує цю нагороду.','An icon above a foe guarantees that drop.')],rows:[
    [icon(foes,5),label('Скрині','Chests'),label('На мапі заховано від 1 до 4 скринь. Їх можна відкрити лише раз. Золотий покажчик веде до найближчої. Додаткові скрині й святині випадають з ворогів.','Each map has 1 to 4 hidden chests. You can open each only once. Follow the gold pointer to the nearest one. Enemies can drop more chests and shrines.')],
    [icon(foes,6),label('Святині','Shrines'),label('Зелений покажчик веде до святині. Вона лікує на 35 і притягує всі кристали.','Follow the green pointer to a shrine. It heals 35 and draws in every crystal.')],
    [icon(wardens,3),label('Суперскриня','Super chest'),label('Звичайна скриня дає один вибір, рідкісна — два. Шанс отримати суперскриню з трьома виборами становить 8%. Якщо є місце, вона одразу дасть і доступну реліквію.','Common chests give one pick and rare ones give two. Each chest has an 8% chance to be a super chest with three picks. If you have room, you also get an available relic automatically.')],
    [icon(icons,4),label('Три картки','Three choices'),label('Картки випадкові. Вивчені навички трапляються частіше, доки не досягнуть V рангу.','Cards are random. Skills you know appear more often until they reach rank V.')],
    [icon(relicArt,0),label('Реліквії','Relics'),label('Виконуй завдання колекції. Шукай відкриті реліквії за фіолетовим покажчиком або біля переможених мінібосів. Пробіжи по знахідці, щоб отримати її силу. До двох за забіг.','Complete collection challenges. Follow the purple pointer or defeat minibosses to find unlocked relics. Run over a relic to gain its power. Keep up to two per run.')],
    [actionIcons.hint,'Підказка',label('Зупиняє час і показує шлях до здобичі. Торкнися поля, щоб продовжити.','Stops time and marks the way to loot. Touch the field to continue.')]
  ]},
  {label:label('Ніч','Night'),rows:[
    ['<svg aria-hidden="true" viewBox="0 0 100 100" width="38" height="38">'+portraits.dancer+'</svg>',label('Герої кампанії','Campaign heroes'),label('У кампанії чергуються двоє останніх відкритих героїв. Новий герой замінює першого в черзі. У вільному забігу можна обрати будь-кого з відкритих героїв.','The two most recently unlocked heroes take turns in the campaign. Each new hero replaces the first in the queue. All unlocked heroes stay available in free runs.')],
    [icon(icons,9),label('Рекордна гра','Record run'),label('Набирай очки за перемоги над ворогами. Боси приходять кожні 10 хвилин. Після бою з босом продовжуй забіг з усіма здібностями. Рекорд зберігається окремо від вільного забігу.','Earn points by defeating foes. A boss arrives every 10 minutes. Keep all your skills and continue after each boss. Your best score is separate from free runs.')],
    [icon(night,4),label('Вільний забіг','Free run'),label('Грай до поразки. Боси приходять кожні 10 хвилин. Після перемоги над босом забери скриню й продовжуй бій.','Survive as long as you can. A boss arrives every 10 minutes. Defeat it, collect the chest and keep fighting.')],
    [icon(night,1),label('Хвилі','Waves'),label('Після першої хвилі вороги прискорюються. Частина зграї забігає наперед. Змінюй напрямок, щоб вирватися з оточення.','After the first wave, enemies speed up and some cut across your path. Change direction to escape the pack.')],
    [icon(foes,0),label('Наліт кажанів','Bat flyby'),label('Стеж за зграєю. Прослизни між кажанами або збий одного в польоті, щоб звільнити прохід.','Watch the flock. Slip between the bats or shoot one down to open a gap.')],
    [icon(night,2),label('Пастки й залпи','Traps and volleys'),label('Павуки ставлять пастки попереду. Лучники й відьми ціляться на випередження. Здолай ворога до удару, щоб зірвати атаку. Від випущених снарядів ухиляйся.','Spiders set traps ahead. Archers and witches lead their shots. Defeat the attacker to interrupt a wind-up. Dodge shots already in flight.')],
    [icon(night,3),label('Броньований вепр','Armored boar'),label('Зійди з червоної смуги. У кінці ривка вепр б’є по площі.','Step out of the red stripe. A boar slams the ground at the end of its charge.')],
    [icon(wardens,0),label('Вартові жарини','Ember wardens'),label('На парних хвилях виходить мінібос із короною. З нього може випасти реліквія. Підбери жарину за 8 секунд, щоб відновити ривок і випустити 6 залпів по колу.','A crowned miniboss arrives on even waves and can drop a relic. Grab the ember within 8 seconds to recharge your dash and fire six circular volleys.')],
    [icon(wardens,1),label('Жнець','Reaper'),label('Вийди зі смуги ривка й омини вибух у кінці його шляху.','Dodge the charge lane and the blast at the end of it.')],
    [icon(wardens,2),label('Оракул','Oracle'),label('Прослизни між трьома кулями й залиши позначене коло.','Slip between the three orbs and leave the marked circle.')],
    [icon(foes,4),label('Боси кампанії','Campaign bosses'),label('Бос приходить через 30 с на першому рівні й через хвилину на другому. Далі час поступово зростає. Після втрати третини здоров’я бос ненадовго отримує щит.','The boss arrives after 30 seconds on stage one and a minute on stage two. Later stages last longer. The boss shields briefly after losing each third of its health.')],
    [actionIcons.stars,'Три зірки',label('Не перевищ ліміт влучань по тобі та підказок. Щит блокує влучання.','Stay within the limit of hits taken plus hints. A shield blocks a hit.')]
  ]},
  {label:label('Біоми','Biomes'),example:[guideDiagram(backdrop+stamp(bestiary.icon(7),34,45,46)+stamp(bestiary.icon(10),112,38,73)),
    label('Кожен біом має свого ворога й боса. На Рифі це краб і Кракен.','Each biome has a local foe and boss. On the Reef, look out for crabs and the Kraken.')],rows:[
    [icon(foes,4),label('Праліс · Лісовий демон','Wildwood · Forest demon'),label('Лісовик ставить пастку під ногами. Демон цілиться ще й попереду тебе. Побачиш кола — звертай.','Sprigs set traps underfoot. The demon aims ahead as well. Turn when the circles appear.')],
    [icon(night,6),label('Руїни · Прадавній велет','Ruins · Ancient colossus'),label('Ідол стріляє в чотири боки. Від ланцюжка коренів велета відступай убік.','Idols shoot in four directions. Sidestep the colossus’s line of roots.')],
    [icon(night,5),label('Льодовик · Крижаний ліч','Glacier · Frost lich'),label('Крижаний дух стріляє двічі. Ліч зміщує другий залп, тож перейди в сусідній просвіт.','Wisps fire twice. The lich shifts its second volley, so step into the next gap.')],
    [icon(night,7),label('Вулкан · Вогняний кат','Volcano · Blazing executioner'),label('Бісеня залишає вибух за кулею. Оминай і червону смугу ката, і місце удару його сокири.','An explosion follows the imp’s fireball. Avoid both the executioner’s charge and the axe strike at its end.')],
    [icon(night,4),label('Болото · Павуча королева','Marsh · Spider queen'),label('Зійди з місця, куди стрибне ропуха. Заведи павуків за собою й поверни після появи кіл.','Move away from the toad’s landing spot. Lead the spiders away and turn when the circles appear.')],
    [icon(bestiary,8),label('Склеп · Мертвий король','Crypt · Undead king'),label('Тіні стріляють з обох боків. Між перехресними залпами короля рушай навскіс.','Shades fire from both sides. Move diagonally between the king’s crossing volleys.')],
    [icon(bestiary,9),label('Дюни · Золотий скорпіон','Dunes · Golden scorpion'),label('Скарабей лишає міну там, звідки рушив. Оминай дугу хвоста та постріли клешень скорпіона.','Scarabs leave mines where they start charging. Dodge the tail’s arc and the scorpion’s pincer barrage.')],
    [icon(bestiary,10),label('Риф · Кракен','Reef · Kraken'),label('Краб б’є з обох боків. Проскочи між щупальцями Кракена, доки не вибухнув центр кільця.','Crabs strike on both sides. Slip between the Kraken’s tentacles before the center explodes.')]
  ]}
];

const rank=['','I','II','III','IV','V'];
// A pair has the same name and effects regardless of acquisition order.
// Each part supplies a noun, a suffix and the effect it adds to the cast.
const parts={
  bolt:[label('Спис','Lance'),null,label('Пробиває стрій.','Pierces a line of foes.')],
  sickle:[label('Серп','Sickle'),label('жнив','of Harvest'),label('Ріже півколом.','Slashes a wide arc.')],
  nova:[label('Вінець','Crown'),label('світанку','of Dawn'),label('Б’є по колу.','Hits all around you.')],
  chain:[label('Жезл','Rod'),label('грому','of Thunder'),label('Б’є по 5 цілях.','Strikes 5 targets.')],
  meteor:[label('Молот','Hammer'),label('комети','of the Comet'),label('Підпалює землю на 2 с.','Ignites the ground for 2s.')],
  frostRay:[label('Призма','Prism'),label('зими','of Winter'),label('4 промені сповільнюють ворогів.','4 rays slow foes.')],
  fan:[label('Віяло','Fan'),label('клинків','of Blades'),label('Випускає 13 ножів.','Throws 13 knives.')],
  quake:[label('Таран','Ram'),label('розлому','of Rupture'),label('Відкидає ворогів.','Knocks foes back.')],
  vine:[label('Батіг','Whip'),label('терну','of Thorns'),label('Сковує ворогів.','Roots foes.')],
  sun:[label('Диск','Disc'),label('сонця','of the Sun'),label('Підпалює на 1 с.','Burns for 1s.')],
  void:[label('Вир','Vortex'),label('безодні','of the Abyss'),label('Стягує ворогів.','Pulls foes in.')],
  spirit:[label('Дух','Spirit'),label('лисиці','of the Fox'),label('За вбивство лікує на 2.','Heals 2 HP on a kill.')],
  tide:[label('Вал','Surge'),label('припливу','of Tides'),label('Хвиля сповільнює ворогів.','A wave slows foes.')],
  prism:[label('Кристал','Crystal'),label('веселки','of Rainbows'),label('Розщеплює промінь.','Splits a beam.')],
  bell:[label('Передзвін','Chime'),label('відлуння','of Echoes'),label('Гасить ворожі кулі.','Clears enemy orbs.')],
  raven:[label('Пазур','Talon'),label('крука','of the Raven'),label('Мітить сильні цілі.','Marks tough foes.')],
  lotus:[label('Цвіт','Bloom'),label('лотоса','of the Lotus'),label('Б’є сильніше впритул.','Hits harder up close.')],
  comet:[label('Дощ','Rain'),label('зірок','of Stars'),label('Зорі б’ють кілька цілей.','Stars hit several targets.')],
  scythe:[label('Коса','Scythe'),label('сутінків','of Dusk'),label('Добиває слабких ворогів.','Executes weak foes.')],
  swarm:[label('Рій','Swarm'),label('рою','of the Swarm'),label('Рій жалить одну ціль.','Bees sting one foe.')],
  ruby:[label('Спалах','Flare'),label('рубіна','of the Ruby'),label('Вибух підпалює на 1 с.','A blast burns foes for 1s.')],
  boots:[label('Вихор','Gale'),label('вітру','of Wind'),label('Вітер відкидає ворогів.','Wind pushes foes back.')],
  magnet:[label('Магніт','Magnet'),label('тяжіння','of Gravity'),label('Притягує ворогів.','Draws foes in.')],
  sand:[label('Пісок','Sand'),label('часу','of Time'),label('Сповільнює на 1 с.','Slows foes for 1s.')],
  hunter:[label('Мітка','Mark'),label('мисливця','of the Hunter'),label('Мітка дає +30% шкоди на 2 с.','Marked foes take +30% damage for 2s.')],
  armor:[label('Панцир','Shell'),label('сталі','of Steel'),label('Б’є уламками по колу.','Shards hit all around you.')],
  life:[label('Еліксир','Elixir'),label('життя','of Life'),label('За вбивство лікує на 3.','Heals 3 HP on a kill.')],
  shield:[label('Щит','Shield'),label('захисту','of Warding'),label('Хвиля гасить кулі.','A pulse clears orbs.')],
  regen:[label('Чаша','Chalice'),label('зцілення','of Healing'),label('За влучання лікує на 1.','Heals 1 HP on a hit.')],
  haste:[label('Перо','Feather'),label('стрімкості','of Haste'),label('Скорочує перезарядку ривка на 0,5 с.','Cuts dash cooldown by 0.5s.')],
  sniper:[null,label('снайпера','of the Sniper'),label('Б’є найдальшу ціль у межах досяжності.','Hits the farthest foe in range.')]
};
export function fusionText(id,t){
  const group=recipes.get(id),[a,b]=group;
  const ingredients=group.map(key=>t(names[key])+'\u00a0'+rank[maxRank]).join(' + ');
  const pair=t(parts[a][0])+' '+t(parts[b][1]);
  return {name:pair,effect:t(parts[a][2])+' '+t(parts[b][2]),ingredients};
}
const evolution=label('Еволюція','Evolution');
const partnerNeeded=label('Для пари потрібна ще одна навичка V рангу.','A pair needs a second rank V skill.');
const pairReady=label('Пара V + V дає шанс на еволюцію в скрині.','A V + V pair can evolve through a chest card.');
const upgrade=label('Рівень {n} · Обери підсилення','Level {n} · Choose a power');
const queued=label('У черзі · {n}','Queued · {n}');
const treasure=[null,label('Скриня','Chest'),label('Рідкісна скриня','Rare chest'),label('Суперскриня','Super chest')];
const element=(root,tag,attrs={})=>root.appendChild(Object.assign(document.createElement(tag),attrs));
export function dashButton(canvas,t,trigger){
  const button=element(canvas.parentElement,'button',{id:'ember-dash',type:'button'});
  button.innerHTML=dashIcon;
  const count=element(button,'span');
  button.onpointerdown=e=>{
    if(e.button!==0) return;
    e.preventDefault();
    trigger();
  };
  button.onclick=e=>{if(!e.detail) trigger();};
  let last;
  return (visible,seconds,language)=>{
    if(button.hidden===visible) button.hidden=!visible;
    if(!visible || last===language+seconds) return;
    last=language+seconds;
    button.dataset.ready=String(seconds===0);
    button.disabled=seconds>0;
    count.textContent=seconds ? String(seconds) : '';
    button.setAttribute('aria-label',t(seconds ? recharging : dashName,{n:seconds}));
  };
}
function cardIcon(image,id){
  image.classList.toggle('sniper-art',id==='sniper');
  const rune=id in runeIndex,extra=id in arsenalIndex,rare=id in wildIndex;
  const index=rare?wildIndex[id]:extra?arsenalIndex[id]:rune?runeIndex[id]:iconIndex[id];
  const cols=rune||extra?3:4,rows=rune||extra||rare?2:3;
  image.classList.toggle('arsenal-art',extra);
  image.classList.toggle('rune-art',rune);
  image.classList.toggle('wild-art',rare);
  image.style.backgroundPosition=id==='sniper'?'center':(index%cols*100/(cols-1))+'% '+Math.floor(index/cols)*100/(rows-1)+'%';
}
export function choices(canvas,t,choose){
  const pane=element(canvas.parentElement,'section',{id:'ember-pane',hidden:true});
  const header=element(pane,'header');
  const chest=element(header,'i',{className:'ember-treasure'});
  chest.setAttribute('aria-hidden','true');
  const heading=element(header,'div');
  const title=element(heading,'h2',{id:'ember-title'});
  const bonus=element(heading,'small',{className:'ember-bonus'});
  const count=element(header,'b');
  pane.setAttribute('aria-labelledby',title.id);
  const list=element(pane,'div');
  // Prevent the touch that earned an upgrade from accepting a card on release.
  let pressed;
  list.onpointerdown=e=>{
    if(e.button!==0) return;
    pressed={button:e.target.closest('button'),id:e.pointerId,x:e.clientX,y:e.clientY};
  };
  list.onpointercancel=e=>{if(pressed?.id===e.pointerId) pressed=null;};
  // WebView can suppress click for either finger when touches overlap.
  // Resolve touch taps on release. Clearing pressed also ignores a later
  // compatibility click if a bonus draft has already reused the button.
  list.onpointerup=e=>{
    if(e.pointerType==='mouse' || pressed?.id!==e.pointerId) return;
    const {button,x,y}=pressed;
    pressed=null;
    if(button && Math.hypot(x-e.clientX,y-e.clientY)<15) button.click();
  };
  const rows=[0,1,2].map(i=>{
    const item=element(list,'button',{type:'button',id:'ember-choice-'+i});
    const image=element(item,'span',{className:'ember-art'});
    const inset=element(image,'span',{className:'ember-art'});
    const words=element(item,'span');
    const badge=element(words,'span',{className:'ember-fusion'});
    const name=element(words,'strong'),desc=element(words,'small'),note=element(words,'em');
    item.onclick=event=>{
      const accept=!event.detail || pressed?.button===item;
      pressed=null;
      if(accept) choose(i);
    };
    return {item,image,inset,badge,name,desc,note};
  });
  let lastOffer;
  return (s,enabled)=>{
    pane.hidden=!s.offer.length;
    pressed=null;
    if(pane.hidden) return;
    const tier=s.chestSize;
    pane.dataset.tier=String(tier);
    chest.hidden=!tier;
    const waiting=s.pendingLevels+s.banked;
    count.hidden=tier<2 && !waiting;
    count.textContent=tier>1 ? (tier-s.chestLeft+1)+' / '+tier : t(queued,{n:waiting});
    title.textContent=t(tier?treasure[tier]:upgrade,{n:s.level-s.pendingLevels});
    bonus.hidden=!s.chestRelic;
    bonus.textContent=s.chestRelic ? '+ '+t(relics[s.chestRelic][0]) : '';
    if(s.offer!==lastOffer){
      pane.scrollTop=0;
      pane.classList.toggle('ember-redeal');
      lastOffer=s.offer;
    }
    const hasPartner=unfused(s).length>0;
    rows.forEach(({item,image,inset,badge,name,desc,note},i)=>{
      item.disabled=!enabled;
      const id=s.offer[i],ingredients=recipes.get(id);
      item.dataset.fusion=item.dataset.evolution=String(!!ingredients);
      badge.hidden=!ingredients;
      inset.hidden=!ingredients;
      cardIcon(image,ingredients?.[0]??id);
      if(ingredients){
        const text=fusionText(id,t);
        cardIcon(inset,ingredients[1]);
        badge.textContent=t(evolution);
        name.textContent=text.name;
        desc.textContent=text.effect;
        note.hidden=false;
        note.textContent=text.ingredients;
      }else{
        name.textContent=(t(names[id])+' '+(rank[s.skills[id]+1] ?? '')).trim();
        desc.textContent=t(info[id]);
        note.hidden=s.skills[id]!==maxRank-1;
        note.textContent=t(hasPartner?pairReady:partnerNeeded);
      }
    });
  };
}
