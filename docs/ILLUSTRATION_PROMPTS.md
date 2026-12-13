# «Бірге AI» — иллюстрацияларға арналған промпттар жинағы

Барлық сурет бір стильде шығуы үшін әр промпттың алдына **ортақ стиль блогын** қосыңыз. Промпттар ағылшынша жазылған, себебі сурет генераторлары (Canva, Gemini/Imagen, Midjourney, DALL·E, Leonardo) ағылшынша промптты дәлірек түсінеді.

## Қалай қолдану керек

1. Әуелі **0-қадамдағы кейіпкер парағын** жасаңыз. Ол мұғалім мен төрт баланың кейінгі суреттердің бәрінде бірдей шығуына көмектеседі.
2. Кейіпкер шығатын әр суретті генерациялағанда сол кейіпкер парағын **reference image** (үлгі сурет) ретінде жүктеңіз.
3. Дайын суретті кестеде көрсетілген атпен дәл сол бумаға салыңыз: `public/illustrations/...`
4. `npm run illustrations` командасын орындаңыз (`npm run build` бұны өзі жасайды). Платформа жаңа суретті бірден қолданады. Сурет жоқ болса, қазіргі SVG иллюстрация көрсетіле береді.
5. Формат: **WebP** немесе PNG. Мұғалім кадрлары мен аватарлар үшін **мөлдір фонды PNG**. Әр файл 400 КБ-тан аспасын (squoosh.app арқылы қысуға болады).

---

## Ортақ стиль блогы (STYLE)

```
STYLE: premium flat-vector editorial illustration for an international EdTech SaaS product, Apple-like clean minimalism, soft rounded geometric shapes, gentle soft shading (no harsh gradients, no glossy 3D, no photo-realism), crisp clean edges, generous negative space, calm and respectful mood. Color palette strictly limited to: deep navy #0F2557, royal blue #2F5BEA, turquoise #14B8C4, soft violet #8B7CF6, warm gold accent #E8B23A (small amounts only), white #FFFFFF and very light blue #F5F8FE. Characters: Kazakh / Central Asian appearance, natural proportions (not chibi, not big-head cartoon), friendly expressions, modern everyday clothing. Inclusive and dignified portrayal of children with different abilities — never pitiful, never medicalized. No text, no letters, no numbers, no logos, no watermarks, no emoji.
```

**Negative prompt** (егер құрал қолдаса):
```
text, letters, words, watermark, logo, signature, emoji, blurry, low resolution, pixelated, distorted hands, extra fingers, deformed faces, photo-realistic, 3D render, glossy plastic, neon colors, oversaturated, harsh gradients, cluttered background, childish clip-art, stock-photo look, sad or pitiful disabled children, hospital or medical setting
```

---

## 0. Кейіпкерлер парағы (тек үлгі ретінде, жобаға салынбайды)

**0.1 Мұғалім**
```
{STYLE} Character reference sheet of one primary-school teacher named Aigerim: Kazakh woman in her early 30s, warm friendly smile, dark hair in a neat low bun, thin round navy glasses, soft violet cardigan over a white blouse, small gold brooch. Show the same character in 4 views on a plain white background: front view, three-quarter view, side view, and front view waving. Consistent proportions and colors across all views.
```

**0.2 Төрт оқушы**
```
{STYLE} Character reference sheet of four Kazakh primary-school children aged 8–9, full body, standing in a row on a plain white background, front view, consistent style:
1) Aiaru — girl, two low braids, round glasses, turquoise school sweater, holding a picture book;
2) Nursultan — boy, short hair, small beige hearing aid on the right ear, royal-blue hoodie;
3) Dana — girl, short bob haircut, gold-yellow headband, navy pinafore dress, smiling confidently;
4) Erasyl — boy, curly hair, sitting in a modern light wheelchair, violet t-shirt, holding two communication cards (a thumbs-up card and a thumbs-down card).
```

**0.3 «Әке мен бала» кейіпкерлері**
```
{STYLE} Character reference sheet for a 19th-century Kazakh steppe folk story: a father (about 40, kind face, short dark beard, traditional white felt kalpak hat, brown chapan robe with gold trim, leather boots) and his son (about 8, shaved head with a small skullcap, simple green shirt and trousers, cloth belt, soft leather boots). Front, side and walking views on plain white background. Historically respectful, no modern objects.
```

