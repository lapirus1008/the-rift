<!-- tools/art-requests.mjs 가 만든 파일. 고칠 때는 그 파일을 고치고 node tools/art-requests.mjs -->
# 이미지 요청서 (v0.8.1)

회색 상자 안의 글을 통째로 붙여넣고, 나온 그림을 **번호와 함께** 채팅에 올려 주세요. 한꺼번에 안 주셔도 됩니다.
1~41번은 끝났고, 42번부터가 남은 요청입니다. 없어도 게임은 정상으로 돌아갑니다.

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
| 59~61 | 보스 추가 동작 | 3 |
| 49~58 | 몬스터 걷기와 피격 | 10 |
| 42~48 | 밝은 전장 배경 | 7 |
| 62~75 | 용사 추가 동작 | 14 |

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

지금은 그림 한 장을 흔들어 걷는 것처럼 보이게 합니다. 자주 나오는 **슬라임·고블린·오크**부터 주셔도 됩니다.

## 49. 균열 슬라임

- 비율: **1:1**
- 참고 이미지: `art/refs/slime.jpg`

```
Create a set of 4 separate pictures of the same single character from the reference image, the green slime with the purple crystal, with a different pose in each picture. Picture 1: squashed flat before a hop. Picture 2: stretched tall in the middle of a hop. Picture 3: dented by a hit, eyes shut. Picture 4: melted into a flat puddle, dizzy. Each picture is a separate full image, never a collage, never a grid, never several poses in one picture. Facing the viewer. In all 4 pictures keep exactly the same face, colors, clothes, equipment, body proportions and drawing size as the reference, change only the pose. Exactly one character per picture. Pixel art game sprite with crisp square pixels, thick dark outline, flat shading, limited color palette, chibi proportions with a big head and a short body. Full body, nothing cut off, centered, large, filling about 80 percent of the picture. Plain pure white background, all four corners empty, no shadow, no text, no flying projectiles, no motion lines.
```

<sub>적용(Claude용): `npm run sprite -- <그림> slime_<atk|atk2|hurt|down|walk1|walk2> --px <원본px/게임px> --cx <몸 중심 x>`</sub>

## 50. 고블린

- 비율: **1:1**
- 참고 이미지: `art/refs/goblin.jpg`

```
Create a set of 4 separate pictures of the same single character from the reference image, the goblin with the rusty dagger, with a different pose in each picture. Picture 1: walking toward the viewer, left foot forward. Picture 2: walking toward the viewer, right foot forward. Picture 3: flinching backward from a hit, eyes shut. Picture 4: knocked down on its back, dizzy. Each picture is a separate full image, never a collage, never a grid, never several poses in one picture. Facing the viewer. In all 4 pictures keep exactly the same face, colors, clothes, equipment, body proportions and drawing size as the reference, change only the pose. Exactly one character per picture. Pixel art game sprite with crisp square pixels, thick dark outline, flat shading, limited color palette, chibi proportions with a big head and a short body. Full body, nothing cut off, centered, large, filling about 80 percent of the picture. Plain pure white background, all four corners empty, no shadow, no text, no flying projectiles, no motion lines.
```

<sub>적용(Claude용): `npm run sprite -- <그림> goblin_<atk|atk2|hurt|down|walk1|walk2> --px <원본px/게임px> --cx <몸 중심 x>`</sub>

## 51. 해골 궁수

- 비율: **1:1**
- 참고 이미지: `art/refs/skeleton.jpg`

```
Create a set of 4 separate pictures of the same single character from the reference image, the hooded skeleton archer, with a different pose in each picture. Picture 1: walking toward the viewer, left foot forward. Picture 2: walking toward the viewer, right foot forward. Picture 3: flinching backward from a hit, eyes shut. Picture 4: knocked down on its back, dizzy. Each picture is a separate full image, never a collage, never a grid, never several poses in one picture. Facing the viewer. In all 4 pictures keep exactly the same face, colors, clothes, equipment, body proportions and drawing size as the reference, change only the pose. Exactly one character per picture. Pixel art game sprite with crisp square pixels, thick dark outline, flat shading, limited color palette, chibi proportions with a big head and a short body. Full body, nothing cut off, centered, large, filling about 80 percent of the picture. Plain pure white background, all four corners empty, no shadow, no text, no flying projectiles, no motion lines.
```

