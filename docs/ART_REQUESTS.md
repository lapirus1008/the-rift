<!-- tools/art-requests.mjs 가 만든 파일. 고칠 때는 그 파일을 고치고 node tools/art-requests.mjs -->
# 이미지 요청서 (v0.6.1)

회색 상자 안의 글을 통째로 붙여넣고, 나온 그림을 **번호와 함께** 채팅에 올려 주세요. 한꺼번에 안 주셔도 됩니다.
11번부터는 예전 요청서와 번호가 다릅니다. 이 문서를 기준으로 해 주세요.

## 만드는 법

- **한 번에 한 번호씩** 만들고, 그 번호의 **참고 이미지 한 장만** 첨부합니다. 예전 시트(여러 명이 든 그림)는 붙이지 마세요.
- 여러 장이 나오면 마음에 드는 **한 장만** 골라 번호와 함께 올려 주세요. 고르기 어려우면 다 올려 주셔도 됩니다.
- 구석의 옅은 워터마크나 작은 "AI" 표시는 **그대로 두세요**. 캐릭터와 겹치지만 않으면 제가 잘라냅니다.
- 다시 뽑을 그림: 두 명 이상 나옴 / 몸이나 무기가 잘림 / 흰 배경이 아님(캐릭터만) / 공격 자세인데 다른 사람처럼 보임 / 배경 한가운데에 물건이나 캐릭터가 있음

## 급한 순서

| 번호 | 내용 | 장수 |
|---|---|---|
| 1 | 새 몬스터 4종 | 완료 |
| 2~3 | 보스 | 2 |
| 4~10 | 배경 | 7 |
| 11~24 | 용사 공격 자세 | 14 |
| 25~34 | 몬스터 공격 자세 | 10 |
| 35~36 | 소환 연출 | 2 |

---

# 보스

지금은 기존 그림을 바꿔 만든 임시 그림이라 가장 먼저 필요합니다.

## 2. 해골왕

- 비율: **1:1**
- 참고 이미지: `art/refs/golem.jpg`

```
One single monster, alone in the picture: an undead skeleton king with a cracked golden crown, a torn royal purple cape, glowing green eye sockets and green light between his ribs, both hands resting on a massive bone greatsword planted in front of him. Pixel art game sprite with crisp square pixels, thick dark outline, flat shading, limited color palette, chibi proportions with a big head and a short body. Use the reference image only for the drawing style and pixel size, do not draw the stone golem from it. Clear bright highlights so it stays readable on a dark battlefield. Full body, nothing cut off, centered, large, filling about 80 percent of the picture. Plain pure white background, all four corners empty, no shadow, no text.
```

<sub>적용(Claude용): `npm run sprite -- <그림> boneking --size 128 --colors 40`</sub>

## 3. 심연의 눈

- 비율: **1:1**
- 참고 이미지: `art/refs/golem.jpg`

```
One single monster, alone in the picture: a floating abyss eye, one giant glowing crimson eyeball with a vertical slit pupil, wrapped in purple flesh with small sharp teeth around the eye and eight short curling tentacles. Pixel art game sprite with crisp square pixels, thick dark outline, flat shading, limited color palette. Use the reference image only for the drawing style and pixel size, do not draw the stone golem from it. Clear bright highlights so it stays readable on a dark battlefield. Full body, nothing cut off, centered, large, filling about 80 percent of the picture. Plain pure white background, all four corners empty, no shadow, no text.
```

<sub>적용(Claude용): `npm run sprite -- <그림> voideye --size 128 --colors 40`</sub>

---

# 배경

참고 이미지를 붙이지 마세요. 지금은 코드로 그린 임시 배경입니다.

## 4. 균열 입구

- 비율: **9:16**
- 참고 이미지: 없음

```
Empty battlefield floor for a vertical mobile game, seen from high above, 9:16. Ancient purple stone tiles with small cracks and a little moss, calm, dark, even and low contrast across the whole center and lower half. Broken stone gate pillars only along the left and right borders. A narrow glowing rift crack in a dark sky across the very top edge. Violet light. Detailed pixel art with crisp square pixels. Deserted scenery only, no text.
```

