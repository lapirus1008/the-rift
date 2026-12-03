# 아트 가이드 — 드리미나(Dreamina) 프롬프트

목표: **"도트지만 플레이할 때 거슬리지 않는"** 통일된 퀄리티. 그림 한 장의 완성도보다 **스타일 통일**이 중요하다.

## 0. 작업 방법 (매번 동일)

1. 아래에서 요청받은 번호의 코드 블록을 **통째로 복사 → 드리미나에 붙여넣기** (스타일 문구까지 다 들어 있음)
2. 비율 **1:1**, 4장 생성 → 제일 나은 1장 다운로드
3. **두 번째 그림부터는 1번(기사) 결과를 "참고 이미지(레퍼런스)"로 첨부**해서 생성 → 스타일 통일
4. 파일 이름을 블록 제목의 `id` 로 저장 (예: `knight.png`)
5. 변환해서 게임에 넣기:
   ```bash
   npm run sprite -- ~/Downloads/knight.png knight
   ```
   또는 이미지 파일을 채팅에 올려주면 변환·적용·커밋까지 Claude가 처리

> 그림에 그림자, 글자, 테두리, 배경 소품이 들어가면 다시 생성. 배경은 반드시 단색(흰색).

---

## 1. 기본 용사 (8)

### 1-1. `knight` 기사 ★ 스타일 기준 그림 — 가장 먼저
```
a small cute knight in silver plate armor, closed helmet with a glowing yellow visor slit, round blue shield with a gold emblem, short sword, pixel art game sprite, chibi fantasy RPG character, full body, front view, standing pose, centered, thick dark outline, limited color palette, flat shading, crisp pixels, plain solid white background, no shadow, no text, no frame
```

### 1-2. `archer` 궁수
```
a young cute ranger in a green hood and green tunic, brown leather boots, holding a wooden longbow, pixel art game sprite, chibi fantasy RPG character, full body, front view, standing pose, centered, thick dark outline, limited color palette, flat shading, crisp pixels, plain solid white background, no shadow, no text, no frame
```

### 1-3. `spear` 창병
```
a cute spearman in a red tunic and a round iron helmet, holding a tall spear upright, pixel art game sprite, chibi fantasy RPG character, full body, front view, standing pose, centered, thick dark outline, limited color palette, flat shading, crisp pixels, plain solid white background, no shadow, no text, no frame
```

### 1-4. `priest` 사제
```
a cute blonde priestess in a white and gold robe, holding a golden cross staff, gentle smile, pixel art game sprite, chibi fantasy RPG character, full body, front view, standing pose, centered, thick dark outline, limited color palette, flat shading, crisp pixels, plain solid white background, no shadow, no text, no frame
```

### 1-5. `mage` 마법사
```
a cute wizard in a purple robe and a pointed purple hat, holding a wooden staff with a glowing cyan orb, pixel art game sprite, chibi fantasy RPG character, full body, front view, standing pose, centered, thick dark outline, limited color palette, flat shading, crisp pixels, plain solid white background, no shadow, no text, no frame
```

### 1-6. `bomber` 폭탄병
```
a cute bomber with big cyan goggles and a grey outfit, holding a round black bomb with a lit fuse, pixel art game sprite, chibi fantasy RPG character, full body, front view, standing pose, centered, thick dark outline, limited color palette, flat shading, crisp pixels, plain solid white background, no shadow, no text, no frame
```

### 1-7. `bard` 음유시인
```
a cute bard in an orange feathered cap and a green vest, holding a wooden lute, cheerful, pixel art game sprite, chibi fantasy RPG character, full body, front view, standing pose, centered, thick dark outline, limited color palette, flat shading, crisp pixels, plain solid white background, no shadow, no text, no frame
```

### 1-8. `frost` 빙결사
```
a cute ice mage in a blue robe with a light cyan hood, holding a staff topped with an ice crystal, pixel art game sprite, chibi fantasy RPG character, full body, front view, standing pose, centered, thick dark outline, limited color palette, flat shading, crisp pixels, plain solid white background, no shadow, no text, no frame
```

---

## 2. 특별 용사 (6) — 뽑고 싶게 만드는 핵심, 가장 공들일 것

기본 용사보다 **장식을 확실히 더**: 망토, 문양, 빛나는 무기, 금색 포인트. 등급 오라는 게임이 그려주므로 그림에는 넣지 않는다.

### 2-1. `dragon` 용기사 (전설)
```
a heroic dragon knight in ornate crimson dragon-scale armor, horned dragon helmet, flowing orange cape, holding a flaming lance, gold trim details, majestic and powerful, pixel art game sprite, chibi fantasy RPG character, full body, front view, standing pose, centered, thick dark outline, limited color palette, flat shading, crisp pixels, plain solid white background, no shadow, no text, no frame
```

### 2-2. `riftchild` 균열의 아이 (전설)
```
a mysterious child with lilac hair in an elegant violet robe with star patterns, glowing cyan rift energy swirling around both hands, small floating crystal shards, mystical, pixel art game sprite, chibi fantasy RPG character, full body, front view, standing pose, centered, thick dark outline, limited color palette, flat shading, crisp pixels, plain solid white background, no shadow, no text, no frame
```

### 2-3. `twin` 쌍둥이 검사 (영웅)
```
a cute energetic young swordsman in a cyan tunic with a blue headband and a short blue scarf, holding a slim silver sword, dynamic confident pose, pixel art game sprite, chibi fantasy RPG character, full body, front view, centered, thick dark outline, limited color palette, flat shading, crisp pixels, plain solid white background, no shadow, no text, no frame
```

