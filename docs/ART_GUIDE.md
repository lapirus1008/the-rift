# 아트 가이드 — 드리미나(Dreamina) 프롬프트

목표: **"도트지만 플레이할 때 거슬리지 않는"** 통일된 퀄리티. 그림 한 장의 완성도보다 **스타일 통일**이 중요하다.

## 0. 작업 방법 (매번 동일) — 한 장에 4명

1. 아래 시트 코드 블록을 **통째로 복사 → 드리미나에 붙여넣기**
2. 비율 **1:1**, 생성된 후보 중 **4명이 각 칸에 떨어져 있고 스타일이 같은 것** 1장 다운로드
3. **시트 B부터는 시트 A 결과를 "참고 이미지(레퍼런스)"로 첨부** → 전체 스타일 통일
4. 파일 이름을 블록 제목대로 저장 (예: `sheet_a.png`)
5. 이미지를 채팅에 올리면 Claude가 4칸으로 잘라 변환·적용·커밋. 직접 할 때는 블록 아래 명령 그대로:
   ```bash
   npm run sprite -- ~/Downloads/sheet_a.png knight,archer,spear,priest
   ```
   순서는 **왼쪽 위 → 오른쪽 위 → 왼쪽 아래 → 오른쪽 아래**. 마음에 안 드는 칸은 `-` 로 건너뛰고 (예: `knight,-,spear,priest`) 그 캐릭터만 6번처럼 다시 뽑는다.
6. 한 명만 다시 뽑을 때: 시트 프롬프트에서 그 칸 설명 + 맨 끝 스타일 문구만 붙여서 1:1로 생성 → `npm run sprite -- 파일.png <id>`

> 캐릭터끼리 붙어 있거나, 그림자·글자·칸 구분선·배경 소품이 들어가면 다시 생성. 배경은 반드시 단색(흰색).
> 4명이 서로 비슷한 색으로 섞여 나오면 다시 생성 (드리미나가 특징을 섞는 경우가 있음).

---

## 1. 시트 A — `sheet_a.png` 기본 용사 1 ★ 스타일 기준, 가장 먼저
칸: 기사 `knight` · 궁수 `archer` / 창병 `spear` · 사제 `priest`
```
a 2x2 character sprite sheet of four different cute fantasy heroes, each character centered in its own quadrant with wide empty white space between them, characters do not touch or overlap. top-left: a small knight in silver plate armor, closed helmet with a glowing yellow visor slit, round blue shield with a gold emblem, short sword. top-right: a young ranger in a green hood and green tunic, brown leather boots, holding a wooden longbow. bottom-left: a spearman in a red tunic and a round iron helmet, holding a tall spear upright. bottom-right: a blonde priestess in a white and gold robe, holding a golden cross staff, gentle smile. all four in the exact same pixel art style, chibi fantasy RPG sprites with big heads and short bodies (about 2.5 heads tall), same size, full body, front view, standing pose, thick dark outline, limited color palette, flat shading, crisp pixels, plain solid white background, no shadow, no text, no labels, no grid lines, no frame
```
변환: `npm run sprite -- sheet_a.png knight,archer,spear,priest --holes archer` ✅ 적용 완료

## 2. 시트 B — `sheet_b.png` 기본 용사 2 (시트 A를 참고 이미지로)
칸: 마법사 `mage` · 폭탄병 `bomber` / 음유시인 `bard` · 빙결사 `frost`
```
a 2x2 character sprite sheet of four different cute fantasy heroes, each character centered in its own quadrant with wide empty white space between them, characters do not touch or overlap. top-left: a wizard in a purple robe and a pointed purple hat, holding a wooden staff with a glowing cyan orb. top-right: a bomber with big cyan goggles and a grey outfit, holding a round black bomb with a lit fuse. bottom-left: a bard in an orange feathered cap and a green vest, holding a wooden lute, cheerful. bottom-right: an ice mage in a blue robe with a light cyan hood, holding a staff topped with an ice crystal. all four in the exact same pixel art style, chibi fantasy RPG sprites with big heads and short bodies (about 2.5 heads tall), same size, full body, front view, standing pose, thick dark outline, limited color palette, flat shading, crisp pixels, plain solid white background, no shadow, no text, no labels, no grid lines, no frame
```
변환: `npm run sprite -- sheet_b.png mage,bomber,bard,frost` ✅ 적용 완료

