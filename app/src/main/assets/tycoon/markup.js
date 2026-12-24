import {controlGuide,guideDiagram} from '../shared/control-guide.js';
import {tr} from './catalog.js';

const drawings = {
  desk:'<path fill="#cb916d" d="M4 10h3v11H4zm13 0h3v11h-3Z"/><path fill="#ffcf77" d="M2 6h20v5H2z"/><path fill="#edaf67" d="M11 11h6v5h-6Z"/>',
  depot:'<path fill="#edaf67" d="M2 7 12 2l10 5v12l-10 4-10-4Z"/><path fill="#ffe296" d="M2 7 12 2l10 5-10 5Z"/><path d="M12 12v11M7 5l10 5v5"/>',
  truck:'<path fill="#70d7ef" d="M2 4h12v13H2z"/><path fill="#ffcf78" d="M14 8h5l4 5v4h-9Z"/><circle fill="#fff" cx="6" cy="18" r="3"/><circle fill="#fff" cx="18" cy="18" r="3"/>',
  edit:'<path fill="#ffca65" d="m3 16 13-13q2-2 5 1t0 5L8 21l-6 1Z"/><path d="m14 5 5 5M3 16l5 5M6 14l5 5"/>',
  company:'<path fill="#a58af9" d="M3 21V7h7v14M9 21V2h12v19Z"/><path stroke="#fff8ce" d="M13 6h.5m3.5 0h.5M13 10h.5m3.5 0h.5M13 14h.5m3.5 0h.5"/><path fill="#ffcc75" d="M13 21v-4h4v4Zm-12 0h22"/>',
  science:'<path fill="#eefcff" d="M9 3v6L3 18q-2 4 3 4h12q5 0 3-4l-6-9V3M8 2h8"/><path fill="#65dbdb" d="M6 14q4-3 12 0l3 4q2 4-3 4H6q-5 0-3-4Z"/><path stroke="white" d="M9 17h.5m4 2h.5"/>',
  back:'<path d="M21 12H4m7-7-7 7 7 7"/>',
  next:'<path d="m9 5 7 7-7 7"/>',
  help:'<circle cx="12" cy="12" r="10" fill="#fff9e8"/><path d="M9 9a3 3 0 1 1 4 2.8q-1 .4-1 2m0 3v.2"/>',
  gear:'<path d="M3 8h18M3 16h18"/><circle fill="#53d5cb" cx="8" cy="8" r="3"/><circle fill="#ffb65a" cx="16" cy="16" r="3"/>',
  coin:'<circle cx="12" cy="12" r="10" fill="#ffb427" stroke="#a25117"/><circle cx="12" cy="12" r="7" fill="#ffe167" stroke="#fff3ab"/><path fill="#ef9222" stroke="#ef9222" d="m12 7 3 5-3 5-3-5Z"/>',
  fans:'<path fill="#ff7990" stroke="#9c3654" d="M12 21 3 12C-2 5 7 0 12 7 17 0 26 5 21 12Z"/><path stroke="white" d="M5 9q0-2 2-2"/>',
  room:'<path fill="#ffcf77" d="M4 10v11h16V10L12 3Z"/><path fill="#ff8066" d="M1 10 12 1l11 9-2 3-9-7-9 7Z"/><path fill="#59cfc7" d="M9 21v-8h6v8Z"/>',
  city:'<path fill="#7edcaa" d="m2 6 7-3 6 3 7-3v15l-7 3-6-3-7 3Z"/><path fill="#ffe18b" d="M9 3v15l6 3V6Z"/><path fill="#ff8562" d="M18 14s-5-5-5-8a5 5 0 0 1 10 0c0 3-5 8-5 8Z"/><circle cx="18" cy="6" r="1" fill="white"/>',
  project:'<path fill="#54dcd5" d="M8 6h8q4 0 5 5l2 7c0 4-4 4-7-1H8c-3 5-7 5-7 1l2-7q1-5 5-5Z"/><path d="M5 12h5m-2.5-2.5v5M15 13h.1m3-2h.1"/>',
  team:'<circle fill="#ffbc60" cx="16" cy="8" r="5"/><path fill="#aa8eeb" d="M9 20v-1a7 7 0 0 1 14 0v1Z"/><circle fill="#ffe0a9" cx="8" cy="9" r="5"/><path fill="#57ded0" d="M1 22v-2a7 7 0 0 1 14 0v2Z"/>',
  journal:'<path fill="#b699f4" d="M4 4q0-2 3-2h13v20H6q-2 0-2-2Z"/><path fill="#fff5c0" d="M20 17H6a2.5 2.5 0 0 0 0 5h14Z"/><path fill="#ffdc63" d="m12 5 1.5 3 3.5.5-2.5 2 .6 3.5-3.1-1.5L9 14l.6-3.5L7 8.5l3.5-.5Z"/>',
  star:'<path fill="#ffcb45" d="m12 1 3.5 7 7.5 1-5.5 5.5L19 22l-7-3.5L5 22l1.5-7.5L1 9l7.5-1Z"/>',
  post:'<rect x="2" y="5" width="20" height="15" rx="3" fill="#ffe292"/><path d="m3 7 9 7 9-7"/>',
  software:'<path fill="#be9cfe" d="M3 2h15l3 3v17H3Z"/><path fill="#fff9ed" d="M7 2h9v6H7Zm0 11h10v9H7Z"/>',
  hardware:'<rect x="2" y="3" width="20" height="15" rx="2" fill="#69dbfb"/><path d="M12 18v3m-5 0h10m-8-9 3-4 3 4"/>',
  tap:'<path d="M7 11a5 5 0 1 1 7-5"/><path fill="#ffcf9a" d="M9 15V7a2 2 0 0 1 4 0v4q9 0 8 5l-2 6H9l-6-7q-1-4 3-2Z"/>'
};

