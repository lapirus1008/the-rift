# 이미지 요청서 (v0.6)

드리미나에 **회색 상자 안의 글을 통째로** 붙여넣고, 나온 그림을 채팅에 올려 주세요. 파일 이름은 몰라도 되니 **번호만** 적어 주시면 됩니다.
한꺼번에 안 주셔도 됩니다. 그림이 없는 자리는 임시 그림으로 돌아갑니다.

## 공통 규칙

- 캐릭터 시트: 비율 **1:1**, 적어 둔 **참고 이미지**를 꼭 함께 첨부
- 배경: 비율 **9:16**, 참고 이미지 없이
- 이런 그림은 다시 뽑기: 캐릭터끼리 붙음 / 글자가 들어감 / 배경이 흰색이 아님(캐릭터 시트만) / 같은 캐릭터로 보이지 않음(공격 자세 시트만)

## 급한 순서

| 순서 | 번호 | 내용 | 장수 | 없으면 |
|---|---|---|---|---|
| 1 | 1~3 | 새 몬스터 4종, 새 보스 2종 | 3 | 기존 그림의 색을 바꾼 임시 그림 |
| 2 | 4~10 | 챕터 배경 6장 + 무한 균열 배경 | 7 | 코드로 그린 임시 배경 |
| 3 | 11~15 | 용사·몬스터 공격 자세 (움직임이 가장 크게 좋아짐) | 5 | 지금처럼 몸통 박치기만 |
| 4 | 16 | 새 몬스터 공격 자세 (1번 그림이 나온 뒤) | 1 | 위와 같음 |
| 5 | 17~18 | 전설 용사 소환 연출용 큰 그림 | 2 | 지금의 작은 그림 확대 |

---

## 1. 새 몬스터 4종 (방패병 · 치유 주술사 · 분열 슬라임 · 새끼 슬라임)

- 비율: **1:1**
- 참고 이미지: `art/source/sheet_e.jpg` (오크·해골·박쥐·골렘 그림)

```
a 2x2 character sprite sheet of four different fantasy monsters, darker and less saturated than heroes, each character centered in its own quadrant with wide empty white space between them, characters do not touch or overlap. top-left: a stocky orc guard hiding behind a huge spiked iron tower shield, only his helmet and tusks visible above it. top-right: a hunched goblin shaman in a feathered bone mask and purple rags, holding a crooked staff with a glowing green skull. bottom-left: a big translucent magenta slime with a visible crack down the middle about to split in two, two cores glowing inside. bottom-right: a tiny round magenta baby slime with big eyes, angry face. all four in the exact same pixel art style as the reference image, chibi fantasy RPG sprites with big heads and short bodies (about 2.5 heads tall), same size, full body, thick dark outline, limited color palette, flat shading, crisp pixels, plain solid white background, no shadow, no text, no labels, no grid lines, no frame
```

<sub>적용(Claude용): `npm run sprite -- 01.png shielder,shaman,splitter,slimelet`</sub>

## 2. 보스: 해골왕

- 비율: **1:1**
- 참고 이미지: `art/source/sheet_e.jpg`

```
an undead skeleton king boss wearing a cracked golden crown and a torn royal purple cape, glowing green eye sockets, holding a massive bone greatsword planted on the ground, ribs glowing green from inside, full body, front view, single character centered with wide empty white space around it, pixel art style exactly matching the reference image, chibi fantasy RPG boss sprite, big head, thick dark outline, limited color palette, flat shading, crisp pixels, menacing, very detailed and imposing, plain solid white background, no shadow, no text, no frame
```

<sub>적용(Claude용): `npm run sprite -- 02.png boneking --size 128 --colors 40`</sub>

## 3. 보스: 심연의 눈

- 비율: **1:1**
- 참고 이미지: `art/source/sheet_e.jpg`

```
a floating abyss eye boss, one giant glowing crimson eyeball with a vertical slit pupil, surrounded by dark purple flesh and eight curling tentacles, small sharp teeth around the eye, dark energy sparks, full body, front view, single character centered with wide empty white space around it, pixel art style exactly matching the reference image, chibi fantasy RPG boss sprite, big head, thick dark outline, limited color palette, flat shading, crisp pixels, menacing, very detailed and imposing, plain solid white background, no shadow, no text, no frame
```

<sub>적용(Claude용): `npm run sprite -- 03.png voideye --size 128 --colors 40`</sub>

