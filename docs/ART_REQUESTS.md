<!-- tools/art-requests.mjs 가 만든 파일. 고칠 때는 그 파일을 고치고 node tools/art-requests.mjs -->
# 이미지 요청서 (v0.8.1)

회색 상자 안의 글을 통째로 붙여넣고, 나온 그림을 **번호와 함께** 채팅에 올려 주세요. 한꺼번에 안 주셔도 됩니다.
1~38번은 끝났고, 39번부터가 새 요청입니다. 없어도 게임은 정상으로 돌아갑니다.

## 만드는 법

- **한 번에 한 번호씩** 만들고, 그 번호의 **참고 이미지 한 장만** 첨부합니다. 예전 시트(여러 명이 든 그림)는 붙이지 마세요.
- 한 번 만들면 4장이 나오는 것에 맞춰, **장마다 다른 자세(장소)**를 시키는 프롬프트로 바꿨습니다. **나온 4장을 그대로 다 올려 주세요.** 순서는 상관없습니다.
- 4장이 모두 비슷한 자세로 나와도 버리지 말고 올려 주세요. 쓸 수 있는 것을 고르고, 빠진 자세만 다시 부탁드리겠습니다. 한 장 안에 네 자세가 모여 나와도 잘라 쓸 수 있습니다.
- 구석의 옅은 워터마크나 작은 "AI" 표시는 **그대로 두세요**. 캐릭터와 겹치지만 않으면 제가 잘라냅니다.
- 다시 뽑을 그림: 두 명 이상 나옴 / 몸이나 무기가 잘림 / 흰 배경이 아님(캐릭터만) / 4장의 갑옷·색이 서로 다른 캐릭터처럼 보임 / 배경 한가운데에 물건이나 캐릭터가 있음

## 급한 순서

| 번호 | 내용 | 만드는 횟수 (한 번에 4장) |
|---|---|---|
| 1~38 | 몬스터·보스·배경, 공격 자세, 소환 연출, 길드 보스 | 완료 |
| 39~41 | 보스 움직임 | 3 |
| 42~48 | 밝은 전장 배경 | 7 |
| 49~58 | 몬스터 걷기와 피격 | 10 |

---

# 보스 움직임

내려치기·피격·쓰러짐 그림이 생기면 보스전이 가장 크게 달라집니다. 가장 먼저 부탁드려요.

## 39. 균열의 군주

- 비율: **1:1**
- 참고 이미지: `art/refs/riftlord.jpg`

```
Create a set of 4 separate pictures of the same single character from the reference image, the horned rift overlord in black and crimson armor, with a different pose in each picture. Picture 1: both fists slammed down onto the ground in front of him, body bent forward. Picture 2: swiping one huge claw across his body. Picture 3: flinching backward in pain, head turned away, chest crystal cracked. Picture 4: exhausted, down on one knee with his head lowered. Each picture is a separate full image, never a collage, never a grid, never several poses in one picture. Facing the viewer. In all 4 pictures keep exactly the same face, colors, clothes, equipment, body proportions and drawing size as the reference, change only the pose. Exactly one character per picture. Pixel art game sprite with crisp square pixels, thick dark outline, flat shading, limited color palette, chibi proportions with a big head and a short body. Full body, nothing cut off, centered, large, filling about 80 percent of the picture. Plain pure white background, all four corners empty, no shadow, no text, no flying projectiles, no motion lines.
```

<sub>적용(Claude용): `npm run sprite -- <그림> riftlord_<자세> --size 128 --px <원본px/게임px> --cx <몸 중심 x>`</sub>

## 40. 해골왕

- 비율: **1:1**
- 참고 이미지: `art/refs/boneking.jpg`

```
Create a set of 4 separate pictures of the same single character from the reference image, the undead skeleton king with the golden crown, with a different pose in each picture. Picture 1: raising the bone greatsword high above his head. Picture 2: the bone greatsword swung all the way down in front of him. Picture 3: flinching backward in pain, crown tilted. Picture 4: collapsing onto his knees, leaning on the sword. Each picture is a separate full image, never a collage, never a grid, never several poses in one picture. Facing the viewer. In all 4 pictures keep exactly the same face, colors, clothes, equipment, body proportions and drawing size as the reference, change only the pose. Exactly one character per picture. Pixel art game sprite with crisp square pixels, thick dark outline, flat shading, limited color palette, chibi proportions with a big head and a short body. Full body, nothing cut off, centered, large, filling about 80 percent of the picture. Plain pure white background, all four corners empty, no shadow, no text, no flying projectiles, no motion lines.
```