<sub>적용(Claude용): `npm run bg -- <그림> ch1`</sub>

## 5. 해골 회랑

- 비율: **9:16**
- 참고 이미지: 없음

```
Empty battlefield floor for a vertical mobile game, seen from high above, 9:16. Cracked grey-green marble tiles, calm, dark, even and low contrast across the whole center and lower half. Old bones and lit candles only along the left and right borders. A narrow glowing rift crack in a dark sky across the very top edge. Pale green ghost light. Detailed pixel art with crisp square pixels. Deserted scenery only, no text.
```

<sub>적용(Claude용): `npm run bg -- <그림> ch2`</sub>

## 6. 박쥐 동굴

- 비율: **9:16**
- 참고 이미지: 없음

```
Empty battlefield floor for a vertical mobile game, seen from high above, 9:16. Deep blue cave rock floor, calm, dark, even and low contrast across the whole center and lower half. Wet rocks, stalagmites and glowing cyan mushrooms only along the left and right borders. A narrow glowing rift crack in a dark sky across the very top edge. Cold cyan light. Detailed pixel art with crisp square pixels. Deserted scenery only, no text.
```

<sub>적용(Claude용): `npm run bg -- <그림> ch3`</sub>

## 7. 오크 전초기지

- 비율: **9:16**
- 참고 이미지: 없음

```
Empty battlefield floor for a vertical mobile game, seen from high above, 9:16. Dry reddish brown packed dirt, calm, dark, even and low contrast across the whole center and lower half. Wooden spiked palisades, torches and tattered war banners only along the left and right borders. A narrow glowing rift crack in a dark sky across the very top edge. Warm orange fire light. Detailed pixel art with crisp square pixels. Deserted scenery only, no text.
```

<sub>적용(Claude용): `npm run bg -- <그림> ch4`</sub>

## 8. 공허의 숲

- 비율: **9:16**
- 참고 이미지: 없음

```
Empty battlefield floor for a vertical mobile game, seen from high above, 9:16. Dark teal forest ground, calm, dark, even and low contrast across the whole center and lower half. Twisted leafless trees and glowing teal roots only along the left and right borders. A narrow glowing rift crack in a dark sky across the very top edge. Dim teal light with drifting spores. Detailed pixel art with crisp square pixels. Deserted scenery only, no text.
```

<sub>적용(Claude용): `npm run bg -- <그림> ch5`</sub>

## 9. 균열의 심장

- 비율: **9:16**
- 참고 이미지: 없음

```
Empty battlefield floor for a vertical mobile game, seen from high above, 9:16. Black volcanic rock with thin crimson veins, calm, dark, even and low contrast across the whole center and lower half. Large glowing crimson crystals only along the left and right borders. A narrow glowing rift crack in a dark sky across the very top edge. Intense red light. Detailed pixel art with crisp square pixels. Deserted scenery only, no text.
```

<sub>적용(Claude용): `npm run bg -- <그림> ch6`</sub>

## 10. 무한 균열

- 비율: **9:16**
- 참고 이미지: 없음

```
Empty battlefield floor for a vertical mobile game, seen from high above, 9:16. Smooth obsidian platform with a faint golden rune circle, calm, dark, even and low contrast across the whole center and lower half. Stars and golden nebula of deep space only along the left and right borders. A narrow glowing rift crack in a dark sky across the very top edge. Soft golden light. Detailed pixel art with crisp square pixels. Deserted scenery only, no text.
```

<sub>적용(Claude용): `npm run bg -- <그림> endless`</sub>

---

# 용사 공격 자세

한 장씩 들어오는 대로 그 용사만 먼저 움직임이 좋아집니다. 자주 쓰는 용사부터 주셔도 됩니다.

## 11. 기사

- 비율: **1:1**
- 참고 이미지: `art/refs/knight.jpg`