## 4. 배경: 균열 입구

- 비율: **9:16**
- 참고 이미지: 없음

```
vertical 9:16 pixel art game background, high angle top-down view of a battlefield floor, ancient purple stone tiles with small cracks and moss, broken stone gate pillars at the edges, violet palette, the top 10 percent is a dark sky torn by a glowing rift crack, scenery only along the left and right edges and the upper area, the center and the lower half are a calm dark even floor with low contrast so small characters stay readable, dark moody lighting, rich detail at the edges, crisp pixels, no characters, no monsters, no buildings in the center, no text, no UI, no frame
```

<sub>적용(Claude용): `npm run bg -- 04.png ch1`</sub>

## 5. 배경: 해골 회랑

- 비율: **9:16**
- 참고 이미지: 없음

```
vertical 9:16 pixel art game background, high angle top-down view of a battlefield floor, cold grey-green bone corridor, cracked marble tiles, piles of bones and candles at the edges, pale green ghost light, the top 10 percent is a dark sky torn by a glowing rift crack, scenery only along the left and right edges and the upper area, the center and the lower half are a calm dark even floor with low contrast so small characters stay readable, dark moody lighting, rich detail at the edges, crisp pixels, no characters, no monsters, no buildings in the center, no text, no UI, no frame
```

<sub>적용(Claude용): `npm run bg -- 05.png ch2`</sub>

## 6. 배경: 박쥐 동굴

- 비율: **9:16**
- 참고 이미지: 없음

```
vertical 9:16 pixel art game background, high angle top-down view of a battlefield floor, deep blue cave floor, wet rocks and glowing cyan mushrooms at the edges, stalactites hanging from the upper area, the top 10 percent is a dark sky torn by a glowing rift crack, scenery only along the left and right edges and the upper area, the center and the lower half are a calm dark even floor with low contrast so small characters stay readable, dark moody lighting, rich detail at the edges, crisp pixels, no characters, no monsters, no buildings in the center, no text, no UI, no frame
```

<sub>적용(Claude용): `npm run bg -- 06.png ch3`</sub>

## 7. 배경: 오크 전초기지

- 비율: **9:16**
- 참고 이미지: 없음

```
vertical 9:16 pixel art game background, high angle top-down view of a battlefield floor, dry reddish brown dirt, wooden spiked palisades, torches and tattered war banners at the edges, warm orange fire light, the top 10 percent is a dark sky torn by a glowing rift crack, scenery only along the left and right edges and the upper area, the center and the lower half are a calm dark even floor with low contrast so small characters stay readable, dark moody lighting, rich detail at the edges, crisp pixels, no characters, no monsters, no buildings in the center, no text, no UI, no frame
```

<sub>적용(Claude용): `npm run bg -- 07.png ch4`</sub>

## 8. 배경: 공허의 숲

- 비율: **9:16**
- 참고 이미지: 없음

```
vertical 9:16 pixel art game background, high angle top-down view of a battlefield floor, dark teal forest ground, twisted leafless trees and glowing teal roots at the edges, drifting spores, the top 10 percent is a dark sky torn by a glowing rift crack, scenery only along the left and right edges and the upper area, the center and the lower half are a calm dark even floor with low contrast so small characters stay readable, dark moody lighting, rich detail at the edges, crisp pixels, no characters, no monsters, no buildings in the center, no text, no UI, no frame
```

<sub>적용(Claude용): `npm run bg -- 08.png ch5`</sub>

## 9. 배경: 균열의 심장

- 비율: **9:16**
- 참고 이미지: 없음

```
vertical 9:16 pixel art game background, high angle top-down view of a battlefield floor, black volcanic rock with glowing crimson veins, floating crimson crystals at the edges, intense red rift light, the top 10 percent is a dark sky torn by a glowing rift crack, scenery only along the left and right edges and the upper area, the center and the lower half are a calm dark even floor with low contrast so small characters stay readable, dark moody lighting, rich detail at the edges, crisp pixels, no characters, no monsters, no buildings in the center, no text, no UI, no frame
```

<sub>적용(Claude용): `npm run bg -- 09.png ch6`</sub>

## 10. 배경: 무한 균열

- 비율: **9:16**
- 참고 이미지: 없음

