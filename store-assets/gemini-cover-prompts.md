# Cannon Rush 표지용 Gemini 프롬프트

첨부: gemini-reference-sheet.png (캐릭터 디자인) + 비율별 layout-*.png (배치 스케치)
제목 로고는 Gemini에 넣지 않고 기존 로고(home-logo-en)를 나중에 합성합니다.

## 공통 스타일 (모든 프롬프트 앞에 붙임)
Use the attached reference sheet for character and prop designs and match them closely: the blue royal cannon with a glowing crystal core and gold trim, the stone-and-gold gate arch, the blue-caped knights, the red armored soldiers, the werewolf, and the molten lava minotaur boss with a burning axe.
Style: polished mobile game key art, hand-painted 2.5D cartoon fantasy, bold clean dark outlines, chunky readable shapes, glossy metal with gold trim, bright saturated colors, crisp sharp details, cinematic rim lighting, high contrast. Fewer, larger, clearly drawn characters in front; the crowd behind them made of clean repeated silhouettes, not a smudgy mass.
Avoid: symmetrical static layout, a night or foggy scene, muddy dark colors, tiny unreadable figures, melted or merged soldiers, extra limbs, painterly blur, photorealism. No text, letters, numbers, UI, icons, watermark or border.

## 장면 공통 (v2: 대포 뒤 시점, 병사 뒷모습)
Also attached is a rough layout sketch. Follow its placement exactly, but not its flat shapes or colors: the dark blue block with wheels is the cannon seen from behind, the gray arch is the gate, the blue dots are blue knights seen from behind, the red dots are red enemy soldiers, the big dark shape is the lava minotaur boss, the cyan line is the cannonball's path, and the empty sky is space for a logo.
Camera: third-person view from directly behind and slightly above the blue royal cannon, looking forward down the battlefield, the same camera as the game itself. We see the back of the cannon, with its barrel pointing away from us toward the gate.
The gate arch stands between the cannon and the enemy and faces away from the camera: we see the back of the arch, and its swirling blue portal opens toward the enemy side. The glowing cyan cannonball flies away from us into the portal.
On the far side of the gate, a growing flood of blue knights pours out of the portal and runs away from the camera toward the enemy. We see only their backs: blue capes, silver helmets with yellow plumes, shields on their backs. There are almost no knights between the cannon and the gate; the crowd becomes huge after the gate. Every blue knight faces away from the camera.
At the far end of the battlefield, the red army and a werewolf charge toward the camera, led by the giant molten lava minotaur boss roaring with its burning axe raised. Only the red army and the boss face the camera. Sparks and dust where the armies meet. Sunny sky, simple background, strong blue versus red-orange contrast.

## 가로 16:9 (layout-16x9.png)
Layout: the cannon fills the lower-left corner, the gate stands in the middle ground left of center, the blue crowd flows from the gate toward the right, and the boss towers on the right side. Keep the upper-left third as clean bright sky with nothing important in it. Aspect ratio 16:9, landscape.

## 세로 2:3 (layout-2x3.png)
Layout: the cannon fills the bottom center, the gate stands in the center of the road ahead of it, the blue crowd flows up the road beyond the gate, and the red army with the boss waits at the top right. Keep the top fifth as clean bright sky with nothing important in it. Aspect ratio 2:3, portrait.

## 정사각 1:1 (layout-1x1.png)
Layout: the cannon fills the lower-left corner, the gate stands in the center, the blue crowd flows beyond it toward the right, and the boss towers on the right. Keep the top quarter as clean bright sky with nothing important in it. Aspect ratio 1:1, square.

## v3: 결과 이미지 수정 (Gemini 편집)
### 편집 1: 게이트보다 앞에 나온 병사 지우기
Edit this image. Remove every blue knight in the lower-right area that stands closer to the camera than the gate. All blue knights must be on the far side of the gate, each one smaller than the gate. Fill the cleared area with the same ground. Keep everything else exactly the same: camera angle, cannon, gate, portal, cannonball, the crowd beyond the gate, the enemy army, the boss, the colors and the art style.