---

## 1. Негізгі беттер

| Файл | Өлшем | Қайда шығады |
|---|---|---|
| `hero.webp` | 1600×1000 | Басты беттің сәлемдесу бөлігі |
| `login.webp` | 1600×1000 | Кіру бетінің сол жағы |

**hero.webp**
```
{STYLE} Wide hero illustration, 16:10. Teacher Aigerim (use reference) stands beside a large classroom interactive screen that shows a simple steppe scene with a father and son walking on a road. In front of her, the four children (use reference) learn together in different ways: Aiaru reads enlarged text on a tablet, Nursultan watches a video with visible subtitle bars (abstract lines, no letters), Erasyl in his wheelchair points at big picture cards on a low table, Dana arranges colorful story cards in order. Bright modern classroom, large window with soft daylight, a plant, a low bookshelf. Keep the left 35% of the image calm and open for UI text. Soft light-blue background.
```

**login.webp**
```
{STYLE} Wide illustration, 16:10, deep navy background #0F2557 with soft turquoise and violet light shapes. The four children (use reference) sit together on large floor cushions around one big glowing tablet, smiling, each engaged in their own way — one reading, one listening, one pointing at pictures, one holding communication cards. Small floating abstract shapes (books, stars, speech bubbles without text) around them. Calm, warm, inclusive, premium.
```

---

## 2. AI мұғалім — сөйлеу кадрлары

Ауыз қозғалуы үшін **бір кейіпкердің 4 кадры** керек. Алдымен `idle` кадрын жасаңыз, қалған үшеуін сол суретті **өңдеу (edit / image-to-image)** арқылы, тек ауыз бен көзді өзгертіп шығарыңыз. Сонда кейіпкердің басқа бөліктері қозғалмайды.

| Файл | Өлшем | Сипаттама |
|---|---|---|
| `teacher/idle.png` | 800×872, мөлдір фон | Ауыз жабық, күлімдеп тұр |
| `teacher/talk-1.png` | 800×872, мөлдір фон | Ауыз сәл ашық |
| `teacher/talk-2.png` | 800×872, мөлдір фон | Ауыз кеңірек ашық («а» дыбысы) |
| `teacher/blink.png` | 800×872, мөлдір фон | Ауыз жабық, көз жұмулы |

**teacher/idle.png**
```
{STYLE} Teacher Aigerim (use reference), waist-up portrait, facing the viewer, gentle closed-mouth smile, one hand raised slightly in a welcoming gesture, centered, isolated on a fully transparent background, no shadow on the ground, consistent soft lighting from the upper left.
```
**teacher/talk-1.png** (idle суретін өңдеу)
```
Edit the reference image: keep everything identical (pose, clothes, colors, lighting, framing, transparent background). Change only the mouth: slightly open, as if saying the sound "e".
```
**teacher/talk-2.png** (idle суретін өңдеу)
```
Edit the reference image: keep everything identical. Change only the mouth: open wider, as if saying the sound "a", friendly expression.
```
**teacher/blink.png** (idle суретін өңдеу)
```
Edit the reference image: keep everything identical. Change only the eyes: gently closed (natural blink), mouth closed with the same smile.
```

---

## 3. Оқу қажеттіліктері (8 сурет)

Барлығы `needs/` бумасына, **512×512**. Ортасында бір нақты көрініс, ақшыл фон, бәрінің композициясы бірдей.