<sub>적용(Claude용): `npm run sprite -- <그림> skeleton_<atk|atk2|hurt|down|walk1|walk2> --px <원본px/게임px> --cx <몸 중심 x>`</sub>

## 52. 공허 박쥐

- 비율: **1:1**
- 참고 이미지: `art/refs/bat.jpg`

```
Create a set of 4 separate pictures of the same single character from the reference image, the purple bat, with a different pose in each picture. Picture 1: wings raised high. Picture 2: wings pushed down low. Picture 3: hit in the air, eyes shut, wings crumpled. Picture 4: falling upside down, dizzy. Each picture is a separate full image, never a collage, never a grid, never several poses in one picture. Facing the viewer. In all 4 pictures keep exactly the same face, colors, clothes, equipment, body proportions and drawing size as the reference, change only the pose. Exactly one character per picture. Pixel art game sprite with crisp square pixels, thick dark outline, flat shading, limited color palette, chibi proportions with a big head and a short body. Full body, nothing cut off, centered, large, filling about 80 percent of the picture. Plain pure white background, all four corners empty, no shadow, no text, no flying projectiles, no motion lines.
```

<sub>적용(Claude용): `npm run sprite -- <그림> bat_<atk|atk2|hurt|down|walk1|walk2> --px <원본px/게임px> --cx <몸 중심 x>`</sub>

## 53. 오크 전사

- 비율: **1:1**
- 참고 이미지: `art/refs/orc.jpg`

```
Create a set of 4 separate pictures of the same single character from the reference image, the orc warrior with the axe, with a different pose in each picture. Picture 1: walking toward the viewer, left foot forward. Picture 2: walking toward the viewer, right foot forward. Picture 3: flinching backward from a hit, eyes shut. Picture 4: knocked down on its back, dizzy. Each picture is a separate full image, never a collage, never a grid, never several poses in one picture. Facing the viewer. In all 4 pictures keep exactly the same face, colors, clothes, equipment, body proportions and drawing size as the reference, change only the pose. Exactly one character per picture. Pixel art game sprite with crisp square pixels, thick dark outline, flat shading, limited color palette, chibi proportions with a big head and a short body. Full body, nothing cut off, centered, large, filling about 80 percent of the picture. Plain pure white background, all four corners empty, no shadow, no text, no flying projectiles, no motion lines.
```

<sub>적용(Claude용): `npm run sprite -- <그림> orc_<atk|atk2|hurt|down|walk1|walk2> --px <원본px/게임px> --cx <몸 중심 x>`</sub>

## 54. 균열 골렘

- 비율: **1:1**
- 참고 이미지: `art/refs/golem.jpg`

```
Create a set of 4 separate pictures of the same single character from the reference image, the black stone golem, with a different pose in each picture. Picture 1: walking toward the viewer, left foot forward. Picture 2: walking toward the viewer, right foot forward. Picture 3: flinching backward from a hit, eyes shut. Picture 4: knocked down on its back, dizzy. Each picture is a separate full image, never a collage, never a grid, never several poses in one picture. Facing the viewer. In all 4 pictures keep exactly the same face, colors, clothes, equipment, body proportions and drawing size as the reference, change only the pose. Exactly one character per picture. Pixel art game sprite with crisp square pixels, thick dark outline, flat shading, limited color palette, chibi proportions with a big head and a short body. Full body, nothing cut off, centered, large, filling about 80 percent of the picture. Plain pure white background, all four corners empty, no shadow, no text, no flying projectiles, no motion lines.
```

<sub>적용(Claude용): `npm run sprite -- <그림> golem_<atk|atk2|hurt|down|walk1|walk2> --px <원본px/게임px> --cx <몸 중심 x>`</sub>

## 55. 방패병

- 비율: **1:1**
- 참고 이미지: `art/refs/shielder.jpg`

```
Create a set of 4 separate pictures of the same single character from the reference image, the orc guard behind the spiked tower shield, with a different pose in each picture. Picture 1: walking toward the viewer, left foot forward. Picture 2: walking toward the viewer, right foot forward. Picture 3: flinching backward from a hit, eyes shut. Picture 4: knocked down on its back, dizzy. Each picture is a separate full image, never a collage, never a grid, never several poses in one picture. Facing the viewer. In all 4 pictures keep exactly the same face, colors, clothes, equipment, body proportions and drawing size as the reference, change only the pose. Exactly one character per picture. Pixel art game sprite with crisp square pixels, thick dark outline, flat shading, limited color palette, chibi proportions with a big head and a short body. Full body, nothing cut off, centered, large, filling about 80 percent of the picture. Plain pure white background, all four corners empty, no shadow, no text, no flying projectiles, no motion lines.
```