## 3. 시트 C — `sheet_c.png` 특별 용사 (뽑기 핵심, 가장 공들일 것)
칸: 용기사 `dragon`(전설) · 균열의 아이 `riftchild`(전설) / 쌍둥이 검사 `twin`(영웅) · 점성술사 `oracle`(영웅)
기본 용사보다 **확실히 화려하게**. 등급 오라는 게임이 그려주므로 그림에는 넣지 않는다.
```
a 2x2 character sprite sheet of four different rare legendary fantasy heroes, more ornate and detailed than ordinary heroes, gold trim accents, each character centered in its own quadrant with wide empty white space between them, characters do not touch or overlap. top-left: a heroic dragon knight in ornate crimson dragon-scale armor, horned dragon helmet, flowing orange cape, holding a flaming lance. top-right: a mysterious child with lilac hair in an elegant violet robe with star patterns, glowing cyan rift energy swirling around both hands, small floating crystal shards. bottom-left: an energetic young swordsman in a cyan tunic with a blue headband and a short blue scarf, holding a slim silver sword. bottom-right: an astrologer in a deep blue robe covered with small gold stars, tall yellow star-shaped hat, holding a staff with a glowing star on top. all four in the exact same pixel art style, chibi fantasy RPG sprites with big heads and short bodies (about 2.5 heads tall), same size, full body, front view, standing pose, thick dark outline, limited color palette, flat shading, crisp pixels, plain solid white background, no shadow, no text, no labels, no grid lines, no frame
```
변환: `npm run sprite -- sheet_c.png dragon,riftchild,twin,oracle --holes twin,oracle` ✅ 적용 완료

## 3-2. 시트 C2 — `sheet_c2.png` 특별 용사 재요청 (비율 통일 + 점성술사 얼굴)
첫 시트 C는 용기사·균열의 아이가 키가 커서 보드 위에서 작아 보이고, 점성술사는 얼굴이 뚫려 있었다. 시트 A를 참고 이미지로 첨부해서 생성.
```
a 2x2 character sprite sheet of four different rare legendary fantasy heroes, cute chibi proportions with big heads and short bodies (about 2.5 heads tall), more ornate and detailed than ordinary heroes, gold trim accents, each character centered in its own quadrant with wide empty white space between them, characters do not touch or overlap. top-left: a small cute chibi dragon knight in ornate crimson dragon-scale armor, horned dragon helmet with the face visible, short flowing orange cape, holding a flaming lance, big head and stubby body. top-right: a small cute chibi child with lilac hair and big eyes in an elegant violet robe with star patterns, glowing cyan rift energy swirling around both hands, small floating crystal shards, big head and stubby body. bottom-left: an energetic young chibi swordsman in a cyan tunic with a blue headband and a short blue scarf, holding a slim silver sword. bottom-right: a cute chibi astrologer with a clearly visible friendly face and big eyes under a tall yellow star-shaped hat, deep blue robe covered with small gold stars, holding a staff with a glowing star on top. all four in the exact same pixel art style, chibi fantasy RPG sprites, same height, full body, front view, standing pose, thick dark outline, limited color palette, flat shading, crisp pixels, plain solid white background, no shadow, no text, no labels, no grid lines, no frame
```
변환: `npm run sprite -- sheet_c2.png dragon,riftchild,twin,oracle --holes dragon,riftchild,twin,oracle` ✅ 적용 완료 (시트 C 대체)

## 4. 시트 D — `sheet_d.png` 특별 용사(희귀) + 몬스터
칸: 철벽 가드 `guard` · 저격수 `sniper` / 균열 슬라임 `slime` · 고블린 `goblin`
```
a 2x2 character sprite sheet of four different fantasy characters, two heroes on the top row and two darker less saturated monsters on the bottom row, each character centered in its own quadrant with wide empty white space between them, characters do not touch or overlap. top-left: a sturdy guardian in shining gold plate armor, holding a huge tower shield with a red lion emblem. top-right: a cool hooded marksman in dark grey leather armor with a scarf over the mouth, holding a long crossbow. bottom-left: a cute green slime monster blob with big round eyes and a small purple crystal on top. bottom-right: a small sneaky green goblin with pointy ears and red eyes, ragged brown clothes, holding a rusty dagger. all four in the exact same pixel art style, chibi fantasy RPG sprites with big heads and short bodies (about 2.5 heads tall), same size, full body, front view, standing pose, thick dark outline, limited color palette, flat shading, crisp pixels, plain solid white background, no shadow, no text, no labels, no grid lines, no frame
```
변환: `npm run sprite -- sheet_d.png guard,sniper,slime,goblin --holes sniper` ✅ 적용 완료

