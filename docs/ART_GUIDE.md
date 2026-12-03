# 아트 가이드 — 드리미나(Dreamina)로 스프라이트 만들기

목표: **"도트지만 플레이할 때 거슬리지 않는"** 통일된 퀄리티.
핵심은 그림 한 장 한 장의 완성도보다 **스타일 통일**이다.

## 1. 원칙

1. **하나의 기준 그림(스타일 레퍼런스)을 먼저 확정**하고, 나머지는 전부 그 그림을 레퍼런스로 넣어 생성한다.
2. **단색 배경**(흰색 또는 형광 초록)으로 생성 → 변환 툴이 배경을 자동으로 지운다.
3. **정면, 전신, 가운데 배치** 고정. 캐릭터가 화면에서 약 90px로 보이므로 작은 디테일은 사라진다 → 실루엣과 색으로 구분되게.
4. **캐릭터마다 대표 색 하나** (기사=은/파랑, 궁수=초록, 창병=빨강, 사제=흰/금, 마법사=보라, 폭탄병=회색/주황, 음유시인=주황, 빙결사=하늘색). 지금 임시 도트와 같은 색 → 교체해도 플레이 감각이 유지된다.
5. **특별 용사는 한눈에 "비싸 보이게"**: 기본 용사보다 장식(망토, 문양, 빛나는 무기, 금색 포인트)을 확실히 더 넣는다. 등급 오라는 게임이 그려주므로 그림에는 넣지 않는다. 뽑고 싶게 만드는 핵심이라 아트 우선순위 1위.
6. 움직임은 그림으로 만들지 않는다. 게임 코드가 통통 튀기, 찌르기, 피격 깜빡임, 떨어지기를 처리한다. 그림은 **캐릭터당 1장**이면 충분.

## 2. 공통 프롬프트 (영어가 결과가 안정적)

```
pixel art game sprite, 32x32 pixel style, chibi, cute fantasy RPG character,
full body, front view, standing pose, centered,
thick dark outline, limited color palette, flat shading, crisp pixels,
plain solid white background, no shadow, no text, no frame
```

비율 1:1. 생성 후 마음에 드는 1장을 **스타일 레퍼런스**로 저장해 두고, 이후 모든 생성에 레퍼런스 이미지로 첨부.

## 3. 캐릭터별 추가 문구 (공통 프롬프트 앞에 붙이기)

| id | 추가 문구 |
|---|---|
| knight | `a small knight in silver plate armor, closed helmet with glowing yellow visor, blue round shield, short sword` |
| archer | `a young ranger in a green hood and green tunic, holding a wooden longbow` |
| spear | `a spearman in a red tunic and iron helmet, holding a tall spear upright` |
| priest | `a blonde priestess in a white and gold robe, holding a golden cross staff` |
| mage | `a wizard in a purple robe and pointed purple hat, holding a staff with a glowing cyan orb` |
| bomber | `a goggled bomber in a grey outfit, holding a round black bomb with a lit fuse` |
| bard | `a bard in an orange feathered cap and green vest, holding a lute` |
| frost | `an ice mage in a blue robe with a cyan hood, holding an ice crystal staff` |
| guard *(희귀)* | `a heavy guardian in shining gold plate armor, huge tower shield with a red emblem` |
| sniper *(희귀)* | `a hooded marksman in dark grey leather, holding a long crossbow` |
| twin *(영웅)* | `a young swordsman in a cyan tunic with a blue headband, holding a slim sword, energetic pose` |
| oracle *(영웅)* | `an astrologer in a deep blue robe with star patterns and a yellow star hat, holding a star staff` |
| riftchild *(전설)* | `a mysterious child with lilac hair in a violet robe, cyan glowing rift energy around the hands, magical aura` |
| dragon *(전설)* | `a dragon knight in crimson dragon-scale armor with horned helmet and orange cape, holding a flaming lance, heroic pose` |
| slime | `a green slime monster blob with big eyes` |
| goblin | `a small green goblin with red eyes, holding a dagger` |
| orc | `a big muscular orc warrior with green skin and tusks, holding an axe` |
| skeleton | `a skeleton archer holding a bow` |
| bat | `a purple void bat with spread wings, red eyes` |
| golem | `a huge stone golem boss with a glowing purple crystal core in its chest` |

## 4. 게임에 넣기

```bash
# 다운로드한 이미지 → 배경 제거 → 잘라내기 → 64x64 도트로 축소 → 색 수 정리
npm run sprite -- ~/Downloads/knight.png knight

# 결과: src/assets/sprites/knight.png  → npm run dev 화면에 바로 반영
```

옵션:
- `--size 48` : 더 굵은 도트 느낌 (작을수록 도트가 굵어짐). 기본 64.
- `--tol 30` : 배경을 너무 많이 지우면 낮추기 / 배경이 남으면 높이기. 기본 48.
- `--colors 16` : 색 수를 줄여 더 도트답게. 기본 24.

파일 이름(`id`)은 위 표의 id와 같아야 한다. 파일이 없으면 게임은 임시 도트를 그대로 쓴다 → **한 장씩 바꿔가며 확인 가능**.

## 5. 체크리스트 (교체할 때마다)

- [ ] 보드 위에서 다른 캐릭터와 **0.5초 안에 구분**되는가? (실루엣/대표색)
- [ ] 적과 아군이 헷갈리지 않는가? (적은 어둡고 채도 낮게, 아군은 밝게)
- [ ] 다른 캐릭터와 **선 굵기, 명암 방향, 머리 크기 비율**이 같은가?
- [ ] 배경 잔여물(흰 테두리) 없는가? → `--tol` 조정
- [ ] 저가형 폰 밝기에서도 보이는가?

## 6. 이후 필요한 아트 (우선순위)

1. 앱 아이콘 512×512 (스토어 필수)
2. 스토어 그래픽 이미지 1024×500 (스토어 필수)
3. 스토어 스크린샷 (게임 화면 캡처로 대체 가능, 최소 2장)
4. 전투 배경 720×1280 (`top-down pixel art dungeon floor, dark purple stone, glowing rift crack at the top`)
5. 스테이지별 배경 변형, UI 프레임, 이펙트

## 7. 주의

- **상업적 이용 가능 여부**: 드리미나 이용약관(무료/유료 플랜별 상업 이용 조건, 생성물 권리)을 출시 전에 반드시 확인하고, 생성 기록(프롬프트, 날짜)을 보관해 둘 것.
- 특정 게임/애니 캐릭터 이름이나 화풍을 프롬프트에 넣지 않는다 (저작권·스토어 심사 리스크).
- 폰트: 갈무리(Galmuri)는 OFL 라이선스 → 상업 게임 사용 가능, `public/fonts/OFL.md` 동봉 유지.
