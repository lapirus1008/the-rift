# RIFT STACK (균열 스택)

테트리스 가방처럼 랜덤으로 나오는 내 캐릭터들을 사목(중력 오목)처럼 세로 열에 떨어뜨려 쌓고,
위에서 내려오는 적을 막는 **탑뷰 2D 웨이브 디펜스** (안드로이드 / 웹).

- 기획서: [docs/GDD.md](docs/GDD.md)
- 엔진 선정 & 구조: [docs/TECH.md](docs/TECH.md)
- 아트(드리미나) 가이드: [docs/ART_GUIDE.md](docs/ART_GUIDE.md)
- 출시·운영 로드맵: [docs/ROADMAP.md](docs/ROADMAP.md)

## 실행

```bash
npm install
npm run dev     # http://localhost:5173 (폰은 같은 와이파이에서 http://<PC IP>:5173)
npm test
```

## 조작

1. 로비에서 **가방 편성** (8칸) → 스테이지 선택
2. 배치 단계: 이번 웨이브 적 구성과 쏟아져 나올 균열 지점이 표시됨. 열을 터치하면 현재 용사가 그 열 맨 아래 빈칸으로 떨어짐
3. HOLD 칸 터치로 보관/교체, NEXT로 다음 3개 확인, 같은 캐릭터끼리 겹치면 합체(★)
4. 다 놓으면 자동 전투: 몬스터는 자유롭게 움직이며 용사에게 달려들고, 용사는 제자리에서 싸움
5. 로비의 **용사 소환**에서 보석으로 특별 용사 획득 (확률 정보 공개, 60회 천장)

이전 프로젝트(BOX GAME - RIFT)는 `legacy/` 에 보관.
