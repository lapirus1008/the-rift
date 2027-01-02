<!-- tools/art-requests.mjs 가 만든 파일. 고칠 때는 그 파일을 고치고 node tools/art-requests.mjs -->
# 이미지 요청서 (v0.9.0)

회색 상자 안의 글을 통째로 붙여넣고, 나온 그림을 **번호와 함께** 채팅에 올려 주세요. 한꺼번에 안 주셔도 됩니다.
1~75번은 끝났고, 아래가 남은 요청의 전부입니다.

## 만드는 법

- **한 번에 한 번호씩** 만듭니다. 이번 번호들은 모두 **참고 이미지 없이** 글만 붙여넣으면 됩니다.
- 한 번 만들면 4장이 나오는 것에 맞춰, **장마다 다른 그림**을 시키는 프롬프트입니다. 한 명령에 그림 4장이 **따로따로** 나오면 맞게 된 것입니다. **나온 4장을 그대로 다 올려 주세요.** 순서는 상관없습니다.
- 4장이 비슷하게 나오거나 한 장 안에 네 개가 모여 나와도 버리지 말고 올려 주세요. 쓸 수 있는 것을 고르고, 빠진 것만 다시 부탁드리겠습니다.
- 구석의 옅은 워터마크나 작은 "AI" 표시는 **그대로 두세요**. 캐릭터와 겹치지만 않으면 제가 잘라냅니다.
- 다시 뽑을 그림: 그림이 가장자리에서 잘림 / 글자나 사람이 들어감 / 성·바닥 칸·효과의 배경이 흰색이 아님 / 성벽이나 성탑 4장이 서로 다른 건물처럼 보임

## 급한 순서

| 번호 | 내용 | 만드는 횟수 (한 번에 4장) |
|---|---|---|
| 1~41 | 몬스터·보스·배경, 공격 자세, 소환 연출, 길드 보스와 그 움직임 | 완료 |
| 42, 43, 44, 45, 46, 47, 48, 49, 50, 51, 52, 53, 54, 55, 56, 57, 58, 59, 60, 61, 62, 63, 64, 65, 66, 67, 68, 69, 70, 71, 72, 73, 74, 75 | 용사·몬스터·보스 추가 동작, 전장 배경 | 완료 |
| 76~78 | 스킬 아이콘 | 3 |
| 79~81 | 성과 판 | 3 |
| 82 | 스킬 효과 | 1 |

---

# 스킬 아이콘

참고 이미지를 붙이지 마세요. 한 번에 **서로 다른 아이콘 4개**가 나옵니다. 스킬이 12개로 늘어 세 번이면 끝납니다. 배경은 흰색이 아니라 **짙은 남색**입니다. 폰에서는 아주 작게 보이니 단순하고 큰 그림일수록 좋습니다.

## 76. 번개와 불

- 비율: **1:1**
- 참고 이미지: 없음

```
Create a set of 4 separate pictures, one game skill icon in each picture. Picture 1: a bright cyan lightning chain jumping between three glowing orbs. Picture 2: one huge violet lightning bolt striking straight down. Picture 3: a flaming red meteor falling diagonally with a fire trail. Picture 4: a wall of tall orange flames in a row. Each picture is a separate full image, never a collage, never a grid, never several poses in one picture. Each icon is one big simple bold symbol filling about 80 percent of a square picture, easy to recognize even at a very small size, glowing highlights, thick dark outline. The background of each picture is one plain very dark navy color filling the whole square to all four edges. All 4 icons share the same drawing style. Pixel art with crisp square pixels, flat shading, limited bright color palette. No frame, no border, no characters, no text, no numbers.
```

<sub>적용(Claude용): `npm run icon -- <그림> <chain|bolt|meteor|firewall>`</sub>

## 77. 얼음과 힘

- 비율: **1:1**
- 참고 이미지: 없음

```
Create a set of 4 separate pictures, one game skill icon in each picture. Picture 1: one large pale blue snowflake with sharp crystal arms. Picture 2: three tall sharp ice spikes bursting upward from the ground. Picture 3: a rolling wooden log with iron spikes, seen from the front at a slight angle. Picture 4: a black iron cannon firing a round cannonball with an orange muzzle flash. Each picture is a separate full image, never a collage, never a grid, never several poses in one picture. Each icon is one big simple bold symbol filling about 80 percent of a square picture, easy to recognize even at a very small size, glowing highlights, thick dark outline. The background of each picture is one plain very dark navy color filling the whole square to all four edges. All 4 icons share the same drawing style. Pixel art with crisp square pixels, flat shading, limited bright color palette. No frame, no border, no characters, no text, no numbers.
```

<sub>적용(Claude용): `npm run icon -- <그림> <frost|spike|log|cannon>`</sub>

## 78. 빛과 도움

- 비율: **1:1**
- 참고 이미지: 없음

```
Create a set of 4 separate pictures, one game skill icon in each picture. Picture 1: one golden spear of light pointing diagonally down with bright rays. Picture 2: a wide vertical beam of holy golden light coming down from above onto a round glowing circle. Picture 3: a golden church bell with a green glowing cross on it. Picture 4: a large blue and gold shield with a bright protective aura around it. Each picture is a separate full image, never a collage, never a grid, never several poses in one picture. Each icon is one big simple bold symbol filling about 80 percent of a square picture, easy to recognize even at a very small size, glowing highlights, thick dark outline. The background of each picture is one plain very dark navy color filling the whole square to all four edges. All 4 icons share the same drawing style. Pixel art with crisp square pixels, flat shading, limited bright color palette. No frame, no border, no characters, no text, no numbers.
```