```
Redraw the one character from the reference image in a new action pose: the silver armored knight, swinging his short sword forward with the blue shield raised. Body turned to the right. Keep exactly the same face, colors, clothes, equipment and body proportions as the reference, change only the pose. One single character, alone in the picture. Compact pose that fits inside a square. Pixel art game sprite with crisp square pixels, thick dark outline, flat shading, limited color palette, chibi proportions with a big head and a short body. Full body, nothing cut off, centered, large, filling about 80 percent of the picture. Plain pure white background, all four corners empty, no shadow, no text, no flying projectiles, no motion lines.
```

<sub>적용(Claude용): `npm run sprite -- <그림> knight_atk`</sub>

## 12. 궁수

- 비율: **1:1**
- 참고 이미지: `art/refs/archer.jpg`

```
Redraw the one character from the reference image in a new action pose: the green hooded archer, bow fully drawn with an arrow on the string. Body turned to the right. Keep exactly the same face, colors, clothes, equipment and body proportions as the reference, change only the pose. One single character, alone in the picture. Compact pose that fits inside a square. Pixel art game sprite with crisp square pixels, thick dark outline, flat shading, limited color palette, chibi proportions with a big head and a short body. Full body, nothing cut off, centered, large, filling about 80 percent of the picture. Plain pure white background, all four corners empty, no shadow, no text, no flying projectiles, no motion lines.
```

<sub>적용(Claude용): `npm run sprite -- <그림> archer_atk`</sub>

## 13. 창병

- 비율: **1:1**
- 참고 이미지: `art/refs/spear.jpg`

```
Redraw the one character from the reference image in a new action pose: the spearman in the red tunic, lunging and thrusting his spear forward. Body turned to the right. Keep exactly the same face, colors, clothes, equipment and body proportions as the reference, change only the pose. One single character, alone in the picture. Compact pose that fits inside a square. Pixel art game sprite with crisp square pixels, thick dark outline, flat shading, limited color palette, chibi proportions with a big head and a short body. Full body, nothing cut off, centered, large, filling about 80 percent of the picture. Plain pure white background, all four corners empty, no shadow, no text, no flying projectiles, no motion lines.
```

<sub>적용(Claude용): `npm run sprite -- <그림> spear_atk`</sub>

## 14. 사제

- 비율: **1:1**
- 참고 이미지: `art/refs/priest.jpg`

```
Redraw the one character from the reference image in a new action pose: the blonde priestess in white, lifting her golden cross staff high, eyes closed in prayer. Body turned to the right. Keep exactly the same face, colors, clothes, equipment and body proportions as the reference, change only the pose. One single character, alone in the picture. Compact pose that fits inside a square. Pixel art game sprite with crisp square pixels, thick dark outline, flat shading, limited color palette, chibi proportions with a big head and a short body. Full body, nothing cut off, centered, large, filling about 80 percent of the picture. Plain pure white background, all four corners empty, no shadow, no text, no flying projectiles, no motion lines.
```

<sub>적용(Claude용): `npm run sprite -- <그림> priest_atk`</sub>

## 15. 마법사

- 비율: **1:1**
- 참고 이미지: `art/refs/mage.jpg`

```
Redraw the one character from the reference image in a new action pose: the white bearded wizard in the purple robe, thrusting his staff forward, the cyan orb shining brightly. Body turned to the right. Keep exactly the same face, colors, clothes, equipment and body proportions as the reference, change only the pose. One single character, alone in the picture. Compact pose that fits inside a square. Pixel art game sprite with crisp square pixels, thick dark outline, flat shading, limited color palette, chibi proportions with a big head and a short body. Full body, nothing cut off, centered, large, filling about 80 percent of the picture. Plain pure white background, all four corners empty, no shadow, no text, no flying projectiles, no motion lines.
```

<sub>적용(Claude용): `npm run sprite -- <그림> mage_atk`</sub>

## 16. 폭탄병

- 비율: **1:1**
- 참고 이미지: `art/refs/bomber.jpg`

```
Redraw the one character from the reference image in a new action pose: the bomber with goggles, holding the lit round bomb over his head, about to throw it. Body turned to the right. Keep exactly the same face, colors, clothes, equipment and body proportions as the reference, change only the pose. One single character, alone in the picture. Compact pose that fits inside a square. Pixel art game sprite with crisp square pixels, thick dark outline, flat shading, limited color palette, chibi proportions with a big head and a short body. Full body, nothing cut off, centered, large, filling about 80 percent of the picture. Plain pure white background, all four corners empty, no shadow, no text, no flying projectiles, no motion lines.
```