### 편집 2: 배경 채우기 (gemini-background-sheet.png 첨부)
Edit this image using the attached sheet for the environment. Keep the camera angle, cannon, gate, portal, cannonball, knights, enemy army and boss exactly where they are. Replace the empty desert with the golden fortress battlefield from the sheet: the ground becomes a wide road of golden sandstone paving tiles with gold inlay lines, running from the cannon toward the enemy. Both sides of the road are lined with low sandstone fortress walls with gold-capped posts and round watchtowers, getting smaller with distance. At the far end, behind the boss, stands the dark stone enemy castle with red-roofed towers and long red banners, partly veiled by battle smoke. Keep the upper-left sky clean and bright with nothing important in it, for a logo. Same art style, crisp details.

### 편집 3 (권장): 대포와 게이트를 게임 디자인으로 (gemini-reference-sheet.png 첨부)
Edit this image using the attached reference sheet. Replace the cannon with the blue royal cannon from the sheet: blue body with gold bands, a glowing blue crystal on top and heavy dark wheels, in the same position, size and angle, seen from behind. Give the gate the same stone pillars with gold trim and gold-capped top as the gate arch in the sheet, keeping its position, size and the swirling blue portal. Keep everything else exactly the same.

### 새로 뽑을 때 장면 공통 뒤에 추가 (gemini-background-sheet.png도 첨부)
Setting: the golden fortress battlefield from the attached environment sheet. The ground is a wide road of golden sandstone paving tiles with gold inlay lines; both sides are lined with low sandstone fortress walls with gold-capped posts and round watchtowers; at the far end stands the dark stone enemy castle with red-roofed towers and red banners, partly veiled by battle smoke. No knight stands between the cannon and the gate.

## v4: 세로 2:3 다시 뽑기 (한 번에 붙여넣기)
첨부: gemini-reference-sheet.png, layout-2x3.png, gemini-background-sheet-v2.png (위에서 내려다본 맵은 뺀 버전)

Attached: (1) a character reference sheet, (2) a rough layout sketch, (3) an environment props sheet. Use (1) for character and prop designs, (2) only for where things go, and (3) only for the look of the enemy castle, wall posts and towers. Do not copy the viewpoint of any attached image.
Camera: a low, cinematic third-person view from just behind the blue royal cannon, at about the eye height of a standing person, looking straight ahead down a long battlefield road toward the horizon. The horizon line sits about one third from the top of the image. Strong perspective: the road and its side walls converge toward a vanishing point near the enemy castle. This is not a top-down view, not a bird's-eye view and not an isometric map.
Bottom center foreground, large: the blue royal cannon seen from behind (blue body with gold bands, a glowing blue crystal on top, heavy dark wheels), its barrel pointing away from us, firing a glowing cyan cannonball.
Middle: the stone-and-gold gate arch standing across the road with its back to the camera; its swirling blue portal opens toward the enemy. The cannonball flies away from us into the portal.
Beyond the gate: a large crowd of blue knights pours out of the portal and runs away from the camera up the road, seen only from behind: blue capes, silver helmets with yellow plumes. No knight stands between the cannon and the gate. The crowd grows bigger the farther it gets from the gate.
Far end: the red army and a werewolf charge toward the camera, led by the giant molten lava minotaur boss roaring with its burning axe raised. The boss stands on the road in front of the dark stone enemy castle with red-roofed towers and long red banners, upper right but below the top fifth, about one third of the image height. Smoke and sparks where the armies meet.
Road: golden sandstone paving tiles with gold inlay lines, lined on both sides by sandstone fortress walls with gold-capped posts and a few round watchtowers, all shrinking with distance.
Keep the top fifth as clean bright blue sky with nothing in it, for a logo. Strong blue versus red-orange contrast.
Style: polished mobile game key art, hand-painted 2.5D cartoon fantasy, bold clean dark outlines, chunky readable shapes, glossy metal with gold trim, bright saturated colors, crisp sharp details, cinematic rim lighting, high contrast.
Avoid: top-down or map-like layout, flat overhead walls, a night or foggy scene, muddy colors, tiny unreadable figures, melted or merged soldiers, extra limbs, painterly blur, photorealism. No text, letters, numbers, UI, icons, watermark or border.
Aspect ratio 2:3, portrait.
