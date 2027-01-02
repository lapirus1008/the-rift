# Rift Stack — 작업 규칙

## 빌드 전 검수 (필수)

AAB를 만들거나 푸시하기 전에 **반드시** 아래를 통과시킨다. 하나라도 실패하면 고치고 다시 돌린다.

```bash
npm run check      # 타입 검사 + 단위 테스트 + 자동 플레이 검수
```

- `npm run playtest` (`tools/playtest.mjs`): 웹 빌드를 띄워 **실제 터치로** 화면을 오가고 전투를 여러 판 진행하며 검사한다.
  - 페이지/콘솔 오류, 없는 파일(404)
  - 전투 중 멈춤(게임 시간 정지), 한 단계에 너무 오래 머묾, 합체 연출이 안 끝남
  - 하트 표시 ↔ 실제 성벽 내구도, 지워진 오브젝트 참조 (연속 전투·다시 하기 후)
  - 한 번 눌렀는데 여러 명 배치, 축복/배너 탭이 배치로 이어짐
  - NaN 수치, 화면 밖 적, 남은 배치 음수
  - 글자가 화면 밖으로 잘림, 기본 화면 글자 겹침
  - 일시정지 / 계속하기, 가득 찬 열 흡수, 무료 소환
  - 화면 사진: `playtest-out/` (CI에서는 `rift-stack-playtest` 아티팩트)
- CI(`.github/workflows/android.yml`)도 같은 검수를 돌리고, **실패하면 APK/AAB를 만들지 않는다.**
- 다섯 부분(`ui`,`win`,`special`,`rules`,`lose`)을 동시에 돌린다. 빙고·조커·몬스터 이동·스킬 12종은 `rules`. 하나만: `npm run playtest -- --part=ui`
- 전투 수치·적·스테이지를 바꾸면 `npm run balance -- 31:12 45:20 endless:5` 로 재고 `docs/LEVEL_DESIGN.md` 에 적는다.
- 친구 서버 규칙(`firebase/firestore.rules`)이나 `src/core/friends.ts` 를 바꾸면 `docs/FRIENDS_SETUP.md` 의 에뮬레이터 검사를 돌린다.
- 새 기능을 넣으면 그 기능을 실제로 눌러 보는 검사를 `tools/playtest.mjs`에 같이 추가한다.
  버그를 고치면 그 버그가 다시 생기면 잡히는 검사를 추가한다.

## 사용자에게 빌드 전달

- 빌드가 끝나면 AAB를 내려받아 파일로 바로 보낸다.
- 출시 노트는 코드 블록 하나에 `<ko-KR>` / `</ko-KR>` 를 각각 따로 된 줄에 둔다.
- 버전: `android/app/build.gradle` 의 `versionName` + `src/version.ts` 를 같이 올린다. versionCode 는 CI 실행 번호.

## 보안

- 서명 키·시크릿 파일은 커밋하지 않는다 (`*.jks`, `*.keystore`, `.env*`).
- 세이브 형식을 바꾸면 `sanitize` 와 `tests/save.test.ts` 를 같이 고친다.

## 문서

- 기획: `docs/GDD.md`, 난이도: `docs/LEVEL_DESIGN.md`, 보안: `docs/SECURITY.md`, 출시 절차: `docs/RELEASE_CLOSED_TEST.md`