<sub>적용(Claude용): `npm run sprite -- <그림> bomber_atk`</sub>

## 17. 음유시인

- 비율: **1:1**
- 참고 이미지: `art/refs/bard.jpg`

```
Redraw the one character from the reference image in a new action pose: the bard with the orange cap, strumming his lute with energy, mouth open singing. Body turned to the right. Keep exactly the same face, colors, clothes, equipment and body proportions as the reference, change only the pose. One single character, alone in the picture. Compact pose that fits inside a square. Pixel art game sprite with crisp square pixels, thick dark outline, flat shading, limited color palette, chibi proportions with a big head and a short body. Full body, nothing cut off, centered, large, filling about 80 percent of the picture. Plain pure white background, all four corners empty, no shadow, no text, no flying projectiles, no motion lines.
```

<sub>적용(Claude용): `npm run sprite -- <그림> bard_atk`</sub>

## 18. 빙결사

- 비율: **1:1**
- 참고 이미지: `art/refs/frost.jpg`

```
Redraw the one character from the reference image in a new action pose: the ice mage in the blue hood, pointing the ice crystal staff forward, the crystal glowing. Body turned to the right. Keep exactly the same face, colors, clothes, equipment and body proportions as the reference, change only the pose. One single character, alone in the picture. Compact pose that fits inside a square. Pixel art game sprite with crisp square pixels, thick dark outline, flat shading, limited color palette, chibi proportions with a big head and a short body. Full body, nothing cut off, centered, large, filling about 80 percent of the picture. Plain pure white background, all four corners empty, no shadow, no text, no flying projectiles, no motion lines.
```

<sub>적용(Claude용): `npm run sprite -- <그림> frost_atk`</sub>

## 19. 철벽 가드

- 비율: **1:1**
- 참고 이미지: `art/refs/guard.jpg`

```
Redraw the one character from the reference image in a new action pose: the guardian in golden armor, slamming his huge lion shield forward. Body turned to the right. Keep exactly the same face, colors, clothes, equipment and body proportions as the reference, change only the pose. One single character, alone in the picture. Compact pose that fits inside a square. Pixel art game sprite with crisp square pixels, thick dark outline, flat shading, limited color palette, chibi proportions with a big head and a short body. Full body, nothing cut off, centered, large, filling about 80 percent of the picture. Plain pure white background, all four corners empty, no shadow, no text, no flying projectiles, no motion lines.
```

<sub>적용(Claude용): `npm run sprite -- <그림> guard_atk`</sub>

## 20. 저격수

- 비율: **1:1**
- 참고 이미지: `art/refs/sniper.jpg`

```
Redraw the one character from the reference image in a new action pose: the marksman in the black hood, aiming his crossbow, held level at eye height. Body turned to the right. Keep exactly the same face, colors, clothes, equipment and body proportions as the reference, change only the pose. One single character, alone in the picture. Compact pose that fits inside a square. Pixel art game sprite with crisp square pixels, thick dark outline, flat shading, limited color palette, chibi proportions with a big head and a short body. Full body, nothing cut off, centered, large, filling about 80 percent of the picture. Plain pure white background, all four corners empty, no shadow, no text, no flying projectiles, no motion lines.
```

<sub>적용(Claude용): `npm run sprite -- <그림> sniper_atk`</sub>

## 21. 쌍둥이 검사

- 비율: **1:1**
- 참고 이미지: `art/refs/twin.jpg`

```
Redraw the one character from the reference image in a new action pose: the black haired swordsman in the cyan tunic, slashing forward with his sword, scarf flying back. Body turned to the right. Keep exactly the same face, colors, clothes, equipment and body proportions as the reference, change only the pose. One single character, alone in the picture. Compact pose that fits inside a square. Pixel art game sprite with crisp square pixels, thick dark outline, flat shading, limited color palette, chibi proportions with a big head and a short body. Full body, nothing cut off, centered, large, filling about 80 percent of the picture. Plain pure white background, all four corners empty, no shadow, no text, no flying projectiles, no motion lines.
```

