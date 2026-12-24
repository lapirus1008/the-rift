<!-- tools/art-requests.mjs 가 만든 파일. 고칠 때는 그 파일을 고치고 node tools/art-requests.mjs -->
# 이미지 요청서 (v0.8.2)

회색 상자 안의 글을 통째로 붙여넣고, 나온 그림을 **번호와 함께** 채팅에 올려 주세요. 한꺼번에 안 주셔도 됩니다.
1~41번은 끝났고, 아래가 남은 요청의 전부입니다. 없어도 게임은 정상으로 돌아갑니다.

## 만드는 법

- **한 번에 한 번호씩** 만들고, 그 번호의 **참고 이미지 한 장만** 첨부합니다. 예전 시트(여러 명이 든 그림)는 붙이지 마세요.
- 한 번 만들면 4장이 나오는 것에 맞춰, **장마다 다른 자세(장소)**를 시키는 프롬프트로 바꿨습니다. 한 명령에 그림 4장이 **따로따로** 나오면 맞게 된 것입니다 (39번에서 확인). **나온 4장을 그대로 다 올려 주세요.** 순서는 상관없습니다.
- 4장이 모두 비슷한 자세로 나와도 버리지 말고 올려 주세요. 쓸 수 있는 것을 고르고, 빠진 자세만 다시 부탁드리겠습니다. 한 장 안에 네 자세가 모여 나왔을 때도 버리지 말고 올려 주세요.
- 구석의 옅은 워터마크나 작은 "AI" 표시는 **그대로 두세요**. 캐릭터와 겹치지만 않으면 제가 잘라냅니다.
- 다시 뽑을 그림: 두 명 이상 나옴 / 몸이나 무기가 잘림 / 흰 배경이 아님(캐릭터만) / 4장의 갑옷·색이 서로 다른 캐릭터처럼 보임 / 배경 한가운데에 물건이나 캐릭터가 있음

## 급한 순서

| 번호 | 내용 | 만드는 횟수 (한 번에 4장) |
|---|---|---|
| 1~41 | 몬스터·보스·배경, 공격 자세, 소환 연출, 길드 보스와 그 움직임 | 완료 |
| 42, 50, 51, 52, 53, 54, 55, 56, 57, 58, 62, 64, 65, 67, 68, 69, 70, 71, 72, 73, 74, 75 | 용사·몬스터 추가 동작, 균열 입구 배경 | 완료 |
| 59~61 | 보스 추가 동작 | 3 |
| 49 | 몬스터 걷기와 피격 | 1 |
| 43, 63, 66 | 한 장만 더 | 3 |
| 44~48 | 밝은 전장 배경 | 5 |

---

# 보스 추가 동작

39~41번으로 공격·피격·쓰러짐은 생겼지만, 걸을 때 그림 한 장이 미끄러지듯 움직이고 공격이 두 장이라 뚝 끊겨 보입니다. **걷기 두 장과 공격 사이를 잇는 장면**을 부탁드려요. 심연의 눈은 눈을 질끈 감은 그림이 두 눈으로 나와서 다시 부탁드립니다.

## 59. 균열의 군주 추가

- 비율: **1:1**
- 참고 이미지: `art/refs/riftlord.jpg`

```
Create a set of 4 separate pictures of the same single character from the reference image, the horned rift overlord in black and crimson armor, with a different pose in each picture. Picture 1: walking toward the viewer, left foot stepping forward, right arm swinging. Picture 2: walking toward the viewer, right foot stepping forward, left arm swinging. Picture 3: both fists halfway down in front of his chest in the middle of a downward smash, body leaning forward. Picture 4: one arm pulled far back to the side with open claws, about to swipe. Each picture is a separate full image, never a collage, never a grid, never several poses in one picture. Facing the viewer. In all 4 pictures keep exactly the same face, colors, clothes, equipment, body proportions and drawing size as the reference, change only the pose. Exactly one character per picture. Pixel art game sprite with crisp square pixels, thick dark outline, flat shading, limited color palette, chibi proportions with a big head and a short body. Full body, nothing cut off, centered, large, filling about 80 percent of the picture. Plain pure white background, all four corners empty, no shadow, no text, no flying projectiles, no motion lines.
```

<sub>적용(Claude용): `npm run sprite -- <그림> riftlord_<atk1|atk20|hurt|walk1|walk2> --size 128 --px <원본px/게임px> --cx <몸 중심 x>`</sub>

## 60. 해골왕 추가