<sub>적용(Claude용): `npm run sprite -- <그림> shielder_<atk|atk2|hurt|down|walk1|walk2> --px <원본px/게임px> --cx <몸 중심 x>`</sub>

## 56. 치유 주술사

- 비율: **1:1**
- 참고 이미지: `art/refs/shaman.jpg`

```
Create a set of 4 separate pictures of the same single character from the reference image, the goblin shaman with the bone mask and skull staff, with a different pose in each picture. Picture 1: walking toward the viewer, left foot forward. Picture 2: walking toward the viewer, right foot forward. Picture 3: flinching backward from a hit, eyes shut. Picture 4: knocked down on its back, dizzy. Each picture is a separate full image, never a collage, never a grid, never several poses in one picture. Facing the viewer. In all 4 pictures keep exactly the same face, colors, clothes, equipment, body proportions and drawing size as the reference, change only the pose. Exactly one character per picture. Pixel art game sprite with crisp square pixels, thick dark outline, flat shading, limited color palette, chibi proportions with a big head and a short body. Full body, nothing cut off, centered, large, filling about 80 percent of the picture. Plain pure white background, all four corners empty, no shadow, no text, no flying projectiles, no motion lines.
```

<sub>적용(Claude용): `npm run sprite -- <그림> shaman_<atk|atk2|hurt|down|walk1|walk2> --px <원본px/게임px> --cx <몸 중심 x>`</sub>

## 57. 분열 슬라임

- 비율: **1:1**
- 참고 이미지: `art/refs/splitter.jpg`

```
Create a set of 4 separate pictures of the same single character from the reference image, the big cracked magenta slime, with a different pose in each picture. Picture 1: squashed flat before a hop. Picture 2: stretched tall in the middle of a hop. Picture 3: dented by a hit, eyes shut. Picture 4: the crack splitting wide open from top to bottom. Each picture is a separate full image, never a collage, never a grid, never several poses in one picture. Facing the viewer. In all 4 pictures keep exactly the same face, colors, clothes, equipment, body proportions and drawing size as the reference, change only the pose. Exactly one character per picture. Pixel art game sprite with crisp square pixels, thick dark outline, flat shading, limited color palette, chibi proportions with a big head and a short body. Full body, nothing cut off, centered, large, filling about 80 percent of the picture. Plain pure white background, all four corners empty, no shadow, no text, no flying projectiles, no motion lines.
```

<sub>적용(Claude용): `npm run sprite -- <그림> splitter_<atk|atk2|hurt|down|walk1|walk2> --px <원본px/게임px> --cx <몸 중심 x>`</sub>

## 58. 새끼 슬라임

- 비율: **1:1**
- 참고 이미지: `art/refs/slimelet.jpg`

```
Create a set of 4 separate pictures of the same single character from the reference image, the tiny magenta slime, with a different pose in each picture. Picture 1: squashed flat before a hop. Picture 2: stretched tall in the middle of a hop. Picture 3: dented by a hit, eyes shut. Picture 4: melted into a flat puddle, dizzy. Each picture is a separate full image, never a collage, never a grid, never several poses in one picture. Facing the viewer. In all 4 pictures keep exactly the same face, colors, clothes, equipment, body proportions and drawing size as the reference, change only the pose. Exactly one character per picture. Pixel art game sprite with crisp square pixels, thick dark outline, flat shading, limited color palette, chibi proportions with a big head and a short body. Full body, nothing cut off, centered, large, filling about 80 percent of the picture. Plain pure white background, all four corners empty, no shadow, no text, no flying projectiles, no motion lines.
```

<sub>적용(Claude용): `npm run sprite -- <그림> slimelet_<atk|atk2|hurt|down|walk1|walk2> --px <원본px/게임px> --cx <몸 중심 x>`</sub>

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

# 용사 추가 동작