export const icon = key => '<svg aria-hidden="true" class="ty-icon" viewBox="0 0 24 24" stroke="#423153" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" fill="none">'+drawings[key]+'</svg>';
export const nav = {room:'Студія|Studio',city:'Мапа|Map',project:'Проєкт|Project',team:'Команда|Team',journal:'Щоденник|Journal'};
export const button = (action,body,css='',attrs='') => '<button type="button" data-act="'+action+'" class="'+css+'" '+attrs+'>'+body+'</button>';

const steps=keys=>guideDiagram(keys.map((key,i)=>`
  <g transform="translate(${6+i*55} 19) scale(1.56)" stroke="#423153" stroke-width="1.6" stroke-linejoin="round" fill="none">${drawings[key]}</g>
  ${i<2?'<path d="m'+(48+55*i)+' 32 5 6-5 6" stroke="#655585" fill="none" stroke-width="3"/>':''}`).join(''));
export const markup = {
  controls() {
    return controlGuide([
      {label:tr('Старт|Start'),example:[steps(['city','hardware','room']),tr('Відкрий «Техніка» на мапі. Купи стіл за 30 і ноутбук за 50 монет.|Open Hardware on the map. Buy a desk for 30 and a laptop for 50 coins.')],
       rows:[
        [icon('software'),tr('Софт|Software'),tr('Далі купи Pixel Kit. Нова техніка потрібна для кожної наступної програми.|Buy Pixel Kit next. Each software upgrade needs better hardware.')],
        [icon('journal'),tr('Сценки|Scenes'),tr('Грай за підказками розділу. Переглядай минулі сценки у щоденнику.|Follow the chapter goals. Replay scenes in the journal.')],
        [icon('edit'),tr('Редагувати кімнату|Edit room'),tr('Після встановлення Pixel Kit торкнися кімнати або натисни олівець під нею. Найми вантажників. Перетягни предмет або вибери стрілками й торкнися підлоги. Збереження коштує 25 монет.|After installing Pixel Kit, tap the room or use the pencil below it. Hire movers. Drag an item or select it with the arrows and tap the floor. Saving costs 25 coins.')]
       ]},
      {label:tr('Ігри|Games'),rows:[
        [icon('project'),tr('Задум|Concept'),tr('Обери жанр, тему і розмір. Модний жанр додає 25 % до продажів. Нові поєднання покращують оцінку.|Pick a genre, theme and size. Trending games sell 25% more. Fresh pairings improve reviews.')],
        [icon('tap'),tr('Розробка|Development'),tr('Торкайся коду, потім підбирай колір за зразком і лови червоних жуків. Точність впливає на оцінку.|Tap the code symbol, match the color sample, then catch red bugs. Accuracy affects reviews.')],
        [icon('star'),tr('Прем’єра|Launch'),tr('Виріши, куди вкласти час, і випусти гру після тестування. Фани збільшують дохід наступних ігор.|Choose where to spend time and publish after testing. Fans boost future earnings.')]
      ]},
      {label:tr('Місто|Town'),rows:[
        [icon('room'),tr('Офіси|Offices'),tr('Вантажники перевозять столи й ПК команди. Декор можна забрати зі старої кімнати через склад.|Movers relocate the team’s desks and computers. Use storage to collect décor from earlier rooms.')],
        [icon('team'),tr('Кав’ярня|Café'),tr('Наймай звірів і навчай їх. Вони працюють самі, поки відкрито студію. Один такт триває дві секунди.|Recruit and train animals. They work while the studio is open. One tick lasts two seconds.')],
        [icon('depot'),tr('Склад|Storage'),tr('Купи склад на 10 місць. У «Купити» вибери кількість і куди відправити техніку чи декор. Ліміти вказано для кожної кімнати.|Buy 10 storage slots. Under Shop choose a quantity and destination. Each room shows its own limits.')],
        [icon('truck'),tr('Перевезення|Moving'),tr('Склад → Кімната → На склад. Потім в «Адресах» вибери кімнату й натисни «Сюди». Найм коштує 180 монет, кожен рейс — 15 за річ.|Storage → Room → Store. Choose a destination in Locations, then tap Deliver. Movers cost 180 coins to hire plus 15 per item each way.')],
        [icon('post'),tr('Пошта|Post office'),tr('Бери замовлення й збирай дохід за останні 8 годин. Монети за перемоги в інших іграх надходять автоматично.|Take jobs and collect up to 8 hours of royalties. Coins from wins in other games are credited automatically.')]
      ]},
      {label:tr('Філії|Branches'),example:[steps(['desk','hardware','team']),tr('Обери поверх стрілками. Купи стіл, додай ПК й найми працівника.|Pick a floor with the arrows. Buy a desk, install a PC and hire a worker.')],rows:[
        [icon('room'),tr('Студія|Studio'),tr('У «Студії» натисни «Команда й навчання», а потім «Навчити» біля працівника. Філії заробляють паралельно, до 24 годин поза грою.|In Studio, open Team & training and tap Train next to a teammate. Branches keep earning for up to 24 hours offline.')],
        [icon('edit'),tr('Редагувати кімнату|Edit room'),tr('Натисни олівець під кімнатою або торкнися поверху й вибери «Редагувати кімнату». У «Стилі» змінюй усі поверхи філії.|Use the pencil below the room or tap a floor and choose Edit room. Style changes every floor of a branch.')],
        [icon('company'),tr('Нова філія|New branch'),tr('Після прем’єри відкрий «Компанія» → «Нова філія». Торкнися кімнати, щоб керувати поверхом.|After the premiere, open Company → New branch. Tap the room to manage that floor.')],
        [icon('team'),tr('Команда поверху|Floor team'),tr('Розробники дають монети, художники — фанів, дослідники — науку. «Макс.» діє лише на цьому поверсі.|Developers earn coins, artists attract fans and researchers earn research points. Max only fills this floor.')],
        [icon('hardware'),tr('Розвиток|Upgrades'),tr('ПК допомагає одному працівнику, декор — поверху. Мережа підсилює всю філію. За фанів обери один ресурс для додаткового бонусу.|A PC boosts one worker, décor boosts one floor and the network boosts one branch. Spend fans to boost one resource.')],
        [icon('science'),tr('Компанія|Company'),tr('Натисни «Зібрати з усіх». Наука покращує всі філії, а ринки ще й збільшують продажі ігор певного жанру.|Tap Collect all. Research improves all branches. Markets also boost sales for a specific genre.')],
        [icon('post'),tr('Контракти|Contracts'),tr('Забери одну нагороду за раунд. Після цього з’являться три нові цілі.|Claim one reward per round to reveal three new goals.')]
      ]}
    ]);
  }
};