<sub>적용(Claude용): `npm run sprite -- <그림> twin_atk`</sub>

## 22. 점성술사

- 비율: **1:1**
- 참고 이미지: `art/refs/oracle.jpg`

```
Redraw the one character from the reference image in a new action pose: the astrologer with the star hat, raising the golden star staff high, the star glowing. Body turned to the right. Keep exactly the same face, colors, clothes, equipment and body proportions as the reference, change only the pose. One single character, alone in the picture. Compact pose that fits inside a square. Pixel art game sprite with crisp square pixels, thick dark outline, flat shading, limited color palette, chibi proportions with a big head and a short body. Full body, nothing cut off, centered, large, filling about 80 percent of the picture. Plain pure white background, all four corners empty, no shadow, no text, no flying projectiles, no motion lines.
```

<sub>적용(Claude용): `npm run sprite -- <그림> oracle_atk`</sub>

## 23. 용기사

- 비율: **1:1**
- 참고 이미지: `art/refs/dragon.jpg`

```
Redraw the one character from the reference image in a new action pose: the crimson dragon knight, thrusting the flaming lance forward, cape flying back. Body turned to the right. Keep exactly the same face, colors, clothes, equipment and body proportions as the reference, change only the pose. One single character, alone in the picture. Compact pose that fits inside a square. Pixel art game sprite with crisp square pixels, thick dark outline, flat shading, limited color palette, chibi proportions with a big head and a short body. Full body, nothing cut off, centered, large, filling about 80 percent of the picture. Plain pure white background, all four corners empty, no shadow, no text, no flying projectiles, no motion lines.
```

<sub>적용(Claude용): `npm run sprite -- <그림> dragon_atk`</sub>

## 24. 균열의 아이

- 비율: **1:1**
- 참고 이미지: `art/refs/riftchild.jpg`

```
Redraw the one character from the reference image in a new action pose: the lilac haired child in the violet star robe, both hands pushed forward, cyan rift energy gathered in the palms. Body turned to the right. Keep exactly the same face, colors, clothes, equipment and body proportions as the reference, change only the pose. One single character, alone in the picture. Compact pose that fits inside a square. Pixel art game sprite with crisp square pixels, thick dark outline, flat shading, limited color palette, chibi proportions with a big head and a short body. Full body, nothing cut off, centered, large, filling about 80 percent of the picture. Plain pure white background, all four corners empty, no shadow, no text, no flying projectiles, no motion lines.
```

<sub>적용(Claude용): `npm run sprite -- <그림> riftchild_atk`</sub>

---

# 몬스터 공격 자세

없어도 지금처럼 몸으로 부딪치는 동작이 나옵니다.

## 25. 균열 슬라임

- 비율: **1:1**
- 참고 이미지: `art/refs/slime.jpg`

```
Redraw the one character from the reference image in a new action pose: the green slime with the purple crystal, jumping up with its mouth wide open. Facing the viewer. Keep exactly the same face, colors, clothes, equipment and body proportions as the reference, change only the pose. One single character, alone in the picture. Compact pose that fits inside a square. Pixel art game sprite with crisp square pixels, thick dark outline, flat shading, limited color palette, chibi proportions with a big head and a short body. Full body, nothing cut off, centered, large, filling about 80 percent of the picture. Plain pure white background, all four corners empty, no shadow, no text, no flying projectiles, no motion lines.
```

<sub>적용(Claude용): `npm run sprite -- <그림> slime_atk`</sub>

## 26. 고블린

- 비율: **1:1**
- 참고 이미지: `art/refs/goblin.jpg`

```
Redraw the one character from the reference image in a new action pose: the goblin, leaping and stabbing with the rusty dagger. Facing the viewer. Keep exactly the same face, colors, clothes, equipment and body proportions as the reference, change only the pose. One single character, alone in the picture. Compact pose that fits inside a square. Pixel art game sprite with crisp square pixels, thick dark outline, flat shading, limited color palette, chibi proportions with a big head and a short body. Full body, nothing cut off, centered, large, filling about 80 percent of the picture. Plain pure white background, all four corners empty, no shadow, no text, no flying projectiles, no motion lines.
```