<sub>적용(Claude용): `npm run sprite -- <그림> boneking_<자세> --size 128 --px <원본px/게임px> --cx <몸 중심 x>`</sub>

## 41. 심연의 눈

- 비율: **1:1**
- 참고 이미지: `art/refs/voideye.jpg`

```
Create a set of 4 separate pictures of the same single character from the reference image, the floating abyss eye with purple tentacles, with a different pose in each picture. Picture 1: eyelid half closed, tentacles pulled in tight, gathering power. Picture 2: eye wide open, glowing brightly, tentacles spread out. Picture 3: eye squeezed shut in pain. Picture 4: sinking down, tentacles hanging limp, eye dim. Each picture is a separate full image, never a collage, never a grid, never several poses in one picture. Facing the viewer. In all 4 pictures keep exactly the same face, colors, clothes, equipment, body proportions and drawing size as the reference, change only the pose. Exactly one character per picture. Pixel art game sprite with crisp square pixels, thick dark outline, flat shading, limited color palette. Full body, nothing cut off, centered, large, filling about 80 percent of the picture. Plain pure white background, all four corners empty, no shadow, no text, no flying projectiles, no motion lines.
```

<sub>적용(Claude용): `npm run sprite -- <그림> voideye_<자세> --size 128 --px <원본px/게임px> --cx <몸 중심 x>`</sub>

---

# 밝은 전장 배경

참고 이미지를 붙이지 마세요. 지금은 어두운 그림을 억지로 밝힌 상태입니다. 4장을 **1~3 / 4~6 / 7~9 / 보스 스테이지**에 나눠 넣어, 같은 챕터 안에서도 풍경이 바뀌게 합니다.

## 42. 균열 입구

- 비율: **9:16**
- 참고 이미지: 없음

```
Create a set of 4 separate pictures of the same place, going deeper in each picture. Picture 1: the outer gate with few ruins. Picture 2: an inner courtyard with more broken pillars and ivy. Picture 3: a ruined hall with fallen statues. Picture 4: the great rift gate, the grandest and most dramatic spot. Each picture is a separate full image, never a collage, never a grid, never several poses in one picture. Every picture is an empty battlefield floor for a vertical mobile game, seen from high above, 9:16. Pale lavender stone tiles with small cracks and a little moss, bright, soft and slightly desaturated like daylight, even and low contrast, a wide plain path through the whole center and lower half. Broken stone gate pillars only along the left and right borders. A glowing rift crack in the sky across the very top edge. Soft violet daylight. Same camera angle and same path position in all 4 pictures. Detailed pixel art with crisp square pixels, easy on the eyes. Deserted scenery only, no characters, no text.
```

<sub>적용(Claude용): `npm run bg -- <그림> ch1`</sub>

## 43. 해골 회랑

- 비율: **9:16**
- 참고 이미지: 없음

```
Create a set of 4 separate pictures of the same place, going deeper in each picture. Picture 1: the corridor entrance with a few candles. Picture 2: a gallery with stone coffins. Picture 3: a bone pile hall with banners. Picture 4: the throne room of the skeleton king. Each picture is a separate full image, never a collage, never a grid, never several poses in one picture. Every picture is an empty battlefield floor for a vertical mobile game, seen from high above, 9:16. Pale grey-green marble tiles, bright, soft and slightly desaturated like daylight, even and low contrast, a wide plain path through the whole center and lower half. Old bones and lit candles only along the left and right borders. A glowing rift crack in the sky across the very top edge. Soft pale green light. Same camera angle and same path position in all 4 pictures. Detailed pixel art with crisp square pixels, easy on the eyes. Deserted scenery only, no characters, no text.
```

<sub>적용(Claude용): `npm run bg -- <그림> ch2`</sub>

## 44. 박쥐 동굴

- 비율: **9:16**
- 참고 이미지: 없음