## 5. 시트 E — `sheet_e.png` 몬스터
칸: 오크 전사 `orc` · 해골 궁수 `skeleton` / 공허 박쥐 `bat` · 균열 골렘 `golem`(보스)
몬스터는 **용사보다 어둡고 채도 낮게** → 아군과 한눈에 구분.
```
a 2x2 character sprite sheet of four different fantasy monsters, darker and less saturated than heroes, menacing, each character centered in its own quadrant with wide empty white space between them, characters do not touch or overlap. top-left: a big muscular orc warrior with dark green skin and tusks, leather armor with iron plates, holding a large axe. top-right: a skeleton archer with glowing red eye sockets, tattered dark cloak, holding an old bow. bottom-left: a purple void bat with wide spread wings and glowing red eyes, small fangs, flying. bottom-right: a huge stone golem boss made of dark grey rocks, a glowing purple crystal core in its chest, glowing purple eyes, massive fists. all four in the exact same pixel art style, chibi fantasy RPG sprites with big heads and short bodies (about 2.5 heads tall), the golem slightly larger, full body, front view, standing pose, thick dark outline, limited color palette, flat shading, crisp pixels, plain solid white background, no shadow, no text, no labels, no grid lines, no frame
```
변환: `npm run sprite -- sheet_e.png orc,skeleton,bat,golem --holes orc,skeleton` ✅ 적용 완료

---

## 6. 스토어 / 배경 (나중에, 한 장씩)

### 6-1. `icon` 앱 아이콘 1024×1024 (스토어 필수)
```
game app icon, a heroic dragon knight in crimson dragon-scale armor and a small silver knight standing together, glowing purple rift crack in the dark sky behind them, pixel art style, bold composition, vibrant colors, dark purple background, centered, no text
```

### 6-2. `feature` 스토어 그래픽 이미지 (비율 2:1 로 생성 → 1024×500으로 잘라 씀)
```
pixel art game key visual, a row of cute chibi fantasy heroes (knight, archer, wizard, dragon knight, priestess) standing in front of a glowing purple rift crack in a dark sky, monsters silhouettes coming out of the rift, vibrant, epic, wide banner composition, no text
```

### 6-3. `battle_bg` 전투 배경 (비율 9:16)
```
top-down view pixel art dungeon floor, dark purple stone tiles, a glowing purple rift crack across the top edge, subtle cracks and moss, game background, no characters, no text, even lighting
```

---

## 7. 변환 옵션

- `--holes archer,oracle` : 몸에 둘러싸인 흰 배경(활 시위 안쪽, 모자 구멍)도 투명하게. **흰 옷 캐릭터(사제 등)에는 쓰지 말 것**
- 드리미나 워터마크(오른쪽 아래)와 AI 배지(왼쪽 위)는 배경과 함께 자동으로 지워진다
- 시트에서 칸 경계를 못 찾으면(캐릭터가 붙어 있으면) 다시 생성하는 게 가장 빠르다
- `--size 48` : 더 굵은 도트 (작을수록 굵어짐). 기본 64
- `--tol 30` : 배경을 너무 많이 지우면 낮추기 / 배경이 남으면 높이기. 기본 48
- `--colors 16` : 색 수를 줄여 더 도트답게. 기본 24

파일이 없는 용사는 임시 도트를 그대로 쓰므로 **한 장씩 교체 가능**.

## 8. 체크리스트

- [ ] 보드 위에서 다른 용사와 **0.5초 안에 구분**되는가? (실루엣/대표색)
- [ ] 적과 아군이 헷갈리지 않는가?
- [ ] 다른 그림과 **선 굵기, 명암 방향, 머리 크기 비율**이 같은가?
- [ ] 흰 테두리 잔여물 없는가? → `--tol` 조정
- [ ] 특별 용사가 기본 용사보다 확실히 "비싸 보이는가"?

## 9. 주의

- **상업적 이용 조건**: 드리미나 이용약관(플랜별 상업 이용 가능 여부, 생성물 권리)을 출시 전에 확인하고, 생성 기록(프롬프트·날짜)을 보관.
- 특정 게임/애니 캐릭터 이름이나 화풍을 프롬프트에 넣지 않는다.
- 폰트 프리텐다드(Pretendard)는 OFL 라이선스 → 상업 사용 가능, `public/fonts/OFL.md` 동봉 유지.