가장 나중에 주셔도 됩니다. 지금은 공격 자세가 한 장뿐이라(기사만 두 장), **준비 → 끝 동작, 맞는 자세, 승리 자세**가 있으면 훨씬 부드러워집니다. 자주 쓰는 용사부터 주세요.

## 62. 기사 추가

- 비율: **1:1**
- 참고 이미지: `art/refs/knight.jpg`

```
Create a set of 4 separate pictures of the same single character from the reference image, the silver armored knight with the blue shield, with a different pose in each picture. Picture 1: short sword pulled back behind his shoulder, about to swing. Picture 2: short sword swung all the way down, body leaning forward. Picture 3: flinching backward from a hit, eyes shut. Picture 4: cheering in victory with one arm raised high, smiling. Each picture is a separate full image, never a collage, never a grid, never several poses in one picture. Body turned to the right. In all 4 pictures keep exactly the same face, colors, clothes, equipment, body proportions and drawing size as the reference, change only the pose. Exactly one character per picture. Pixel art game sprite with crisp square pixels, thick dark outline, flat shading, limited color palette, chibi proportions with a big head and a short body. Full body, nothing cut off, centered, large, filling about 80 percent of the picture. Plain pure white background, all four corners empty, no shadow, no text, no flying projectiles, no motion lines.
```

<sub>적용(Claude용): `npm run sprite -- <그림> knight_<atk0|atk|hurt|win> --px <원본px/게임px> --cx <몸 중심 x>`</sub>

## 63. 궁수 추가

- 비율: **1:1**
- 참고 이미지: `art/refs/archer.jpg`

```
Create a set of 4 separate pictures of the same single character from the reference image, the green hooded archer, with a different pose in each picture. Picture 1: pulling an arrow from the quiver, bow lowered. Picture 2: bow arm stretched forward right after releasing the arrow, string hand open. Picture 3: flinching backward from a hit, eyes shut. Picture 4: cheering in victory with one arm raised high, smiling. Each picture is a separate full image, never a collage, never a grid, never several poses in one picture. Body turned to the right. In all 4 pictures keep exactly the same face, colors, clothes, equipment, body proportions and drawing size as the reference, change only the pose. Exactly one character per picture. Pixel art game sprite with crisp square pixels, thick dark outline, flat shading, limited color palette, chibi proportions with a big head and a short body. Full body, nothing cut off, centered, large, filling about 80 percent of the picture. Plain pure white background, all four corners empty, no shadow, no text, no flying projectiles, no motion lines.
```

<sub>적용(Claude용): `npm run sprite -- <그림> archer_<atk0|atk|hurt|win> --px <원본px/게임px> --cx <몸 중심 x>`</sub>

## 64. 창병 추가

- 비율: **1:1**
- 참고 이미지: `art/refs/spear.jpg`

```
Create a set of 4 separate pictures of the same single character from the reference image, the spearman in the red tunic, with a different pose in each picture. Picture 1: spear pulled far back beside his hip, knees bent. Picture 2: spear thrust fully forward, body stretched out. Picture 3: flinching backward from a hit, eyes shut. Picture 4: cheering in victory with one arm raised high, smiling. Each picture is a separate full image, never a collage, never a grid, never several poses in one picture. Body turned to the right. In all 4 pictures keep exactly the same face, colors, clothes, equipment, body proportions and drawing size as the reference, change only the pose. Exactly one character per picture. Pixel art game sprite with crisp square pixels, thick dark outline, flat shading, limited color palette, chibi proportions with a big head and a short body. Full body, nothing cut off, centered, large, filling about 80 percent of the picture. Plain pure white background, all four corners empty, no shadow, no text, no flying projectiles, no motion lines.
```

<sub>적용(Claude용): `npm run sprite -- <그림> spear_<atk0|atk|hurt|win> --px <원본px/게임px> --cx <몸 중심 x>`</sub>

## 65. 사제 추가

- 비율: **1:1**
- 참고 이미지: `art/refs/priest.jpg`

