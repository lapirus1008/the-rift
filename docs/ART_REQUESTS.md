<!-- tools/art-requests.mjs 가 만든 파일. 고칠 때는 그 파일을 고치고 node tools/art-requests.mjs -->
# 이미지 요청서 (v0.8.0)

회색 상자 안의 글을 통째로 붙여넣고, 나온 그림을 **번호와 함께** 채팅에 올려 주세요. 한꺼번에 안 주셔도 됩니다.
11번부터는 예전 요청서와 번호가 다릅니다. 이 문서를 기준으로 해 주세요.

## 만드는 법

- **한 번에 한 번호씩** 만들고, 그 번호의 **참고 이미지 한 장만** 첨부합니다. 예전 시트(여러 명이 든 그림)는 붙이지 마세요.
- 한 번에 여러 장이 나오면 **나온 그대로 다 올려 주세요**. 공격 자세는 그중 두 장을 골라 "준비 → 공격" 2단 동작으로 이어 붙입니다. 무기를 덜 뻗은 그림도 쓸모가 있습니다.
- 구석의 옅은 워터마크나 작은 "AI" 표시는 **그대로 두세요**. 캐릭터와 겹치지만 않으면 제가 잘라냅니다.
- 다시 뽑을 그림: 두 명 이상 나옴 / 몸이나 무기가 잘림 / 흰 배경이 아님(캐릭터만) / 공격 자세인데 다른 사람처럼 보임 / 배경 한가운데에 물건이나 캐릭터가 있음

## 급한 순서

| 번호 | 내용 | 장수 |
|---|---|---|
| 1~36 | 새 몬스터·보스·배경, 용사 14명과 몬스터 10종 공격 자세, 소환 연출 | 완료 |
| 37~38 | 길드 보스 | 2 |

---

# 길드 보스

지금은 균열 골렘을 붉게 바꾼 임시 그림입니다. **37번을 먼저** 만들고, 마음에 드는 그림을 38번의 참고 이미지로 붙여 주세요.

## 37. 균열의 군주

- 비율: **1:1**
- 참고 이미지: `art/refs/golem.jpg`

```
One single monster, alone in the picture: a towering rift overlord, a demonic armored titan with huge curved golden horns, cracked black and crimson plate armor, a blazing golden rift crystal in his chest, glowing golden eyes, burning crimson aura along his shoulders, heavy clawed gauntlets. Pixel art game sprite with crisp square pixels, thick dark outline, flat shading, limited color palette, chibi proportions with a big head and a short body. Use the reference image only for the drawing style and pixel size, do not draw the stone golem from it. Clear bright highlights so it stays readable on a dark battlefield. Full body, nothing cut off, centered, large, filling about 80 percent of the picture. Plain pure white background, all four corners empty, no shadow, no text.
```

<sub>적용(Claude용): `npm run sprite -- <그림> riftlord --size 128 --colors 40`</sub>

## 38. 균열의 군주 공격

- 비율: **1:1**
- 참고 이미지: 37번에서 고른 그림

```
Redraw the one character from the reference image in a new action pose: the horned rift overlord in black and crimson armor, both giant clawed fists raised above his head, about to smash down, roaring, the chest crystal blazing. Facing the viewer. Keep exactly the same face, colors, clothes, equipment and body proportions as the reference, change only the pose. One single character, alone in the picture. Compact pose that fits inside a square. Pixel art game sprite with crisp square pixels, thick dark outline, flat shading, limited color palette, chibi proportions with a big head and a short body. Full body, nothing cut off, centered, large, filling about 80 percent of the picture. Plain pure white background, all four corners empty, no shadow, no text, no flying projectiles, no motion lines.
```

<sub>적용(Claude용): `npm run sprite -- <그림> riftlord_atk --px <원본px/게임px> --cx <몸 중심 x>`</sub>

---

## 확인해 주세요

드리미나 요금제에서 만든 그림을 **상업적으로 써도 되는지** 이용약관을 한 번 확인해 주세요. 실제 게임·애니 캐릭터 이름은 프롬프트에 넣지 마세요.
