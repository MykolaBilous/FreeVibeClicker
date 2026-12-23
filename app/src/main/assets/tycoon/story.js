// A chapter starts with a conversation and ends when its goal is met.
// Speaker 0 is Rusty. The last conversation reflects the launch decision.
export const chapters = [
  ['Чистий аркуш|Blank page','hardware',1,[
    [0,'Хочу створювати ігри. А з чого почати? У мене тільки олівець і 120 монет.|I want to make games. Where do I even start? All I have is a pencil and 120 coins.'],
    [0,'От якби можна було залізти на наш старий маяк і знову запалити світло…|What if you could climb our old lighthouse and turn the light back on…'],
    [1,'Ти щойно придумав свою першу гру! А в крамниці за мостом є вживаний ноутбук.|You just dreamed up your first game! The shop across the bridge has a used laptop.'],
    [0,'Стіл за 30, ноутбук за 50… І на програму вистачить! Ходімо!|30 for the desk, 50 for the laptop… That leaves enough for software! Let’s go!']
  ]],
  ['Курсор блимає|Blinking cursor','software',1,[
    [0,'Вмикаю! І як тепер намалювати море?|It’s on! So how do I draw the sea?'],
    [1,'Бачиш крамницю з фіолетовою дискетою? Там є Pixel Kit. Навіть хвилі можна оживити.|See the shop with the purple floppy disk? Pixel Kit can even make the waves move.'],
    [0,'Сорок монет за ціле море? Беру!|Forty coins for a whole ocean? I’m in!']
  ]],
  ['Перший піксель|First pixel','releases',1,[
    [0,'Моя хвиля рухається! Але на цілий маяк підуть роки.|My wave moves! But the whole lighthouse will take years.'],
    [1,'Почни з малої гри. На пошті є замовлення, якщо бракує ідей.|Start with a little game. The post office has jobs if you need ideas.'],
    [0,'Обираю жанр, тему… І можна писати код!|I’ll pick a genre, a theme… and start coding!']
  ]],
  ['Черга на сходах|A line on the stairs','office',1,[
    [2,'Рудику, я грала до ранку! Можна подивитися, де ти працюєш?|Rusty, I played until dawn! Can I see where you work?'],
    [0,'Авжеж. Тільки Тіму доведеться вийти, інакше двері не відчиняться.|Sure. Tim will have to step outside so the door can open.'],
    [2,'Продають стару друкарню. Там і місце є, і видно маяк.|The old print shop is for sale. Plenty of space and a view of the lighthouse.']
  ]],
  ['Другий ключ|A spare key','team',1,[
    [1,'У цегляних стінах така луна. Чуєш? Баг-аг-аг!|Listen to the echo in here. Bug-ug-ug!'],
    [0,'Маю для тебе ключ і пропозицію. Писатимемо код удвох?|I’ve got a key and an offer. Want to write code together?'],
    [1,'Обговорімо за какао в кав’ярні. Я принесу свій ноутбук.|Let’s talk over cocoa at the café. I’ll bring my laptop.']
  ]],
  ['Шум вентилятора|The fan roars','hardware',2,[
    [1,'Зібрав тестове море. Вентилятор зараз злетить разом зі столом.|I built a test ocean. The fan is about to take off with the desk.'],
    [0,'Час на потужніший ПК. Ще кілька продажів, і ми його купимо.|Time for a faster PC. A few more sales and we can afford it.']
  ]],
  ['Гра в тіні|Shadow play','software',2,[
    [0,'Тепер хвиль багато, але всі однакові.|Lots of waves now, but they all look the same.'],
    [2,'У Sprite Lab я намалюю кожну пінку окремо. Дивись, ця схожа на зайця!|In Sprite Lab I can draw each little crest. This one looks like a rabbit!']
  ]],
  ['Пензлі Міри|Mira’s brushes','team',2,[
    [2,'Намалювала триста хвиль. І одну чайку. Вона краде картоплю.|I drew three hundred waves. And one seagull. She steals fries.'],
    [0,'У тебе талант придумувати героїв. Приєднуйся до нас!|You’ve got a gift for characters. Join us!']
  ]],
  ['Таємна листівка|A hidden postcard','releases',3,[
    [2,'У наступній грі я сховаю листівку з маяком. Хто знайде, дізнається про нашу мрію.|I’ll hide a lighthouse postcard in the next game. Whoever finds it will know our dream.'],
    [0,'Три гри на полиці. Колись я навіть першого пікселя боявся.|Three games on the shelf soon. I used to be scared of my first pixel.']
  ]],
  ['Ближче до моря|Closer to the sea','office',2,[
    [5,'Пошта для студії! Діти з гавані знайшли листівку. Вони хочуть почути справжнє море.|Studio mail! The harbor kids found your postcard. They want to hear the real sea.'],
    [0,'З вікна чую лише трамвай. Перевеземо студію на берег?|All I hear is the tram. Shall we move to the shore?']
  ]],
  ['Музика припливу|Song of the tide','team',3,[
    [3,'Плюсь, дзінь, тук! Хвиля, буй і човен. Чуєте ритм?|Splash, ding, knock! Wave, buoy, boat. Hear the beat?'],
    [0,'Джеме, ти записав цілу гавань! Зіграєш для нашої команди?|Jam, you recorded the whole harbor! Will you play for our team?'],
    [3,'Якщо дозволите залишити у приспіві чайку.|If I can keep the seagull in the chorus.']
  ]],
  ['Два вікна|Two windows','hardware',3,[
    [3,'Поки перемикаюся між нотами й грою, човен щоразу врізається в пірс.|Every time I switch between the score and the game, the boat hits the pier.'],
    [1,'Потрібні два монітори. І, мабуть, гальма для човна.|We need two monitors. And maybe brakes for the boat.']
  ]],
  ['Шторм|The storm','software',3,[
    [1,'На другому екрані бачу проблему. Вода протікає просто крізь човен.|I see the problem on screen two. Water is leaking right through the boat.'],
    [0,'Перенесімо гру на Wave Engine. Хочу, щоб хвиля підхоплювала човен.|Let’s switch to Wave Engine. I want the waves to lift the boat.']
  ]],
  ['По той бік стіни|Through the wall','team',4,[
    [4,'Ваш човен чудовий. Я припаркував його на даху маяка.|Great boat. I parked it on the lighthouse roof.'],
    [0,'Як?!|How?!'],
    [4,'Натиснув усе одразу. Найміть мене, і покажу ще сім фокусів.|I pressed everything at once. Hire me and I’ll show you seven more tricks.']
  ]],
  ['Квиток на фестиваль|Festival ticket','releases',6,[
    [5,'На фестивалі ігор відновлять старий маяк. Шукаємо студію з шістьма релізами.|The games festival is restoring the old lighthouse. We need a studio with six releases.'],
    [4,'Перевірю кожну гру. Навіть якщо доведеться пройти її сто разів!|I’ll test every game. Even if I have to beat it a hundred times!']
  ]],
  ['Вище хмар|Above the clouds','office',3,[
    [5,'Вас запрошено! Для прем’єри треба передати зображення на стіну маяка.|You’re in! For the premiere we need to project onto the lighthouse wall.'],
    [0,'З верхнього поверху «Оріона» промінь дістане аж до гавані!|From the top floor of Orion Tower the beam can reach the harbor!']
  ]],
  ['Шоста чашка|The sixth cup','team',5,[
    [0,'Луно, ти зібрала пів міста на фестиваль. А як щодо цілої країни?|Luna, you brought half the town to the festival. How about the whole country?'],
    [5,'Гаразд, беруся за прем’єру. І поставте мені горнятко біля вікна.|I’ll produce the premiere. Save me a mug by the window.']
  ]],
  ['Промінь|The beam','hardware',4,[
    [1,'Звичайний проєктор губиться в тумані. А якщо зібрати голостанцію?|The fog swallows a normal projection. What if we built a holo station?'],
    [2,'Тоді мої чайки літатимуть над глядачами! Сховайте картоплю.|My seagulls could fly over the crowd! Hide the fries.']
  ]],
  ['Полярне сяйво|Northern lights','software',4,[
    [2,'Чогось бракує на небі. Пам’ятаєш зелене сяйво на твоєму першому ескізі?|Something’s missing in the sky. Remember the green glow in your first sketch?'],
    [0,'Я досі бережу той аркуш. Aurora 3D оживить його.|I still have that page. Aurora 3D will bring it to life.']
  ]],
  ['Ніч прем’єри|Premiere night','finale',1,[
    [5,'Причал заповнений. Екран готовий. Рудику, як назвемо гру?|The pier is packed. The screen is ready. Rusty, what shall we call the game?'],
    [0,'«Світло маяка». Зберімо останню версію разом.|Beacon Light. Let’s make the final build together.']
  ]],
  ['Світло для всіх|A light for everyone',null,0,[
    [5,'Три… два… один! Усі лапи на кнопку!|Three… two… one! All paws on the button!'],
    [3,'Чуєте? Вся гавань співає разом із чайкою!|Listen! The whole harbor is singing with the seagull!'],
    [1,'Рудику, ось твій перший ноутбук. У мене для тебе сюрприз.|Rusty, here’s your first laptop. I have a surprise for you.'],
    [2,'Дівчинка з першого ряду питає, з чого почати свою гру.|A girl in the front row wants to know how to make her first game.'],
    [0,'Ось олівець. Намалюй, про що мрієш. А ноутбук тепер твій.|Here’s a pencil. Draw what you dream about. And the laptop is yours.']
  ]]
];

// Location IDs are cells in the backdrop atlas. Unlisted scenes take place
// in the player's furnished studio. Poses refer to the alternate cast sheet.
export function direction(chapter,line) {
  const location = {
    1:0, 3:1, 4:line===2?1:null, 6:0, 7:1, 9:2, 10:2, 13:1,
    14:2, 15:2, 16:1, 17:0, 18:2, 19:2, 20:3
  }[chapter];
  const poses = {
    0:line<3?[0]:[], 1:line===0?[0]:[], 2:line===0?[0]:[], 3:[2], 5:[1],
    6:[0], 8:[2], 10:line===0?[3]:[], 12:[1], 13:[0,4], 14:[4,5],
    15:[5], 16:[5], 18:[2], 20:[3,5]
  }[chapter]??[];
  return {location,poses,solo:chapter===0 && line<2};
}

export function lineAt(chapter, line, finale) {
  if (chapter === chapters.length-1 && line === 0 && finale === 2) {
    return [5,'Діти з гавані, це ваша кнопка! Три… два… один!|Harbor kids, this button is yours! Three… two… one!'];
  }
  return chapters[chapter][3][line];
}