<sub>적용(Claude용): `npm run icon -- <그림> <lance|beam|heal|guard>`</sub>

---

# 성과 판

참고 이미지를 붙이지 마세요. 성벽과 성탑은 **멀쩡함 → 금 감 → 많이 부서짐 → 무너지기 직전** 4장입니다. 체력이 줄 때마다 바꿔 보여 줍니다. 4장의 크기와 위치가 비슷해야 합니다.

## 79. 성벽

- 비율: **9:16**
- 참고 이미지: 없음

```
Create a set of 4 separate pictures of the same castle wall, more damaged in each picture. Picture 1: the same straight castle wall section made of large blue-grey stone blocks, with battlements along the top and one closed wooden gate with iron bands exactly in the middle, two small torches beside the gate, brand new and undamaged. Picture 2: the same straight castle wall section made of large blue-grey stone blocks, with battlements along the top and one closed wooden gate with iron bands exactly in the middle, two small torches beside the gate, with several cracks and a few chipped battlements. Picture 3: the same straight castle wall section made of large blue-grey stone blocks, with battlements along the top and one closed wooden gate with iron bands exactly in the middle, two small torches beside the gate, heavily cracked with missing stones and a splintered gate. Picture 4: the same straight castle wall section made of large blue-grey stone blocks, with battlements along the top and one closed wooden gate with iron bands exactly in the middle, two small torches beside the gate, almost collapsed, big holes, broken battlements and a broken gate, small fires. Each picture is a separate full image, never a collage, never a grid, never several poses in one picture. Pixel art game asset with crisp square pixels, thick dark outline, flat shading, limited color palette. Seen perfectly straight from the front, flat, no perspective. The wall is a long low horizontal strip that reaches from the left edge to the right edge of the picture, about five times wider than tall. Same size and same position in all 4 pictures. Plain pure white background, no ground, no shadow, no characters, no text.
```

<sub>적용(Claude용): `npm run castle -- <그림> wall`</sub>

## 80. 성탑

- 비율: **9:16**
- 참고 이미지: 없음

```
Create a set of 4 separate pictures of the same castle tower, more damaged in each picture. Picture 1: the same single round castle tower made of large blue-grey stone blocks, with battlements on top, one warm lit arched window and a small orange flag, brand new and undamaged. Picture 2: the same single round castle tower made of large blue-grey stone blocks, with battlements on top, one warm lit arched window and a small orange flag, with several cracks and one chipped battlement. Picture 3: the same single round castle tower made of large blue-grey stone blocks, with battlements on top, one warm lit arched window and a small orange flag, heavily cracked with missing stones and a torn flag. Picture 4: the same single round castle tower made of large blue-grey stone blocks, with battlements on top, one warm lit arched window and a small orange flag, almost collapsed, broken top, a big hole and small fires. Each picture is a separate full image, never a collage, never a grid, never several poses in one picture. Pixel art game asset with crisp square pixels, thick dark outline, flat shading, limited color palette. Seen straight from the front, tall and narrow, the whole tower visible, nothing cut off, centered. Same size and same position in all 4 pictures. Plain pure white background, no ground, no shadow, no characters, no text.
```

<sub>적용(Claude용): `npm run castle -- <그림> tower`</sub>

## 81. 바닥 칸

- 비율: **1:1**
- 참고 이미지: 없음

```
Create a set of 4 separate pictures, one square floor tile in each picture. Picture 1: a smooth plain blue-grey stone floor tile with a thin darker edge, calm and low contrast. Picture 2: the same stone tile with a bright golden glowing edge and a faint golden glow over its surface. Picture 3: the same stone tile with a bright violet glowing edge and a small violet star in the middle. Picture 4: the same stone tile with a soft green glowing edge. Each picture is a separate full image, never a collage, never a grid, never several poses in one picture. Pixel art game asset with crisp square pixels, thick dark outline, flat shading, limited color palette. Seen exactly from above, perfectly square with slightly rounded corners, filling about 90 percent of the picture. Same size and same stone in all 4 pictures. Plain pure white background, no ground, no shadow, no characters, no text.
```

<sub>적용(Claude용): `npm run castle -- <그림> tile`</sub>

---

# 스킬 효과

참고 이미지를 붙이지 마세요. 스킬을 썼을 때 화면에 실제로 떨어지고 구르는 그림입니다. 가장 나중에 주셔도 됩니다.

## 82. 날아가는 것들

- 비율: **1:1**
- 참고 이미지: 없음

```
Create a set of 4 separate pictures, one different game effect object in each picture. Picture 1: one burning meteor rock falling straight down, the rock at the bottom and the fire trail going straight up. Picture 2: one thick wooden log with iron bands and short spikes, lying perfectly horizontal, seen from the front. Picture 3: a cluster of five sharp pale blue ice spikes growing upward from one point. Picture 4: one bush of tall orange flames burning upward. Each picture is a separate full image, never a collage, never a grid, never several poses in one picture. Pixel art game asset with crisp square pixels, thick dark outline, flat shading, limited color palette. Each object is complete, centered, large, filling about 80 percent of the picture, with solid clear edges, no glow fading into the background. Plain pure white background, no ground, no shadow, no characters, no text.
```

<sub>적용(Claude용): `npm run sprite -- <그림> fx_<meteor|log|spike|fire>`</sub>

---

## 확인해 주세요

드리미나 요금제에서 만든 그림을 **상업적으로 써도 되는지** 이용약관을 한 번 확인해 주세요. 실제 게임·애니 캐릭터 이름은 프롬프트에 넣지 마세요.