```
Create a set of 4 separate pictures of the same single character from the reference image, the blonde priestess in white, with a different pose in each picture. Picture 1: holding the golden cross staff close to her chest, head bowed. Picture 2: staff raised high, the cross glowing brightly, eyes open. Picture 3: flinching backward from a hit, eyes shut. Picture 4: cheering in victory with one arm raised high, smiling. Each picture is a separate full image, never a collage, never a grid, never several poses in one picture. Body turned to the right. In all 4 pictures keep exactly the same face, colors, clothes, equipment, body proportions and drawing size as the reference, change only the pose. Exactly one character per picture. Pixel art game sprite with crisp square pixels, thick dark outline, flat shading, limited color palette, chibi proportions with a big head and a short body. Full body, nothing cut off, centered, large, filling about 80 percent of the picture. Plain pure white background, all four corners empty, no shadow, no text, no flying projectiles, no motion lines.
```

<sub>적용(Claude용): `npm run sprite -- <그림> priest_<atk0|atk|hurt|win> --px <원본px/게임px> --cx <몸 중심 x>`</sub>

## 66. 마법사 추가

- 비율: **1:1**
- 참고 이미지: `art/refs/mage.jpg`

```
Create a set of 4 separate pictures of the same single character from the reference image, the white bearded wizard in the purple robe, with a different pose in each picture. Picture 1: staff pulled back, the cyan orb starting to glow. Picture 2: staff pushed forward, robe and beard blown back. Picture 3: flinching backward from a hit, eyes shut. Picture 4: cheering in victory with one arm raised high, smiling. Each picture is a separate full image, never a collage, never a grid, never several poses in one picture. Body turned to the right. In all 4 pictures keep exactly the same face, colors, clothes, equipment, body proportions and drawing size as the reference, change only the pose. Exactly one character per picture. Pixel art game sprite with crisp square pixels, thick dark outline, flat shading, limited color palette, chibi proportions with a big head and a short body. Full body, nothing cut off, centered, large, filling about 80 percent of the picture. Plain pure white background, all four corners empty, no shadow, no text, no flying projectiles, no motion lines.
```

<sub>적용(Claude용): `npm run sprite -- <그림> mage_<atk0|atk|hurt|win> --px <원본px/게임px> --cx <몸 중심 x>`</sub>

## 67. 폭탄병 추가

- 비율: **1:1**
- 참고 이미지: `art/refs/bomber.jpg`

```
Create a set of 4 separate pictures of the same single character from the reference image, the bomber with goggles, with a different pose in each picture. Picture 1: lighting the fuse of the round bomb held in one hand. Picture 2: empty hand stretched forward right after throwing, no bomb. Picture 3: flinching backward from a hit, eyes shut. Picture 4: cheering in victory with one arm raised high, smiling. Each picture is a separate full image, never a collage, never a grid, never several poses in one picture. Body turned to the right. In all 4 pictures keep exactly the same face, colors, clothes, equipment, body proportions and drawing size as the reference, change only the pose. Exactly one character per picture. Pixel art game sprite with crisp square pixels, thick dark outline, flat shading, limited color palette, chibi proportions with a big head and a short body. Full body, nothing cut off, centered, large, filling about 80 percent of the picture. Plain pure white background, all four corners empty, no shadow, no text, no flying projectiles, no motion lines.
```

<sub>적용(Claude용): `npm run sprite -- <그림> bomber_<atk0|atk|hurt|win> --px <원본px/게임px> --cx <몸 중심 x>`</sub>

## 68. 음유시인 추가

- 비율: **1:1**
- 참고 이미지: `art/refs/bard.jpg`

```
Create a set of 4 separate pictures of the same single character from the reference image, the bard with the orange cap and lute, with a different pose in each picture. Picture 1: strumming hand raised above the lute. Picture 2: leaning back, playing the lute with closed eyes. Picture 3: flinching backward from a hit, eyes shut. Picture 4: cheering in victory with one arm raised high, smiling. Each picture is a separate full image, never a collage, never a grid, never several poses in one picture. Body turned to the right. In all 4 pictures keep exactly the same face, colors, clothes, equipment, body proportions and drawing size as the reference, change only the pose. Exactly one character per picture. Pixel art game sprite with crisp square pixels, thick dark outline, flat shading, limited color palette, chibi proportions with a big head and a short body. Full body, nothing cut off, centered, large, filling about 80 percent of the picture. Plain pure white background, all four corners empty, no shadow, no text, no flying projectiles, no motion lines.
```

<sub>적용(Claude용): `npm run sprite -- <그림> bard_<atk0|atk|hurt|win> --px <원본px/게임px> --cx <몸 중심 x>`</sub>

## 69. 빙결사 추가