```
vertical 9:16 pixel art game background, high angle top-down view of a battlefield floor, floating obsidian platform in deep space, golden rune circles faintly carved in the floor, stars and golden nebula at the edges, the top 10 percent is a dark sky torn by a glowing rift crack, scenery only along the left and right edges and the upper area, the center and the lower half are a calm dark even floor with low contrast so small characters stay readable, dark moody lighting, rich detail at the edges, crisp pixels, no characters, no monsters, no buildings in the center, no text, no UI, no frame
```

<sub>적용(Claude용): `npm run bg -- 10.png endless`</sub>

## 11. 공격 자세 A

- 비율: **1:1**
- 참고 이미지: `art/source/sheet_a.jpg`

```
a 2x2 character sprite sheet of the four fantasy characters shown in attack poses, the exact same characters as in the reference image with identical faces, colors, clothes and proportions, only the pose changes, all facing right, each character centered in its own quadrant with wide empty white space between them, characters do not touch or overlap. top-left: the same silver knight swinging his short sword forward, shield raised. top-right: the same green hooded archer with the bow fully drawn, arrow ready. bottom-left: the same red tunic spearman lunging forward with the spear thrust to the front. bottom-right: the same blonde priestess raising her golden cross staff, eyes closed, casting a healing prayer. all four in the exact same pixel art style as the reference image, chibi fantasy RPG sprites with big heads and short bodies (about 2.5 heads tall), same size, full body, thick dark outline, limited color palette, flat shading, crisp pixels, plain solid white background, no shadow, no text, no labels, no grid lines, no frame
```

<sub>적용(Claude용): `npm run sprite -- 11.png knight_atk,archer_atk,spear_atk,priest_atk --holes archer_atk`</sub>

## 12. 공격 자세 B

- 비율: **1:1**
- 참고 이미지: `art/source/sheet_b.jpg`

```
a 2x2 character sprite sheet of the four fantasy characters shown in attack poses, the exact same characters as in the reference image with identical faces, colors, clothes and proportions, only the pose changes, all facing right, each character centered in its own quadrant with wide empty white space between them, characters do not touch or overlap. top-left: the same purple robed wizard thrusting his staff forward, cyan orb shining brightly. top-right: the same goggled bomber winding up to throw a lit round bomb overhead. bottom-left: the same orange capped bard strumming his lute energetically, mouth open singing. bottom-right: the same blue robed ice mage pointing her ice crystal staff forward. all four in the exact same pixel art style as the reference image, chibi fantasy RPG sprites with big heads and short bodies (about 2.5 heads tall), same size, full body, thick dark outline, limited color palette, flat shading, crisp pixels, plain solid white background, no shadow, no text, no labels, no grid lines, no frame
```

<sub>적용(Claude용): `npm run sprite -- 12.png mage_atk,bomber_atk,bard_atk,frost_atk`</sub>

## 13. 공격 자세 C

- 비율: **1:1**
- 참고 이미지: `art/source/sheet_c2.jpg`

```
a 2x2 character sprite sheet of the four fantasy characters shown in attack poses, the exact same characters as in the reference image with identical faces, colors, clothes and proportions, only the pose changes, all facing right, each character centered in its own quadrant with wide empty white space between them, characters do not touch or overlap. top-left: the same crimson dragon knight thrusting the flaming lance forward, cape flying. top-right: the same lilac haired child with both hands stretched forward, cyan rift energy bursting. bottom-left: the same cyan tunic swordsman in a fast slashing pose, scarf flying. bottom-right: the same star hat astrologer raising the star staff high, small stars circling. all four in the exact same pixel art style as the reference image, chibi fantasy RPG sprites with big heads and short bodies (about 2.5 heads tall), same size, full body, thick dark outline, limited color palette, flat shading, crisp pixels, plain solid white background, no shadow, no text, no labels, no grid lines, no frame
```

<sub>적용(Claude용): `npm run sprite -- 13.png dragon_atk,riftchild_atk,twin_atk,oracle_atk --holes dragon_atk,riftchild_atk,twin_atk,oracle_atk`</sub>

## 14. 공격 자세 D

- 비율: **1:1**
- 참고 이미지: `art/source/sheet_d.jpg`

