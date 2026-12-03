# 엔진 선택 & 기술 구조

## 결론: **Phaser 4 (TypeScript) + Vite + Capacitor(안드로이드)**

## 후보 비교

| | **Phaser 4 + Capacitor** ✅ | Godot 4 | Unity 6 |
|---|---|---|---|
| 2D 도트 게임 적합성 | 좋음 | 매우 좋음 | 좋음 |
| 이 게임 규모(유닛 20 + 적 수십)의 성능 | 충분 (WebGL) | 매우 좋음 | 매우 좋음 |
| 기존 경험(JS/Node)과의 연결 | **그대로 활용** | GDScript 새로 배움 | C# 새로 배움 |
| AI 협업(Claude Code)으로 개발·검증 | **코드만으로 전부 가능, 헤드리스 브라우저로 자동 플레이 테스트 가능** | 가능하지만 에디터 중심 | 에디터 의존 큼, 자동 검증 어려움 |
| 수정 → 확인 속도 | 저장 즉시 브라우저 반영 | 빠름 | 느림 |
| 플레이스토어 배포 | Capacitor로 AAB 생성 | 내보내기 지원 | 지원 |
| 광고/결제/플레이게임즈 | Capacitor 플러그인 | 플러그인 | 공식 지원 최상 |
| 웹 버전 동시 제공 (테스터 공유, 홍보) | **링크 하나로 가능** | 가능 | 무거움 |
| 비용 | 무료 | 무료 | 무료 (매출 조건부) |

**Phaser를 고른 이유**
1. 이 게임은 그리드 퍼즐 + 단순 2D 전투라 네이티브 엔진의 성능 이점이 크지 않다.
2. 이전 프로젝트가 JS/Node라 학습 비용이 없다.
3. 모든 것이 코드라서 Claude Code가 직접 만들고, **봇이 실제로 스테이지를 플레이해서 밸런스를 검증**할 수 있다 (실제로 v0.1 밸런스 표는 봇 결과).
4. 같은 빌드를 웹으로도 바로 띄울 수 있어 비공개 테스터 모집·피드백이 쉽다.

**나중에 엔진을 바꿔야 하는 신호**: 저가형 안드로이드에서 30fps 미만이 지속되거나, 3D/대규모 파티클이 필요해질 때. 핵심 로직(`src/core`, `src/data`)은 엔진과 분리해 두어 이식 비용을 줄였다.

## 폴더 구조

```
src/
  core/        엔진과 무관한 순수 로직 (테스트 대상)
    Bag.ts       테트리스식 가방 랜덤 (시드 RNG 포함)
    Board.ts     중력 보드: 배치/합체/붕괴
    save.ts      저장 (localStorage + 안드로이드 네이티브 저장소 이중 저장)
  data/        밸런스 데이터 (캐릭터/적/스테이지) — 숫자는 여기서만 수정
  scenes/      Phaser 화면: Boot → Menu(로비) → BagEdit(가방) → Battle(전투)
  ui/theme.ts  색, 폰트, 버튼/패널 공용 UI
  art/pixels.ts 임시 도트 스프라이트 (진짜 그림이 오면 자동 대체)
  assets/sprites/<id>.png  ← 드리미나 그림을 여기 넣으면 자동 적용
tools/process-sprite.mjs  AI 이미지 → 도트 스프라이트 변환
tests/         vitest 단위 테스트
android/       Capacitor 안드로이드 프로젝트 (Android Studio로 열 수 있음)
legacy/        이전 프로젝트(BOX GAME - RIFT) 보관
```

## 명령어

```bash
npm install
npm run dev          # 개발 서버 (같은 와이파이의 폰에서 http://<PC IP>:5173 접속 가능)
npm test             # 단위 테스트
npm run typecheck
npm run build        # dist/ 생성
npx cap sync android # dist 를 안드로이드 프로젝트로 복사
npx cap open android # Android Studio 열기 → 실기기 실행
```

## 플랫폼 처리

- 세로 고정 (AndroidManifest `screenOrientation="portrait"`)
- 해상도: 720×1280 고정 좌표계 + FIT 스케일 (기기 비율이 달라도 레터박스)
- 안드로이드 뒤로가기: 전투 중 → 일시정지, 가방 화면 → 로비, 로비 → 앱 종료
- 앱이 백그라운드로 가면 전투 자동 일시정지
- 폰트: 갈무리11 (OFL 라이선스, 한글 도트 폰트) 내장

## CI (GitHub Actions)

`.github/workflows/android.yml`
- 푸시할 때마다: 타입체크 → 테스트 → 웹 빌드 → **디버그 APK** (Actions 탭 아티팩트에서 받아 폰에 바로 설치 가능)
- Release 발행/수동 실행 시: **서명된 AAB** (플레이스토어 업로드 파일). 필요한 GitHub Secrets:
  - `RIFT_KEYSTORE_B64` (키스토어 파일 base64), `RIFT_KEYSTORE_PASSWORD`, `RIFT_KEY_ALIAS`, `RIFT_KEY_PASSWORD`