- 비율: **1:1**
- 참고 이미지: `art/refs/frost.jpg`

```
Create a set of 4 separate pictures of the same single character from the reference image, the ice mage in the blue hood, with a different pose in each picture. Picture 1: ice crystal staff pulled back, the crystal dim. Picture 2: staff swept forward, the crystal shining, robe blown back. Picture 3: flinching backward from a hit, eyes shut. Picture 4: cheering in victory with one arm raised high, smiling. Each picture is a separate full image, never a collage, never a grid, never several poses in one picture. Body turned to the right. In all 4 pictures keep exactly the same face, colors, clothes, equipment, body proportions and drawing size as the reference, change only the pose. Exactly one character per picture. Pixel art game sprite with crisp square pixels, thick dark outline, flat shading, limited color palette, chibi proportions with a big head and a short body. Full body, nothing cut off, centered, large, filling about 80 percent of the picture. Plain pure white background, all four corners empty, no shadow, no text, no flying projectiles, no motion lines.
```

<sub>적용(Claude용): `npm run sprite -- <그림> frost_<atk0|atk|hurt|win> --px <원본px/게임px> --cx <몸 중심 x>`</sub>

## 70. 철벽 가드 추가

- 비율: **1:1**
- 참고 이미지: `art/refs/guard.jpg`

```
Create a set of 4 separate pictures of the same single character from the reference image, the guardian in golden armor with the lion shield, with a different pose in each picture. Picture 1: crouching behind the huge shield, ready to bash. Picture 2: shield pushed fully forward, back leg stretched. Picture 3: flinching backward from a hit, eyes shut. Picture 4: cheering in victory with one arm raised high, smiling. Each picture is a separate full image, never a collage, never a grid, never several poses in one picture. Body turned to the right. In all 4 pictures keep exactly the same face, colors, clothes, equipment, body proportions and drawing size as the reference, change only the pose. Exactly one character per picture. Pixel art game sprite with crisp square pixels, thick dark outline, flat shading, limited color palette, chibi proportions with a big head and a short body. Full body, nothing cut off, centered, large, filling about 80 percent of the picture. Plain pure white background, all four corners empty, no shadow, no text, no flying projectiles, no motion lines.
```

<sub>적용(Claude용): `npm run sprite -- <그림> guard_<atk0|atk|hurt|win> --px <원본px/게임px> --cx <몸 중심 x>`</sub>

## 71. 저격수 추가

- 비율: **1:1**
- 참고 이미지: `art/refs/sniper.jpg`

```
Create a set of 4 separate pictures of the same single character from the reference image, the marksman in the black hood, with a different pose in each picture. Picture 1: loading the crossbow, looking down at it. Picture 2: crossbow kicked upward by the recoil after a shot. Picture 3: flinching backward from a hit, eyes shut. Picture 4: cheering in victory with one arm raised high, smiling. Each picture is a separate full image, never a collage, never a grid, never several poses in one picture. Body turned to the right. In all 4 pictures keep exactly the same face, colors, clothes, equipment, body proportions and drawing size as the reference, change only the pose. Exactly one character per picture. Pixel art game sprite with crisp square pixels, thick dark outline, flat shading, limited color palette, chibi proportions with a big head and a short body. Full body, nothing cut off, centered, large, filling about 80 percent of the picture. Plain pure white background, all four corners empty, no shadow, no text, no flying projectiles, no motion lines.
```

<sub>적용(Claude용): `npm run sprite -- <그림> sniper_<atk0|atk|hurt|win> --px <원본px/게임px> --cx <몸 중심 x>`</sub>

## 72. 쌍둥이 검사 추가

- 비율: **1:1**
- 참고 이미지: `art/refs/twin.jpg`

```
Create a set of 4 separate pictures of the same single character from the reference image, the black haired swordsman in the cyan tunic, with a different pose in each picture. Picture 1: sword held low behind him, about to dash. Picture 2: sword swung upward at the end of a slash, scarf flying. Picture 3: flinching backward from a hit, eyes shut. Picture 4: cheering in victory with one arm raised high, smiling. Each picture is a separate full image, never a collage, never a grid, never several poses in one picture. Body turned to the right. In all 4 pictures keep exactly the same face, colors, clothes, equipment, body proportions and drawing size as the reference, change only the pose. Exactly one character per picture. Pixel art game sprite with crisp square pixels, thick dark outline, flat shading, limited color palette, chibi proportions with a big head and a short body. Full body, nothing cut off, centered, large, filling about 80 percent of the picture. Plain pure white background, all four corners empty, no shadow, no text, no flying projectiles, no motion lines.
```