```
Create a set of 4 separate pictures of the same place, going deeper in each picture. Picture 1: the cave mouth with daylight. Picture 2: a mushroom grove. Picture 3: a crystal cavern beside water. Picture 4: a vast nest hall with giant crystals. Each picture is a separate full image, never a collage, never a grid, never several poses in one picture. Every picture is an empty battlefield floor for a vertical mobile game, seen from high above, 9:16. Light blue-grey cave rock floor, bright, soft and slightly desaturated like daylight, even and low contrast, a wide plain path through the whole center and lower half. Rocks, stalagmites and glowing cyan mushrooms only along the left and right borders. A glowing rift crack in the sky across the very top edge. Soft cyan light. Same camera angle and same path position in all 4 pictures. Detailed pixel art with crisp square pixels, easy on the eyes. Deserted scenery only, no characters, no text.
```

<sub>적용(Claude용): `npm run bg -- <그림> ch3`</sub>

## 45. 오크 전초기지

- 비율: **9:16**
- 참고 이미지: 없음

```
Create a set of 4 separate pictures of the same place, going deeper in each picture. Picture 1: the outer fence. Picture 2: a camp with tents and crates. Picture 3: a training ground with weapon racks. Picture 4: the war chief arena with big banners. Each picture is a separate full image, never a collage, never a grid, never several poses in one picture. Every picture is an empty battlefield floor for a vertical mobile game, seen from high above, 9:16. Light sandy packed dirt, bright, soft and slightly desaturated like daylight, even and low contrast, a wide plain path through the whole center and lower half. Wooden spiked palisades, torches and war banners only along the left and right borders. A glowing rift crack in the sky across the very top edge. Warm late afternoon light. Same camera angle and same path position in all 4 pictures. Detailed pixel art with crisp square pixels, easy on the eyes. Deserted scenery only, no characters, no text.
```

<sub>적용(Claude용): `npm run bg -- <그림> ch4`</sub>

## 46. 공허의 숲

- 비율: **9:16**
- 참고 이미지: 없음

```
Create a set of 4 separate pictures of the same place, going deeper in each picture. Picture 1: the forest edge. Picture 2: a path between giant roots. Picture 3: a glade with glowing flowers. Picture 4: an ancient hollow tree clearing. Each picture is a separate full image, never a collage, never a grid, never several poses in one picture. Every picture is an empty battlefield floor for a vertical mobile game, seen from high above, 9:16. Light teal-green forest ground, bright, soft and slightly desaturated like daylight, even and low contrast, a wide plain path through the whole center and lower half. Twisted trees and glowing teal roots only along the left and right borders. A glowing rift crack in the sky across the very top edge. Soft teal light with drifting spores. Same camera angle and same path position in all 4 pictures. Detailed pixel art with crisp square pixels, easy on the eyes. Deserted scenery only, no characters, no text.
```

<sub>적용(Claude용): `npm run bg -- <그림> ch5`</sub>

## 47. 균열의 심장

- 비율: **9:16**
- 참고 이미지: 없음

```
Create a set of 4 separate pictures of the same place, going deeper in each picture. Picture 1: the crater rim. Picture 2: a crystal field. Picture 3: a bridge over glowing lava at the borders. Picture 4: the beating heart chamber with one huge crystal at the top edge. Each picture is a separate full image, never a collage, never a grid, never several poses in one picture. Every picture is an empty battlefield floor for a vertical mobile game, seen from high above, 9:16. Warm grey volcanic rock with thin crimson veins, bright, soft and slightly desaturated like daylight, even and low contrast, a wide plain path through the whole center and lower half. Large glowing crimson crystals only along the left and right borders. A glowing rift crack in the sky across the very top edge. Soft red light. Same camera angle and same path position in all 4 pictures. Detailed pixel art with crisp square pixels, easy on the eyes. Deserted scenery only, no characters, no text.
```

<sub>적용(Claude용): `npm run bg -- <그림> ch6`</sub>

## 48. 무한 균열

- 비율: **9:16**
- 참고 이미지: 없음

