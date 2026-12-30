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
| 42, 44, 46, 47, 48, 49, 50, 51, 52, 53, 54, 55, 56, 57, 58, 59, 60, 61, 62, 63, 64, 65, 67, 68, 69, 70, 71, 72, 73, 74, 75 | 용사·몬스터·보스 추가 동작, 전장 배경 | 완료 |
| 43, 45, 66 | 한 장만 더 | 3 |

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

## 45. 오크 전초기지: 바깥 울타리

- 비율: **9:16**
- 참고 이미지: 없음

```
Empty battlefield floor for a vertical mobile game, seen from high above, 9:16. Light sandy packed dirt, bright and soft like daylight, calm, bright, even and low contrast across the whole center and lower half. A tall fence of wooden spiked palisades and small torches only along the left and right borders. A narrow glowing rift crack in a pale sky across the very top edge. Warm late afternoon light. Detailed pixel art with crisp square pixels. Deserted scenery only, no text.
```

<sub>적용(Claude용): `npm run bg -- <그림> ch4_1`</sub>

## 66. 마법사: 지팡이를 뒤로 당긴 준비

- 비율: **1:1**
- 참고 이미지: `art/refs/mage.jpg`

```
Redraw the one character from the reference image in a new action pose: the white bearded wizard in the purple robe, leaning back with his staff pulled back behind his shoulder, the cyan orb starting to glow, about to cast. Body turned to the right. Keep exactly the same face, colors, clothes, equipment and body proportions as the reference, change only the pose. One single character, alone in the picture. Compact pose that fits inside a square. Pixel art game sprite with crisp square pixels, thick dark outline, flat shading, limited color palette, chibi proportions with a big head and a short body. Full body, nothing cut off, centered, large, filling about 80 percent of the picture. Plain pure white background, all four corners empty, no shadow, no text, no flying projectiles, no motion lines.
```

<sub>적용(Claude용): `npm run sprite -- <그림> mage_atk0 --px <원본px/게임px> --cx <몸 중심 x>`</sub>

---

## 확인해 주세요

드리미나 요금제에서 만든 그림을 **상업적으로 써도 되는지** 이용약관을 한 번 확인해 주세요. 실제 게임·애니 캐릭터 이름은 프롬프트에 넣지 마세요.