| Файл | Промпт (STYLE-дан кейін) |
|---|---|
| `needs/focus.png` | `Square icon-illustration: a calm child at a desk looking at ONE large highlighted task card while other cards are softly faded in the background; a small round progress ring and an hourglass nearby. Royal-blue dominant.` |
| `needs/visual.png` | `Square icon-illustration: a child with round glasses holding a tablet that shows very large high-contrast shapes, a big magnifying glass and a small speaker icon with sound waves next to it. Soft violet dominant.` |
| `needs/hearing.png` | `Square icon-illustration: a boy with a small hearing aid watching a screen with clear subtitle bars (abstract lines, no letters), plus a large picture card with a simple pictogram. Turquoise dominant.` |
| `needs/reading.png` | `Square icon-illustration: an open book where words are shown as separated colored syllable blocks, one block highlighted in gold, a pencil and small picture cards beside it. Emerald-turquoise dominant.` |
| `needs/speech.png` | `Square icon-illustration: a child holding two big communication cards — a thumbs-up card and a thumbs-down card — with a friendly speech bubble containing a simple picture (no text). Soft pink-violet accents on palette.` |
| `needs/processing.png` | `Square icon-illustration: a glowing light bulb above three large numbered-by-shape step cards (circle, square, triangle) arranged left to right with arrows, showing step-by-step understanding. Warm gold accents.` |
| `needs/motor.png` | `Square icon-illustration: a child's hand pressing one very large round button on a tablet, a large keyboard key with an arrow, no small controls, simple and spacious. Gold and navy.` |
| `needs/social.png` | `Square icon-illustration: a small row of friendly emotion cards (happy, calm, confused, tired, excited faces drawn simply) and a visual schedule strip with three picture steps; a heart shape. Soft green on palette.` |

---

## 4. Ойындар (12 сурет)

Барлығы `games/` бумасына, **1200×675 (16:9)**. Әр ойынның өз көрінісі болуы керек. «Әке мен бала» әлемінен алынады: дала, жол, таға, шие, ұста.

| Файл | Промпт (STYLE-дан кейін) |
|---|---|
| `games/magic-chest.png` | `Game cover: six wooden treasure chests on a steppe hill at sunset, one chest open with soft golden light and a horseshoe and cherries inside. Magical but calm.` |
| `games/maze.png` | `Game cover: top-down friendly labyrinth made of low green hedges on the steppe, a small boy (the son, use reference) at the start, three arched wooden doors at a junction, a finish flag far away.` |
| `games/treasure.png` | `Game cover: an old parchment treasure map of a steppe village with a dotted path, six round markers, small hills, a river, and a treasure chest at the end. No text on the map.` |
| `games/detective.png` | `Game cover: a cozy detective desk at night with a big magnifying glass over a horseshoe, a few cherries and clue cards pinned with string on a board. Navy and gold.` |
| `games/who-said.png` | `Game cover: the father and the son (use reference) standing face to face on the road, two large empty speech bubbles between them (no text), a question-mark shape made of stars above.` |
| `games/pictures-talk.png` | `Game cover: three framed pictures on an easel showing story moments — a horseshoe on the road, a blacksmith at an anvil, cherries falling — with small sound-wave shapes coming out of the frames.` |
| `games/time-travel.png` | `Game cover: a horizontal timeline ribbon with seven round picture stops of the story (walking, horseshoe, blacksmith, cherries, bending, talking, smiling), a big hourglass at the left.` |
| `games/secret-door.png` | `Game cover: a tall arched violet door with a golden three-dial combination lock, soft light glowing through the keyhole, steppe landscape around.` |
| `games/save-hero.png` | `Game cover: a small river crossing the steppe, a half-built wooden plank bridge, the son on one bank and the father waving on the other bank. Hopeful mood.` |
| `games/odd-one.png` | `Game cover: four items on a table in a row — a horseshoe, a hammer, an iron ring, and one bright red cherry — the cherry gently highlighted with a soft glow.` |
| `games/match-world.png` | `Game cover: on the left three character medallions (father, son, blacksmith), on the right three action medallions (picking up a horseshoe, bending for cherries, hammering at an anvil), connected by soft dotted curved lines.` |
| `games/hidden-word.png` | `Game cover: large rounded golden letter tiles scattered on a navy table (tiles are blank shapes, no readable letters), a horseshoe and cherries nearby, a glowing empty word slot row.` |

---

## 5. «Әке мен бала» мультфильм көріністері (7 сурет)

Барлығы `story/` бумасына, **1920×1080**. Сурет экранның төменгі бөлігінде субтитр шығатынын ескеріп салынсын. Әке мен бала кейіпкерлерін **0.3 үлгісімен** жасаңыз. Көріністер платформадағы бейімделген баяндауға сәйкес келеді.