```
Create a set of 4 separate pictures of the same place, going deeper in each picture. Picture 1: a calm starry sky. Picture 2: a golden nebula. Picture 3: a storm of violet light. Picture 4: a huge broken rift ring in the sky at the top edge. Each picture is a separate full image, never a collage, never a grid, never several poses in one picture. Every picture is an empty battlefield floor for a vertical mobile game, seen from high above, 9:16. Light grey-violet stone platform with a faint golden rune circle, bright, soft and slightly desaturated like daylight, even and low contrast, a wide plain path through the whole center and lower half. Stars and golden nebula of deep space only along the left and right borders. A glowing rift crack in the sky across the very top edge. Soft golden light. Same camera angle and same path position in all 4 pictures. Detailed pixel art with crisp square pixels, easy on the eyes. Deserted scenery only, no characters, no text.
```

<sub>적용(Claude용): `npm run bg -- <그림> endless`</sub>

---

# 몬스터 걷기와 피격

지금은 그림 한 장을 흔들어 걷는 것처럼 보이게 합니다. 자주 나오는 **슬라임·고블린·오크**부터 주셔도 됩니다.

## 49. 균열 슬라임

- 비율: **1:1**
- 참고 이미지: `art/refs/slime.jpg`

```
Create a set of 4 separate pictures of the same single character from the reference image, the green slime with the purple crystal, with a different pose in each picture. Picture 1: squashed flat before a hop. Picture 2: stretched tall in the middle of a hop. Picture 3: dented by a hit, eyes shut. Picture 4: melted into a flat puddle, dizzy. Each picture is a separate full image, never a collage, never a grid, never several poses in one picture. Facing the viewer. In all 4 pictures keep exactly the same face, colors, clothes, equipment, body proportions and drawing size as the reference, change only the pose. Exactly one character per picture. Pixel art game sprite with crisp square pixels, thick dark outline, flat shading, limited color palette, chibi proportions with a big head and a short body. Full body, nothing cut off, centered, large, filling about 80 percent of the picture. Plain pure white background, all four corners empty, no shadow, no text, no flying projectiles, no motion lines.
```

<sub>적용(Claude용): `npm run sprite -- <그림> slime_<자세> --px <원본px/게임px> --cx <몸 중심 x>`</sub>

## 50. 고블린

- 비율: **1:1**
- 참고 이미지: `art/refs/goblin.jpg`

```
Create a set of 4 separate pictures of the same single character from the reference image, the goblin with the rusty dagger, with a different pose in each picture. Picture 1: walking toward the viewer, left foot forward. Picture 2: walking toward the viewer, right foot forward. Picture 3: flinching backward from a hit, eyes shut. Picture 4: knocked down on its back, dizzy. Each picture is a separate full image, never a collage, never a grid, never several poses in one picture. Facing the viewer. In all 4 pictures keep exactly the same face, colors, clothes, equipment, body proportions and drawing size as the reference, change only the pose. Exactly one character per picture. Pixel art game sprite with crisp square pixels, thick dark outline, flat shading, limited color palette, chibi proportions with a big head and a short body. Full body, nothing cut off, centered, large, filling about 80 percent of the picture. Plain pure white background, all four corners empty, no shadow, no text, no flying projectiles, no motion lines.
```

<sub>적용(Claude용): `npm run sprite -- <그림> goblin_<자세> --px <원본px/게임px> --cx <몸 중심 x>`</sub>

## 51. 해골 궁수

- 비율: **1:1**
- 참고 이미지: `art/refs/skeleton.jpg`

```
Create a set of 4 separate pictures of the same single character from the reference image, the hooded skeleton archer, with a different pose in each picture. Picture 1: walking toward the viewer, left foot forward. Picture 2: walking toward the viewer, right foot forward. Picture 3: flinching backward from a hit, eyes shut. Picture 4: knocked down on its back, dizzy. Each picture is a separate full image, never a collage, never a grid, never several poses in one picture. Facing the viewer. In all 4 pictures keep exactly the same face, colors, clothes, equipment, body proportions and drawing size as the reference, change only the pose. Exactly one character per picture. Pixel art game sprite with crisp square pixels, thick dark outline, flat shading, limited color palette, chibi proportions with a big head and a short body. Full body, nothing cut off, centered, large, filling about 80 percent of the picture. Plain pure white background, all four corners empty, no shadow, no text, no flying projectiles, no motion lines.
```