- 비율: **1:1**
- 참고 이미지: `art/refs/boneking.jpg`

```
Create a set of 4 separate pictures of the same single character from the reference image, the undead skeleton king with the golden crown, with a different pose in each picture. Picture 1: walking toward the viewer, left foot stepping forward, the greatsword resting on his shoulder. Picture 2: walking toward the viewer, right foot stepping forward, the greatsword resting on his shoulder. Picture 3: swinging the greatsword down in front of him with both hands, the blade halfway down, cape flying up. Picture 4: deep lunge at the end of the strike, the blade held low and pointing forward, cape flying behind. Each picture is a separate full image, never a collage, never a grid, never several poses in one picture. Facing the viewer. In all 4 pictures keep exactly the same face, colors, clothes, equipment, body proportions and drawing size as the reference, change only the pose. Exactly one character per picture. Pixel art game sprite with crisp square pixels, thick dark outline, flat shading, limited color palette, chibi proportions with a big head and a short body. Full body, nothing cut off, centered, large, filling about 80 percent of the picture. Plain pure white background, all four corners empty, no shadow, no text, no flying projectiles, no motion lines.
```

<sub>적용(Claude용): `npm run sprite -- <그림> boneking_<atk1|atk20|hurt|walk1|walk2> --size 128 --px <원본px/게임px> --cx <몸 중심 x>`</sub>

## 61. 심연의 눈 추가

- 비율: **1:1**
- 참고 이미지: `art/refs/voideye.jpg`

```
Create a set of 4 separate pictures of the same single character from the reference image, the floating abyss eye, a cyclops with exactly one single giant eye and purple tentacles, with a different pose in each picture. Picture 1: floating, all tentacles swaying to the left, the eye open. Picture 2: floating, all tentacles swaying to the right, the eye open. Picture 3: the one single eye fully closed by one big eyelid, one closed eyelid line in the middle, wincing in pain, tentacles curled. Picture 4: the one single eye wide open with a tiny narrow pupil, blazing bright orange, body leaning forward as if firing. Each picture is a separate full image, never a collage, never a grid, never several poses in one picture. Facing the viewer. In all 4 pictures keep exactly the same face, colors, clothes, equipment, body proportions and drawing size as the reference, change only the pose. Exactly one character per picture. Pixel art game sprite with crisp square pixels, thick dark outline, flat shading, limited color palette. Full body, nothing cut off, centered, large, filling about 80 percent of the picture. Plain pure white background, all four corners empty, no shadow, no text, no flying projectiles, no motion lines.
```

<sub>적용(Claude용): `npm run sprite -- <그림> voideye_<atk1|atk20|hurt|walk1|walk2> --size 128 --px <원본px/게임px> --cx <몸 중심 x>`</sub>

---

# 몬스터 걷기와 피격

지금은 그림 한 장을 흔들어 걷는 것처럼 보이게 합니다. 이제 **슬라임**만 남았습니다. 1스테이지부터 나오는 몬스터라 효과가 큽니다.

## 49. 균열 슬라임

- 비율: **1:1**
- 참고 이미지: `art/refs/slime.jpg`

```
Create a set of 4 separate pictures of the same single character from the reference image, the green slime with the purple crystal, with a different pose in each picture. Picture 1: squashed flat before a hop. Picture 2: stretched tall in the middle of a hop. Picture 3: dented by a hit, eyes shut. Picture 4: melted into a flat puddle, dizzy. Each picture is a separate full image, never a collage, never a grid, never several poses in one picture. Facing the viewer. In all 4 pictures keep exactly the same face, colors, clothes, equipment, body proportions and drawing size as the reference, change only the pose. Exactly one character per picture. Pixel art game sprite with crisp square pixels, thick dark outline, flat shading, limited color palette, chibi proportions with a big head and a short body. Full body, nothing cut off, centered, large, filling about 80 percent of the picture. Plain pure white background, all four corners empty, no shadow, no text, no flying projectiles, no motion lines.
```

<sub>적용(Claude용): `npm run sprite -- <그림> slime_<atk|atk2|hurt|down|walk1|walk2> --px <원본px/게임px> --cx <몸 중심 x>`</sub>

---

# 한 장만 더

4장 중 한 장만 빠진 번호입니다. 이 프롬프트는 **같은 자세가 4장** 나옵니다. 가장 마음에 드는 한 장만 올려 주세요.

## 43. 해골 회랑: 돌 관이 있는 방