<sub>적용(Claude용): `npm run sprite -- <그림> goblin_atk`</sub>

## 27. 해골 궁수

- 비율: **1:1**
- 참고 이미지: `art/refs/skeleton.jpg`

```
Redraw the one character from the reference image in a new action pose: the hooded skeleton archer, bow fully drawn with an arrow on the string. Facing the viewer. Keep exactly the same face, colors, clothes, equipment and body proportions as the reference, change only the pose. One single character, alone in the picture. Compact pose that fits inside a square. Pixel art game sprite with crisp square pixels, thick dark outline, flat shading, limited color palette, chibi proportions with a big head and a short body. Full body, nothing cut off, centered, large, filling about 80 percent of the picture. Plain pure white background, all four corners empty, no shadow, no text, no flying projectiles, no motion lines.
```

<sub>적용(Claude용): `npm run sprite -- <그림> skeleton_atk`</sub>

## 28. 공허 박쥐

- 비율: **1:1**
- 참고 이미지: `art/refs/bat.jpg`

```
Redraw the one character from the reference image in a new action pose: the purple bat, diving down with wings swept up and fangs open. Facing the viewer. Keep exactly the same face, colors, clothes, equipment and body proportions as the reference, change only the pose. One single character, alone in the picture. Compact pose that fits inside a square. Pixel art game sprite with crisp square pixels, thick dark outline, flat shading, limited color palette, chibi proportions with a big head and a short body. Full body, nothing cut off, centered, large, filling about 80 percent of the picture. Plain pure white background, all four corners empty, no shadow, no text, no flying projectiles, no motion lines.
```

<sub>적용(Claude용): `npm run sprite -- <그림> bat_atk`</sub>

## 29. 오크 전사

- 비율: **1:1**
- 참고 이미지: `art/refs/orc.jpg`

```
Redraw the one character from the reference image in a new action pose: the orc warrior, swinging his axe down from above his head, roaring. Facing the viewer. Keep exactly the same face, colors, clothes, equipment and body proportions as the reference, change only the pose. One single character, alone in the picture. Compact pose that fits inside a square. Pixel art game sprite with crisp square pixels, thick dark outline, flat shading, limited color palette, chibi proportions with a big head and a short body. Full body, nothing cut off, centered, large, filling about 80 percent of the picture. Plain pure white background, all four corners empty, no shadow, no text, no flying projectiles, no motion lines.
```

<sub>적용(Claude용): `npm run sprite -- <그림> orc_atk`</sub>

## 30. 균열 골렘

- 비율: **1:1**
- 참고 이미지: `art/refs/golem.jpg`

```
Redraw the one character from the reference image in a new action pose: the black stone golem, both massive fists raised above its head, about to smash down. Facing the viewer. Keep exactly the same face, colors, clothes, equipment and body proportions as the reference, change only the pose. One single character, alone in the picture. Compact pose that fits inside a square. Pixel art game sprite with crisp square pixels, thick dark outline, flat shading, limited color palette, chibi proportions with a big head and a short body. Full body, nothing cut off, centered, large, filling about 80 percent of the picture. Plain pure white background, all four corners empty, no shadow, no text, no flying projectiles, no motion lines.
```

<sub>적용(Claude용): `npm run sprite -- <그림> golem_atk`</sub>

## 31. 방패병

- 비율: **1:1**
- 참고 이미지: `art/refs/shielder.jpg`

```
Redraw the one character from the reference image in a new action pose: the orc guard behind the spiked tower shield, bashing forward with the shield, roaring. Facing the viewer. Keep exactly the same face, colors, clothes, equipment and body proportions as the reference, change only the pose. One single character, alone in the picture. Compact pose that fits inside a square. Pixel art game sprite with crisp square pixels, thick dark outline, flat shading, limited color palette, chibi proportions with a big head and a short body. Full body, nothing cut off, centered, large, filling about 80 percent of the picture. Plain pure white background, all four corners empty, no shadow, no text, no flying projectiles, no motion lines.
```