<sub>적용(Claude용): `npm run sprite -- <그림> skeleton_<자세> --px <원본px/게임px> --cx <몸 중심 x>`</sub>

## 52. 공허 박쥐

- 비율: **1:1**
- 참고 이미지: `art/refs/bat.jpg`

```
Create a set of 4 separate pictures of the same single character from the reference image, the purple bat, with a different pose in each picture. Picture 1: wings raised high. Picture 2: wings pushed down low. Picture 3: hit in the air, eyes shut, wings crumpled. Picture 4: falling upside down, dizzy. Each picture is a separate full image, never a collage, never a grid, never several poses in one picture. Facing the viewer. In all 4 pictures keep exactly the same face, colors, clothes, equipment, body proportions and drawing size as the reference, change only the pose. Exactly one character per picture. Pixel art game sprite with crisp square pixels, thick dark outline, flat shading, limited color palette, chibi proportions with a big head and a short body. Full body, nothing cut off, centered, large, filling about 80 percent of the picture. Plain pure white background, all four corners empty, no shadow, no text, no flying projectiles, no motion lines.
```

<sub>적용(Claude용): `npm run sprite -- <그림> bat_<자세> --px <원본px/게임px> --cx <몸 중심 x>`</sub>

## 53. 오크 전사

- 비율: **1:1**
- 참고 이미지: `art/refs/orc.jpg`

```
Create a set of 4 separate pictures of the same single character from the reference image, the orc warrior with the axe, with a different pose in each picture. Picture 1: walking toward the viewer, left foot forward. Picture 2: walking toward the viewer, right foot forward. Picture 3: flinching backward from a hit, eyes shut. Picture 4: knocked down on its back, dizzy. Each picture is a separate full image, never a collage, never a grid, never several poses in one picture. Facing the viewer. In all 4 pictures keep exactly the same face, colors, clothes, equipment, body proportions and drawing size as the reference, change only the pose. Exactly one character per picture. Pixel art game sprite with crisp square pixels, thick dark outline, flat shading, limited color palette, chibi proportions with a big head and a short body. Full body, nothing cut off, centered, large, filling about 80 percent of the picture. Plain pure white background, all four corners empty, no shadow, no text, no flying projectiles, no motion lines.
```

<sub>적용(Claude용): `npm run sprite -- <그림> orc_<자세> --px <원본px/게임px> --cx <몸 중심 x>`</sub>

## 54. 균열 골렘

- 비율: **1:1**
- 참고 이미지: `art/refs/golem.jpg`

```
Create a set of 4 separate pictures of the same single character from the reference image, the black stone golem, with a different pose in each picture. Picture 1: walking toward the viewer, left foot forward. Picture 2: walking toward the viewer, right foot forward. Picture 3: flinching backward from a hit, eyes shut. Picture 4: knocked down on its back, dizzy. Each picture is a separate full image, never a collage, never a grid, never several poses in one picture. Facing the viewer. In all 4 pictures keep exactly the same face, colors, clothes, equipment, body proportions and drawing size as the reference, change only the pose. Exactly one character per picture. Pixel art game sprite with crisp square pixels, thick dark outline, flat shading, limited color palette, chibi proportions with a big head and a short body. Full body, nothing cut off, centered, large, filling about 80 percent of the picture. Plain pure white background, all four corners empty, no shadow, no text, no flying projectiles, no motion lines.
```

<sub>적용(Claude용): `npm run sprite -- <그림> golem_<자세> --px <원본px/게임px> --cx <몸 중심 x>`</sub>

## 55. 방패병

- 비율: **1:1**
- 참고 이미지: `art/refs/shielder.jpg`

```
Create a set of 4 separate pictures of the same single character from the reference image, the orc guard behind the spiked tower shield, with a different pose in each picture. Picture 1: walking toward the viewer, left foot forward. Picture 2: walking toward the viewer, right foot forward. Picture 3: flinching backward from a hit, eyes shut. Picture 4: knocked down on its back, dizzy. Each picture is a separate full image, never a collage, never a grid, never several poses in one picture. Facing the viewer. In all 4 pictures keep exactly the same face, colors, clothes, equipment, body proportions and drawing size as the reference, change only the pose. Exactly one character per picture. Pixel art game sprite with crisp square pixels, thick dark outline, flat shading, limited color palette, chibi proportions with a big head and a short body. Full body, nothing cut off, centered, large, filling about 80 percent of the picture. Plain pure white background, all four corners empty, no shadow, no text, no flying projectiles, no motion lines.
```