- 비율: **9:16**
- 참고 이미지: 없음

```
Empty battlefield floor for a vertical mobile game, seen from high above, 9:16. Pale grey-green marble tiles, bright like soft daylight, calm, bright, even and low contrast across the whole center and lower half. Old stone coffins and lit candles only along the left and right borders. A narrow glowing rift crack in a pale sky across the very top edge. Soft pale green light. Detailed pixel art with crisp square pixels. Deserted scenery only, no text.
```

<sub>적용(Claude용): `npm run bg -- <그림> ch2_2`</sub>

## 63. 궁수: 화살을 쏜 직후

- 비율: **1:1**
- 참고 이미지: `art/refs/archer.jpg`

```
Redraw the one character from the reference image in a new action pose: the green hooded archer, bow arm stretched forward right after releasing the arrow, the bowstring straight, no arrow anywhere, the other hand open beside the cheek. Body turned to the right. Keep exactly the same face, colors, clothes, equipment and body proportions as the reference, change only the pose. One single character, alone in the picture. Compact pose that fits inside a square. Pixel art game sprite with crisp square pixels, thick dark outline, flat shading, limited color palette, chibi proportions with a big head and a short body. Full body, nothing cut off, centered, large, filling about 80 percent of the picture. Plain pure white background, all four corners empty, no shadow, no text, no flying projectiles, no motion lines.
```

<sub>적용(Claude용): `npm run sprite -- <그림> archer_atk3 --px <원본px/게임px> --cx <몸 중심 x>`</sub>

## 66. 마법사: 지팡이를 뒤로 당긴 준비

- 비율: **1:1**
- 참고 이미지: `art/refs/mage.jpg`

```
Redraw the one character from the reference image in a new action pose: the white bearded wizard in the purple robe, leaning back with his staff pulled back behind his shoulder, the cyan orb starting to glow, about to cast. Body turned to the right. Keep exactly the same face, colors, clothes, equipment and body proportions as the reference, change only the pose. One single character, alone in the picture. Compact pose that fits inside a square. Pixel art game sprite with crisp square pixels, thick dark outline, flat shading, limited color palette, chibi proportions with a big head and a short body. Full body, nothing cut off, centered, large, filling about 80 percent of the picture. Plain pure white background, all four corners empty, no shadow, no text, no flying projectiles, no motion lines.
```

<sub>적용(Claude용): `npm run sprite -- <그림> mage_atk0 --px <원본px/게임px> --cx <몸 중심 x>`</sub>

---

# 밝은 전장 배경

참고 이미지를 붙이지 마세요. 1·2챕터는 새 그림이 들어갔고, 나머지는 어두운 그림을 억지로 밝힌 상태입니다. **3챕터부터 순서대로** 주시면 좋습니다. 4장을 **1~3 / 4~6 / 7~9 / 보스 스테이지**에 나눠 넣어, 같은 챕터 안에서도 풍경이 바뀌게 합니다.

## 44. 박쥐 동굴

- 비율: **9:16**
- 참고 이미지: 없음

```
Create a set of 4 separate pictures of the same place, going deeper in each picture. Picture 1: the cave mouth with daylight. Picture 2: a mushroom grove. Picture 3: a crystal cavern beside water. Picture 4: a vast nest hall with giant crystals. Each picture is a separate full image, never a collage, never a grid, never several poses in one picture. Every picture is an empty battlefield floor for a vertical mobile game, seen from high above, 9:16. Light blue-grey cave rock floor, bright, soft and slightly desaturated like daylight, even and low contrast, a wide plain path through the whole center and lower half. Rocks, stalagmites and glowing cyan mushrooms only along the left and right borders. A glowing rift crack in the sky across the very top edge. Soft cyan light. The camera looks almost straight down: floor covers the picture from the bottom edge up to the top 10 percent, no horizon, no vanishing point, nothing standing in the middle. Same camera angle and same path position in all 4 pictures. Detailed pixel art with crisp square pixels, easy on the eyes. Deserted scenery only, no characters, no text.
```

<sub>적용(Claude용): `npm run bg -- <그림> ch3`</sub>

## 45. 오크 전초기지

- 비율: **9:16**
- 참고 이미지: 없음