<sub>적용(Claude용): `npm run sprite -- <그림> shielder_atk`</sub>

## 32. 치유 주술사

- 비율: **1:1**
- 참고 이미지: `art/refs/shaman.jpg`

```
Redraw the one character from the reference image in a new action pose: the goblin shaman with the bone mask, raising the skull staff high, the green skull shining brightly. Facing the viewer. Keep exactly the same face, colors, clothes, equipment and body proportions as the reference, change only the pose. One single character, alone in the picture. Compact pose that fits inside a square. Pixel art game sprite with crisp square pixels, thick dark outline, flat shading, limited color palette, chibi proportions with a big head and a short body. Full body, nothing cut off, centered, large, filling about 80 percent of the picture. Plain pure white background, all four corners empty, no shadow, no text, no flying projectiles, no motion lines.
```

<sub>적용(Claude용): `npm run sprite -- <그림> shaman_atk`</sub>

## 33. 분열 슬라임

- 비율: **1:1**
- 참고 이미지: `art/refs/splitter.jpg`

```
Redraw the one character from the reference image in a new action pose: the big cracked magenta slime, stretching upward to slam down, the crack opening wide. Facing the viewer. Keep exactly the same face, colors, clothes, equipment and body proportions as the reference, change only the pose. One single character, alone in the picture. Compact pose that fits inside a square. Pixel art game sprite with crisp square pixels, thick dark outline, flat shading, limited color palette, chibi proportions with a big head and a short body. Full body, nothing cut off, centered, large, filling about 80 percent of the picture. Plain pure white background, all four corners empty, no shadow, no text, no flying projectiles, no motion lines.
```

<sub>적용(Claude용): `npm run sprite -- <그림> splitter_atk`</sub>

## 34. 새끼 슬라임

- 비율: **1:1**
- 참고 이미지: `art/refs/slimelet.jpg`

```
Redraw the one character from the reference image in a new action pose: the tiny magenta slime, jumping and biting, mouth wide open. Facing the viewer. Keep exactly the same face, colors, clothes, equipment and body proportions as the reference, change only the pose. One single character, alone in the picture. Compact pose that fits inside a square. Pixel art game sprite with crisp square pixels, thick dark outline, flat shading, limited color palette, chibi proportions with a big head and a short body. Full body, nothing cut off, centered, large, filling about 80 percent of the picture. Plain pure white background, all four corners empty, no shadow, no text, no flying projectiles, no motion lines.
```

<sub>적용(Claude용): `npm run sprite -- <그림> slimelet_atk`</sub>

---

# 소환 연출

아직 이 그림을 쓰는 화면이 없습니다. 그림이 오면 소환 화면에 넣습니다. 가장 나중에 주세요.

## 35. 용기사

- 비율: **9:16**
- 참고 이미지: `art/refs/dragon.jpg`

```
One single character, alone in the picture: the crimson dragon knight from the reference image, same face, horned dragon helmet, red scale armor and flaming lance, with a huge fire dragon spirit behind him. Vertical 9:16 pixel art splash illustration, dynamic heroic pose, face clearly visible in the upper half, dramatic rim light, golden particles, dark purple rift background, highly detailed crisp pixel art, no text, no frame.
```

<sub>적용(Claude용): `npm run bg -- <그림> splash_dragon`</sub>

## 36. 균열의 아이

- 비율: **9:16**
- 참고 이미지: `art/refs/riftchild.jpg`

```
One single character, alone in the picture: the lilac haired child from the reference image, same face and violet star robe, floating, cyan rift energy and crystal shards swirling around, a giant broken rift ring behind. Vertical 9:16 pixel art splash illustration, dynamic heroic pose, face clearly visible in the upper half, dramatic rim light, golden particles, dark purple rift background, highly detailed crisp pixel art, no text, no frame.
```

<sub>적용(Claude용): `npm run bg -- <그림> splash_riftchild`</sub>

---

## 확인해 주세요

드리미나 요금제에서 만든 그림을 **상업적으로 써도 되는지** 이용약관을 한 번 확인해 주세요. 실제 게임·애니 캐릭터 이름은 프롬프트에 넣지 마세요.