<sub>적용(Claude용): `npm run sprite -- <그림> shielder_<자세> --px <원본px/게임px> --cx <몸 중심 x>`</sub>

## 56. 치유 주술사

- 비율: **1:1**
- 참고 이미지: `art/refs/shaman.jpg`

```
Create a set of 4 separate pictures of the same single character from the reference image, the goblin shaman with the bone mask and skull staff, with a different pose in each picture. Picture 1: walking toward the viewer, left foot forward. Picture 2: walking toward the viewer, right foot forward. Picture 3: flinching backward from a hit, eyes shut. Picture 4: knocked down on its back, dizzy. Each picture is a separate full image, never a collage, never a grid, never several poses in one picture. Facing the viewer. In all 4 pictures keep exactly the same face, colors, clothes, equipment, body proportions and drawing size as the reference, change only the pose. Exactly one character per picture. Pixel art game sprite with crisp square pixels, thick dark outline, flat shading, limited color palette, chibi proportions with a big head and a short body. Full body, nothing cut off, centered, large, filling about 80 percent of the picture. Plain pure white background, all four corners empty, no shadow, no text, no flying projectiles, no motion lines.
```

<sub>적용(Claude용): `npm run sprite -- <그림> shaman_<자세> --px <원본px/게임px> --cx <몸 중심 x>`</sub>

## 57. 분열 슬라임

- 비율: **1:1**
- 참고 이미지: `art/refs/splitter.jpg`

```
Create a set of 4 separate pictures of the same single character from the reference image, the big cracked magenta slime, with a different pose in each picture. Picture 1: squashed flat before a hop. Picture 2: stretched tall in the middle of a hop. Picture 3: dented by a hit, eyes shut. Picture 4: the crack splitting wide open from top to bottom. Each picture is a separate full image, never a collage, never a grid, never several poses in one picture. Facing the viewer. In all 4 pictures keep exactly the same face, colors, clothes, equipment, body proportions and drawing size as the reference, change only the pose. Exactly one character per picture. Pixel art game sprite with crisp square pixels, thick dark outline, flat shading, limited color palette, chibi proportions with a big head and a short body. Full body, nothing cut off, centered, large, filling about 80 percent of the picture. Plain pure white background, all four corners empty, no shadow, no text, no flying projectiles, no motion lines.
```

<sub>적용(Claude용): `npm run sprite -- <그림> splitter_<자세> --px <원본px/게임px> --cx <몸 중심 x>`</sub>

## 58. 새끼 슬라임

- 비율: **1:1**
- 참고 이미지: `art/refs/slimelet.jpg`

```
Create a set of 4 separate pictures of the same single character from the reference image, the tiny magenta slime, with a different pose in each picture. Picture 1: squashed flat before a hop. Picture 2: stretched tall in the middle of a hop. Picture 3: dented by a hit, eyes shut. Picture 4: melted into a flat puddle, dizzy. Each picture is a separate full image, never a collage, never a grid, never several poses in one picture. Facing the viewer. In all 4 pictures keep exactly the same face, colors, clothes, equipment, body proportions and drawing size as the reference, change only the pose. Exactly one character per picture. Pixel art game sprite with crisp square pixels, thick dark outline, flat shading, limited color palette, chibi proportions with a big head and a short body. Full body, nothing cut off, centered, large, filling about 80 percent of the picture. Plain pure white background, all four corners empty, no shadow, no text, no flying projectiles, no motion lines.
```

<sub>적용(Claude용): `npm run sprite -- <그림> slimelet_<자세> --px <원본px/게임px> --cx <몸 중심 x>`</sub>

---

## 확인해 주세요

드리미나 요금제에서 만든 그림을 **상업적으로 써도 되는지** 이용약관을 한 번 확인해 주세요. 실제 게임·애니 캐릭터 이름은 프롬프트에 넣지 마세요.