```
a 2x2 character sprite sheet of the four fantasy characters shown in attack poses, the exact same characters as in the reference image with identical faces, colors, clothes and proportions, only the pose changes, all facing right, each character centered in its own quadrant with wide empty white space between them, characters do not touch or overlap. top-left: the same gold armored guardian slamming his huge tower shield forward. top-right: the same hooded marksman aiming the crossbow at the viewer, one eye closed. bottom-left: the same green slime leaping forward with its mouth wide open. bottom-right: the same goblin lunging and stabbing with the rusty dagger. all four in the exact same pixel art style as the reference image, chibi fantasy RPG sprites with big heads and short bodies (about 2.5 heads tall), same size, full body, thick dark outline, limited color palette, flat shading, crisp pixels, plain solid white background, no shadow, no text, no labels, no grid lines, no frame
```

<sub>적용(Claude용): `npm run sprite -- 14.png guard_atk,sniper_atk,slime_atk,goblin_atk --holes sniper_atk`</sub>

## 15. 공격 자세 E

- 비율: **1:1**
- 참고 이미지: `art/source/sheet_e.jpg`

```
a 2x2 character sprite sheet of the four fantasy characters shown in attack poses, the exact same characters as in the reference image with identical faces, colors, clothes and proportions, only the pose changes, all facing right, each character centered in its own quadrant with wide empty white space between them, characters do not touch or overlap. top-left: the same orc warrior swinging his large axe overhead, roaring. top-right: the same skeleton archer with the bow fully drawn. bottom-left: the same purple void bat diving with wings folded back and fangs open. bottom-right: the same stone golem with both massive fists raised above its head about to smash. all four in the exact same pixel art style as the reference image, chibi fantasy RPG sprites with big heads and short bodies (about 2.5 heads tall), same size, full body, thick dark outline, limited color palette, flat shading, crisp pixels, plain solid white background, no shadow, no text, no labels, no grid lines, no frame
```

<sub>적용(Claude용): `npm run sprite -- 15.png orc_atk,skeleton_atk,bat_atk,golem_atk --holes orc_atk,skeleton_atk`</sub>

## 16. 공격 자세 F (새 몬스터)

- 비율: **1:1**
- 참고 이미지: 1번에서 나온 그림

```
a 2x2 character sprite sheet of the four fantasy monsters shown in attack poses, the exact same characters as in the reference image with identical colors and proportions, only the pose changes, all facing right, each character centered in its own quadrant with wide empty white space between them, characters do not touch or overlap. top-left: the same orc guard bashing forward with the spiked tower shield. top-right: the same goblin shaman raising the skull staff, green healing light pouring out. bottom-left: the same big magenta slime leaping forward, mouth wide open. bottom-right: the same tiny magenta slime jumping and biting. all four in the exact same pixel art style as the reference image, chibi fantasy RPG sprites with big heads and short bodies (about 2.5 heads tall), same size, full body, thick dark outline, limited color palette, flat shading, crisp pixels, plain solid white background, no shadow, no text, no labels, no grid lines, no frame
```

<sub>적용(Claude용): `npm run sprite -- 16.png shielder_atk,shaman_atk,splitter_atk,slimelet_atk`</sub>

## 17. 전설 소환 연출: 용기사

- 비율: **9:16**
- 참고 이미지: `art/source/sheet_c2.jpg`

```
the crimson dragon knight from the reference image, ornate dragon-scale armor, horned helmet with visible face, flaming lance, a huge fire dragon spirit behind him, vertical 9:16 pixel art character splash illustration, dynamic heroic pose, dramatic rim light, glowing golden particles, dark purple rift background, highly detailed crisp pixel art, face clearly visible, no text, no frame, no logo
```

<sub>적용(Claude용): `npm run bg -- 17.png splash_dragon`</sub>

## 18. 전설 소환 연출: 균열의 아이

- 비율: **9:16**
- 참고 이미지: `art/source/sheet_c2.jpg`

```
the lilac haired mysterious child from the reference image, elegant violet star robe, floating in the air, cyan rift energy and crystal shards swirling around, a giant broken rift ring behind, vertical 9:16 pixel art character splash illustration, dynamic heroic pose, dramatic rim light, glowing golden particles, dark purple rift background, highly detailed crisp pixel art, face clearly visible, no text, no frame, no logo
```

<sub>적용(Claude용): `npm run bg -- 18.png splash_riftchild`</sub>

---

## 확인해 주세요

드리미나 요금제에서 만든 그림을 **상업적으로 써도 되는지** 이용약관을 한 번 확인해 주세요. 실제 게임·애니 캐릭터 이름은 프롬프트에 넣지 마세요.