| Файл | Көрініс | Промпт (STYLE-дан кейін) |
|---|---|---|
| `story/s1.webp` | Жолға шығу | `Wide cinematic scene: father and son (use reference) walking side by side along a long dirt road across the golden Kazakh steppe on a hot summer day, bright sun, distant hills, a few clouds. Leave the bottom 20% calm for subtitles.` |
| `story/s2.webp` | Жолдағы таға | `Wide scene: on the dirt road lies an old iron horseshoe, gently highlighted. The father points at it; the son looks away with a reluctant, lazy expression. Leave the bottom 20% calm.` |
| `story/s3.webp` | Әке тағаны алады | `Wide scene: the father bends down and picks up the horseshoe from the road while the son stands nearby watching. Calm, no judgement. Leave the bottom 20% calm.` |
| `story/s4.webp` | Ұстаның алдында | `Wide scene: a small steppe village with a white yurt and a blacksmith's workshop; the blacksmith at an anvil receives the horseshoe from the father, a few coins in the father's palm, a small basket of red cherries nearby. Leave the bottom 20% calm.` |
| `story/s5.webp` | Түскен шиелер | `Wide scene: back on the road, the father walks ahead and red cherries fall one by one behind him; the son bends down to pick up a cherry, more cherries scattered along the road. Leave the bottom 20% calm.` |
| `story/s6.webp` | Әкенің сабағы | `Wide scene at golden sunset: the father kneels to the son's eye level and speaks kindly, the son listens thoughtfully holding a few cherries. Warm, gentle lesson moment. Leave the bottom 20% calm.` |
| `story/s7.webp` | Түйін | `Wide scene at dusk: the son smiles with understanding, the father rests a hand on his shoulder, both walking home together; first stars in a violet-navy sky. Leave the bottom 20% calm.` |

---

## 6. Бос беттерге арналған суреттер (4 сурет)

`empty/` бумасына, **800×600**, ақ немесе мөлдір фон.

| Файл | Промпт (STYLE-дан кейін) |
|---|---|
| `empty/students.png` | `Spot illustration: an empty classroom desk with a name card holder (blank), a small plant and a friendly "add" plus shape floating above. Minimal.` |
| `empty/lessons.png` | `Spot illustration: an open planner notebook with empty colorful blocks and a pencil, a small calendar card beside it. Minimal.` |
| `empty/videos.png` | `Spot illustration: a clean empty video player frame with a large play triangle, a film strip curling around it, a small plus shape. Minimal.` |
| `empty/results.png` | `Spot illustration: an empty bar chart on a card with a small seedling growing from the first bar, symbolizing progress that is about to start. Minimal.` |

---

## 7. Оқушы аватарлары (12 сурет)

`avatars/` бумасына, **512×512, мөлдір фон**. Файл атауы: `avatar-01.png` … `avatar-12.png`. Аватарлар оқушы профилін қосқанда таңдауға шығады. Нақты оқушылардың фотосуретін қолданбаңыз.

```
{STYLE} Circular-friendly head-and-shoulders avatar of a Kazakh primary-school child aged 7–9, centered, friendly expression, isolated on a transparent background, soft light-blue circular backdrop shape behind the head. Variation: {VARIATION}.
```
`{VARIATION}` орнына әр суретке біреуін қойыңыз:
1. girl, two braids, turquoise sweater
2. boy, short hair, navy hoodie
3. girl, round glasses, violet cardigan
4. boy, curly hair, gold t-shirt
5. girl, short bob, small hearing aid, white shirt
6. boy, skullcap, green shirt
7. girl, high ponytail, royal-blue dress
8. boy, glasses, striped sweater
9. girl, headscarf, soft pink top
10. boy, wheelchair backrest visible at shoulders, turquoise jacket
11. girl, freckles, yellow headband
12. boy, big smile, violet vest

---

## Тексеру тізімі

- [ ] Барлық суретте түстер палитрадан аспайды
- [ ] Ешбір суретте мәтін, әріп, логотип жоқ
- [ ] Кейіпкерлер барлық суретте бірдей көрінеді (үлгі сурет қолданылды)
- [ ] Мұғалім кадрларында тек ауыз бен көз өзгереді
- [ ] Файл атаулары кестемен бірдей, `npm run illustrations` орындалды
- [ ] Ерекше қажеттілігі бар балалар құрметпен, белсенді түрде бейнеленген