<sub>적용(Claude용): `npm run sprite -- <그림> twin_<atk0|atk|hurt|win> --px <원본px/게임px> --cx <몸 중심 x>`</sub>

## 73. 점성술사 추가

- 비율: **1:1**
- 참고 이미지: `art/refs/oracle.jpg`

```
Create a set of 4 separate pictures of the same single character from the reference image, the astrologer with the star hat, with a different pose in each picture. Picture 1: golden star staff held close, eyes closed. Picture 2: staff pointed at the sky, the star shining brightly. Picture 3: flinching backward from a hit, eyes shut. Picture 4: cheering in victory with one arm raised high, smiling. Each picture is a separate full image, never a collage, never a grid, never several poses in one picture. Body turned to the right. In all 4 pictures keep exactly the same face, colors, clothes, equipment, body proportions and drawing size as the reference, change only the pose. Exactly one character per picture. Pixel art game sprite with crisp square pixels, thick dark outline, flat shading, limited color palette, chibi proportions with a big head and a short body. Full body, nothing cut off, centered, large, filling about 80 percent of the picture. Plain pure white background, all four corners empty, no shadow, no text, no flying projectiles, no motion lines.
```

<sub>적용(Claude용): `npm run sprite -- <그림> oracle_<atk0|atk|hurt|win> --px <원본px/게임px> --cx <몸 중심 x>`</sub>

## 74. 용기사 추가

- 비율: **1:1**
- 참고 이미지: `art/refs/dragon.jpg`

```
Create a set of 4 separate pictures of the same single character from the reference image, the crimson dragon knight, with a different pose in each picture. Picture 1: flaming lance pulled back, crouching. Picture 2: flaming lance thrust all the way forward, cape flying. Picture 3: flinching backward from a hit, eyes shut. Picture 4: cheering in victory with one arm raised high, smiling. Each picture is a separate full image, never a collage, never a grid, never several poses in one picture. Body turned to the right. In all 4 pictures keep exactly the same face, colors, clothes, equipment, body proportions and drawing size as the reference, change only the pose. Exactly one character per picture. Pixel art game sprite with crisp square pixels, thick dark outline, flat shading, limited color palette, chibi proportions with a big head and a short body. Full body, nothing cut off, centered, large, filling about 80 percent of the picture. Plain pure white background, all four corners empty, no shadow, no text, no flying projectiles, no motion lines.
```

<sub>적용(Claude용): `npm run sprite -- <그림> dragon_<atk0|atk|hurt|win> --px <원본px/게임px> --cx <몸 중심 x>`</sub>

## 75. 균열의 아이 추가

- 비율: **1:1**
- 참고 이미지: `art/refs/riftchild.jpg`

```
Create a set of 4 separate pictures of the same single character from the reference image, the lilac haired child in the violet star robe, with a different pose in each picture. Picture 1: hands held together, a small cyan light between the palms. Picture 2: arms spread wide, hair and robe blown up by rift energy. Picture 3: flinching backward from a hit, eyes shut. Picture 4: cheering in victory with one arm raised high, smiling. Each picture is a separate full image, never a collage, never a grid, never several poses in one picture. Body turned to the right. In all 4 pictures keep exactly the same face, colors, clothes, equipment, body proportions and drawing size as the reference, change only the pose. Exactly one character per picture. Pixel art game sprite with crisp square pixels, thick dark outline, flat shading, limited color palette, chibi proportions with a big head and a short body. Full body, nothing cut off, centered, large, filling about 80 percent of the picture. Plain pure white background, all four corners empty, no shadow, no text, no flying projectiles, no motion lines.
```

<sub>적용(Claude용): `npm run sprite -- <그림> riftchild_<atk0|atk|hurt|win> --px <원본px/게임px> --cx <몸 중심 x>`</sub>

---

## 확인해 주세요

드리미나 요금제에서 만든 그림을 **상업적으로 써도 되는지** 이용약관을 한 번 확인해 주세요. 실제 게임·애니 캐릭터 이름은 프롬프트에 넣지 마세요.