### 2-4. `oracle` 점성술사 (영웅)
```
a cute astrologer in a deep blue robe covered with small gold stars, tall yellow star-shaped hat, holding a staff with a glowing star on top, pixel art game sprite, chibi fantasy RPG character, full body, front view, standing pose, centered, thick dark outline, limited color palette, flat shading, crisp pixels, plain solid white background, no shadow, no text, no frame
```

### 2-5. `guard` 철벽 가드 (희귀)
```
a sturdy guardian in shining gold plate armor, holding a huge tower shield with a red lion emblem, heavy and reliable, pixel art game sprite, chibi fantasy RPG character, full body, front view, standing pose, centered, thick dark outline, limited color palette, flat shading, crisp pixels, plain solid white background, no shadow, no text, no frame
```

### 2-6. `sniper` 저격수 (희귀)
```
a cool hooded marksman in dark grey leather armor with a scarf over the mouth, holding a long crossbow, pixel art game sprite, chibi fantasy RPG character, full body, front view, standing pose, centered, thick dark outline, limited color palette, flat shading, crisp pixels, plain solid white background, no shadow, no text, no frame
```

---

## 3. 몬스터 (6)

몬스터는 **용사보다 어둡고 채도 낮게** → 아군과 한눈에 구분.

### 3-1. `slime` 균열 슬라임
```
a cute green slime monster blob with big round eyes and a small purple crystal on top, pixel art game sprite, chibi fantasy monster, full body, front view, centered, thick dark outline, limited color palette, flat shading, crisp pixels, plain solid white background, no shadow, no text, no frame
```

### 3-2. `goblin` 고블린
```
a small sneaky green goblin with pointy ears and red eyes, ragged brown clothes, holding a rusty dagger, pixel art game sprite, chibi fantasy monster, full body, front view, centered, thick dark outline, limited color palette, flat shading, crisp pixels, plain solid white background, no shadow, no text, no frame
```

### 3-3. `orc` 오크 전사
```
a big muscular orc warrior with dark green skin and tusks, leather armor with iron plates, holding a large axe, menacing, pixel art game sprite, chibi fantasy monster, full body, front view, centered, thick dark outline, limited color palette, flat shading, crisp pixels, plain solid white background, no shadow, no text, no frame
```

### 3-4. `skeleton` 해골 궁수
```
a skeleton archer with glowing red eye sockets, tattered dark cloak, holding an old bow, pixel art game sprite, chibi fantasy monster, full body, front view, centered, thick dark outline, limited color palette, flat shading, crisp pixels, plain solid white background, no shadow, no text, no frame
```

### 3-5. `bat` 공허 박쥐
```
a purple void bat with wide spread wings and glowing red eyes, small fangs, flying, pixel art game sprite, chibi fantasy monster, front view, centered, thick dark outline, limited color palette, flat shading, crisp pixels, plain solid white background, no shadow, no text, no frame
```

### 3-6. `golem` 균열 골렘 (보스)
```
a huge stone golem boss made of dark grey rocks, a glowing purple crystal core in its chest, glowing purple eyes, massive fists, intimidating, pixel art game sprite, chibi fantasy boss monster, full body, front view, centered, thick dark outline, limited color palette, flat shading, crisp pixels, plain solid white background, no shadow, no text, no frame
```

---

## 4. 스토어 / 배경 (나중에)

### 4-1. `icon` 앱 아이콘 1024×1024 (스토어 필수)
```
game app icon, a heroic dragon knight in crimson dragon-scale armor and a small silver knight standing together, glowing purple rift crack in the dark sky behind them, pixel art style, bold composition, vibrant colors, dark purple background, centered, no text
```

### 4-2. `feature` 스토어 그래픽 이미지 (비율 2:1 로 생성 → 1024×500으로 잘라 씀)
```
pixel art game key visual, a row of cute chibi fantasy heroes (knight, archer, wizard, dragon knight, priestess) standing in front of a glowing purple rift crack in a dark sky, monsters silhouettes coming out of the rift, vibrant, epic, wide banner composition, no text
```

### 4-3. `battle_bg` 전투 배경 (비율 9:16)
```
top-down view pixel art dungeon floor, dark purple stone tiles, a glowing purple rift crack across the top edge, subtle cracks and moss, game background, no characters, no text, even lighting
```

---

## 5. 변환 옵션

- `--size 48` : 더 굵은 도트 (작을수록 굵어짐). 기본 64
- `--tol 30` : 배경을 너무 많이 지우면 낮추기 / 배경이 남으면 높이기. 기본 48
- `--colors 16` : 색 수를 줄여 더 도트답게. 기본 24

파일이 없는 용사는 임시 도트를 그대로 쓰므로 **한 장씩 교체 가능**.

## 6. 체크리스트

- [ ] 보드 위에서 다른 용사와 **0.5초 안에 구분**되는가? (실루엣/대표색)
- [ ] 적과 아군이 헷갈리지 않는가?
- [ ] 다른 그림과 **선 굵기, 명암 방향, 머리 크기 비율**이 같은가?
- [ ] 흰 테두리 잔여물 없는가? → `--tol` 조정
- [ ] 특별 용사가 기본 용사보다 확실히 "비싸 보이는가"?

## 7. 주의

- **상업적 이용 조건**: 드리미나 이용약관(플랜별 상업 이용 가능 여부, 생성물 권리)을 출시 전에 확인하고, 생성 기록(프롬프트·날짜)을 보관.
- 특정 게임/애니 캐릭터 이름이나 화풍을 프롬프트에 넣지 않는다.
- 폰트 갈무리(Galmuri)는 OFL 라이선스 → 상업 사용 가능, `public/fonts/OFL.md` 동봉 유지.
