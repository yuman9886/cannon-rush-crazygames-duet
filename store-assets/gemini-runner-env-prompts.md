# Bonus Run 바닥·장식 Gemini 프롬프트

첨부: gemini-reference-sheet.png (스타일·소품), gemini-background-sheet-v2.png (벽·성 스타일)
도로 테마 3종: standard(맑은 날 사암 길), ambush(어두운 숲길), fortress(회색 요새길). 테마마다 1번을 한 장씩, 2번을 한 장씩 뽑아요.

## 1. 바닥 타일 (테마마다 1장)
Use the attached sheets only for art style and colors. Create one square game texture tile of a road surface, seen straight from above (top-down orthographic, no perspective, no horizon). The tile must repeat seamlessly on all four edges: stones that leave one edge continue on the opposite edge. Even, flat lighting with no cast shadows or light spots, so repeats are invisible. Fill the whole square edge to edge with the paving, with no border, frame or grass.
Style: hand-painted 2.5D cartoon fantasy mobile game, bold clean dark outlines around each stone, chunky readable shapes, bright saturated colors, crisp details.
Road surface: [THEME]
Avoid: perspective, vanishing point, objects, characters, puddles, text, letters, UI, watermark, painterly blur, photorealism. Aspect ratio 1:1.

[THEME] 자리에 하나씩:
- standard: large golden sandstone paving slabs in a staggered running-bond pattern, thin gold inlay lines between some rows, warm sunny tones.
- ambush: worn dark brown cobblestones half sunk in packed dirt, small moss patches and fallen leaves between stones, dusky muted greens and browns, still readable.
- fortress: heavy cool grey granite slabs with chiseled edges, iron rivets at some corners, a faint dark-red stripe of inlay every few rows.

## 2. 길가 장식 시트 (테마마다 1장)
Use the attached sheets for art style and match the stone-and-gold look of the walls and gate. Create a sprite sheet of separate roadside decoration props for a mobile runner game, on a plain flat light beige background (#F0ECE1). Lay the props out in a loose grid with wide empty space between them; no prop touches or overlaps another, and nothing touches the image edge. Each prop sits on its own small ground shadow. Camera: the same high three-quarter view as the game, looking down at about 45 degrees from behind the player, so we see the front and the top of each prop.
Style: hand-painted 2.5D cartoon fantasy, bold clean dark outlines, chunky readable shapes, glossy metal with gold trim, bright saturated colors, crisp details.
Props: [PROPS]
Avoid: a scene, a road, a floor, a horizon, characters, text, letters, numbers, UI, watermark, painterly blur, photorealism. Aspect ratio 16:9.

[PROPS] 자리에 하나씩:
- standard: a short low sandstone wall segment with gold-capped top, a gold-capped stone post, a round sandstone watchtower, a tall blue banner on a gold pole, a lit bronze brazier with orange flames, a stack of wooden crates and a barrel, a round green bush, a small leafy tree, a cluster of rounded rocks.
- ambush: a wooden spiked barricade, a broken wooden fence segment, a dead twisted tree, a tall dark pine tree, a red tattered war banner on a wooden pole, a smoldering campfire, a mossy boulder, a fern bush, an overturned cart wheel.
- fortress: a short dark grey stone wall segment with gold-trimmed battlements, a square stone pillar with a gold cap, a round dark stone tower with a red pointed roof, a long red banner hanging from a gold pole, an iron brazier with blue flames, a stack of cannonballs, a sandbag pile, a broken stone statue base, a weapon rack with spears.

## 들어올 자리 (구현 메모)
- 바닥 타일: 1024 정사각 그대로 받으면 256으로 줄여 도로 텍스처로 원근 투영해서 흘러가게.
- 장식: 배경을 지워 개별 webp로 자르고, 길 양옆에 거리마다 반복 배치.

## 3. 길 옆 땅 타일 (테마마다 1장)
Use the attached sheets only for art style and colors. Create one square game texture tile of the ground beside a road, seen straight from above (top-down orthographic, no perspective, no horizon). The tile must repeat seamlessly on all four edges. Even, flat lighting with no cast shadows or light spots, so repeats are invisible. Keep it calmer and lower in contrast than a stone road, with small details only and no big objects, so a road and characters on top stay easy to read. Fill the whole square edge to edge, with no border or frame.
Style: hand-painted 2.5D cartoon fantasy mobile game, clean dark outlines on the small details, bright saturated but soft colors, crisp details.
Ground: [GROUND]
Avoid: perspective, vanishing point, paths, roads, walls, trees, buildings, characters, puddles, text, letters, UI, watermark, painterly blur, photorealism. Aspect ratio 1:1.

[GROUND] 자리에 하나씩:
- standard: a sunny meadow of short bright green grass with small clover patches, tiny yellow and white flowers, a few pebbles and small patches of warm sandy dirt.
- ambush: a dim forest floor of dark green moss and grass clumps, scattered brown and orange fallen leaves, thin roots, small dirt patches and a few tiny mushrooms.
- fortress: a trampled grey-green field of patchy dry grass over gravel and packed grey earth, scattered small stone chips and a little rubble.

들어올 자리: 512로 줄여 `public/assets/maps/runner-side-<테마>.webp`, assets.ts에 키 `runner-side-<테마>` 추가.
