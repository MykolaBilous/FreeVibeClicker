# Ілюстрації гри «Ліхтарі Аврори»

Вбудований ImageGen створив ілюстрації за наведеними нижче запитами. Для Android їх закодовано у WebP.

## [Обкладинка каталогу](../app/src/main/assets/games/aurora/cover.webp) · 768 × 480

> Use case: stylized-concept. Asset type: 8:5 landscape game-selection tile for an original casual match-three puzzle game. Create a full-bleed charming, visually arresting illustration. Close-up head and shoulders of a tiny fluffy white arctic fox cub with large upright ears, teal knitted scarf, joyful smile and expressive curious blue eyes, placed on the left half looking up at a large bright gold and amber star-shaped lantern with ornate brass detailing hanging on the right. A few large glossy faceted match-three jewels floating around them, one ruby-red heart, one bright emerald leaf, one golden star and a sapphire-blue water drop. Behind, use atmospheric depth of field, a cozy snowy alpine village with golden lights and a sweeping mint northern lights aurora against an indigo evening sky. Rich stylized 3D storybook game rendering, soft warm lantern light painting the fluffy white fur, blue edge light, strong saturated contrast and bold distinct silhouettes that read even at tiny 150px thumbnail size. Fox face and lantern are dominant, centrally balanced, large and uncropped. No text, no UI, no letters, no numbers, no border, no logos, no existing characters.

## [Зимова долина](../app/src/main/assets/games/aurora/valley.webp) · 1254 × 1254

> Use case: stylized-concept. Asset type: SQUARE 1:1 full-bleed landscape illustration for an original mobile puzzle game background. Cozy fairy-tale Nordic fantasy village on the snowy banks of a winding river under a magnificent ribbon of glowing mint and turquoise northern lights sweeping across a dark indigo starry night sky. Distant blue and violet snowcapped mountain peaks, tiny stars, whimsical crooked clocktower with glowing golden face on the left and enchanting village spires to the right, snow-laden fir trees and ornate brass hanging lanterns framing BOTH far edges. Glowing amber windows in the snowy cottages and warm golden light reflected on blue ice and snow. Premium stylized 3D storybook game illustration, chunky playful proportions, rich lighting, cinematic atmosphere, soft round forms, lush saturated contrast of teal, blue and violet versus amber. Place the most attractive details in the top quarter and far edges, subdued and simple quiet river in the center where gameplay will be overlaid, a few golden pools of lantern light and soft snow along the bottom border. Cozy, inviting, enchanted. Background scenery only. No gems, characters, animals, game board, UI, symbols, text, lettering, logos, vignettes or borders.

## [Будинки селища](../app/src/main/assets/games/aurora/village.webp) · 960 × 640

Шість спрайтів вирівняно в сітці з трьох стовпців і двох рядків. Кожна клітинка 320 × 320 має щонайменше 16 прозорих пікселів з усіх боків. Для `drawImage` координати лівого верхнього кута дорівнюють `(i % 3) * 320` та `Math.floor(i / 3) * 320` без додаткових зміщень.

| Індекс | Будівля | X | Y |
|---|---|---:|---:|
| 0 | Хатинка лисеняти | 0 | 0 |
| 1 | Пекарня | 320 | 0 |
| 2 | Вітряк | 640 | 0 |
| 3 | Годинникова вежа | 0 | 320 |
| 4 | Обсерваторія | 320 | 320 |
| 5 | Замок | 640 | 320 |

> Use case: stylized-concept. Asset type: production mobile game sprite atlas, landscape aspect ratio 3:2 with genuine transparency. Render exactly SIX isolated isometric miniature fantasy alpine winter buildings, one in EACH square cell of a precise 3-column, 2-row invisible grid. Locate centers at 16.67%, 50%, 83.33% of image width, 25% and 75% of image height. Each cutout must fit fully inside its own cell with 10% of clear transparent margin at ALL sides. Each building has its own small oval foundation of snow with one tiny snow-laden fir tree and warm glowing lantern. No floor connecting them, no background scenery, no ground shadows, no ambient glow outside the silhouettes. 3/4 front view from slightly above, same scale and angle across cells. Premium stylized 3D storybook casual game illustration with chunky playful proportions, deep indigo-blue shaded snow, icy roof frosting, teal, scarlet and gold detail, dark warm wood, bright amber windows. Each of the six silhouettes is distinct and readable even at 64 px. No text, letters, numerals, labels, grid lines or frame.
> TOP row left to right: 1) A tiny cozy fox cub cottage with a steep red shingle roof, wooden door and a cute little white arctic fox cub in a teal scarf sitting on the doorstep. 2) Gingerbread town bakery, bold red and white striped awning, oversized gold croissant sign above the entrance. 3) Cheerful snowy windmill with four bold cream blades, blue roof, round stone base.
> BOTTOM row left to right: 4) An ornate green-roofed town clock tower, large luminous amber clock face with hands only. 5) A celestial observatory with a deep violet brass-star-studded round dome and a large golden telescope pointing diagonally skyward. 6) An opulent enchanted snowy castle with a trio of blue turrets, small red pennants and glowing gilded gates.