```
Create a set of 4 separate pictures of the same place, going deeper in each picture. Picture 1: the outer fence. Picture 2: a camp with tents and crates. Picture 3: a training ground with weapon racks. Picture 4: the war chief arena with big banners. Each picture is a separate full image, never a collage, never a grid, never several poses in one picture. Every picture is an empty battlefield floor for a vertical mobile game, seen from high above, 9:16. Light sandy packed dirt, bright, soft and slightly desaturated like daylight, even and low contrast, a wide plain path through the whole center and lower half. Wooden spiked palisades, torches and war banners only along the left and right borders. A glowing rift crack in the sky across the very top edge. Warm late afternoon light. The camera looks almost straight down: floor covers the picture from the bottom edge up to the top 10 percent, no horizon, no vanishing point, nothing standing in the middle. Same camera angle and same path position in all 4 pictures. Detailed pixel art with crisp square pixels, easy on the eyes. Deserted scenery only, no characters, no text.
```

<sub>적용(Claude용): `npm run bg -- <그림> ch4`</sub>

## 46. 공허의 숲

- 비율: **9:16**
- 참고 이미지: 없음

```
Create a set of 4 separate pictures of the same place, going deeper in each picture. Picture 1: the forest edge. Picture 2: a path between giant roots. Picture 3: a glade with glowing flowers. Picture 4: an ancient hollow tree clearing. Each picture is a separate full image, never a collage, never a grid, never several poses in one picture. Every picture is an empty battlefield floor for a vertical mobile game, seen from high above, 9:16. Light teal-green forest ground, bright, soft and slightly desaturated like daylight, even and low contrast, a wide plain path through the whole center and lower half. Twisted trees and glowing teal roots only along the left and right borders. A glowing rift crack in the sky across the very top edge. Soft teal light with drifting spores. The camera looks almost straight down: floor covers the picture from the bottom edge up to the top 10 percent, no horizon, no vanishing point, nothing standing in the middle. Same camera angle and same path position in all 4 pictures. Detailed pixel art with crisp square pixels, easy on the eyes. Deserted scenery only, no characters, no text.
```

<sub>적용(Claude용): `npm run bg -- <그림> ch5`</sub>

## 47. 균열의 심장

- 비율: **9:16**
- 참고 이미지: 없음

```
Create a set of 4 separate pictures of the same place, going deeper in each picture. Picture 1: the crater rim. Picture 2: a crystal field. Picture 3: a bridge over glowing lava at the borders. Picture 4: the beating heart chamber with one huge crystal at the top edge. Each picture is a separate full image, never a collage, never a grid, never several poses in one picture. Every picture is an empty battlefield floor for a vertical mobile game, seen from high above, 9:16. Warm grey volcanic rock with thin crimson veins, bright, soft and slightly desaturated like daylight, even and low contrast, a wide plain path through the whole center and lower half. Large glowing crimson crystals only along the left and right borders. A glowing rift crack in the sky across the very top edge. Soft red light. The camera looks almost straight down: floor covers the picture from the bottom edge up to the top 10 percent, no horizon, no vanishing point, nothing standing in the middle. Same camera angle and same path position in all 4 pictures. Detailed pixel art with crisp square pixels, easy on the eyes. Deserted scenery only, no characters, no text.
```

<sub>적용(Claude용): `npm run bg -- <그림> ch6`</sub>

## 48. 무한 균열

- 비율: **9:16**
- 참고 이미지: 없음

```
Create a set of 4 separate pictures of the same place, going deeper in each picture. Picture 1: a calm starry sky. Picture 2: a golden nebula. Picture 3: a storm of violet light. Picture 4: a huge broken rift ring in the sky at the top edge. Each picture is a separate full image, never a collage, never a grid, never several poses in one picture. Every picture is an empty battlefield floor for a vertical mobile game, seen from high above, 9:16. Light grey-violet stone platform with a faint golden rune circle, bright, soft and slightly desaturated like daylight, even and low contrast, a wide plain path through the whole center and lower half. Stars and golden nebula of deep space only along the left and right borders. A glowing rift crack in the sky across the very top edge. Soft golden light. The camera looks almost straight down: floor covers the picture from the bottom edge up to the top 10 percent, no horizon, no vanishing point, nothing standing in the middle. Same camera angle and same path position in all 4 pictures. Detailed pixel art with crisp square pixels, easy on the eyes. Deserted scenery only, no characters, no text.
```

<sub>적용(Claude용): `npm run bg -- <그림> endless`</sub>

---

## 확인해 주세요

드리미나 요금제에서 만든 그림을 **상업적으로 써도 되는지** 이용약관을 한 번 확인해 주세요. 실제 게임·애니 캐릭터 이름은 프롬프트에 넣지 마세요.
