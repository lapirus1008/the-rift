# 온라인 친구 켜기 (Firebase, 한 번만)

**상태: 완료.** 프로젝트 `rift-stack-58be8`, 0.6.3 부터 켜짐. 규칙을 바꾸면 4번(게시)을 다시 하고 아래 `--live` 검사를 돌린다.

켜기 전에는 **명함 코드**를 메신저로 주고받는 방식만 됩니다(받은 시점의 정보). 아래를 마치면 8자 친구 코드로 서로의 스테이지·전투력을 바로 조회하고 친구 신청도 주고받습니다.

메뉴 이름은 콘솔 버전에 따라 조금 다를 수 있습니다. 괄호 안은 다른 버전의 이름입니다.

1. https://console.firebase.google.com → 프로젝트 만들기. 새 프로젝트든 기존 Google Cloud 프로젝트 **Rift Stack** 이든 상관없습니다. 요금제는 무료(Spark) 그대로.
2. **보안 → Authentication** (빌드 → Authentication) → **시작하기** → **로그인 방법** 탭 → **익명** → 사용 설정 → 저장
3. **데이터베이스 및 스토리지 → Firestore** (빌드 → Firestore Database) → **데이터베이스 만들기** → **Standard 버전** → 데이터베이스 ID `(default)` 그대로 → 위치 `asia-northeast3 (Seoul)` → **프로덕션 모드** → 만들기. 위치는 나중에 못 바꿉니다.
4. Firestore의 **규칙** 탭 → 내용을 모두 지우고 `firebase/firestore.rules` 내용을 붙여넣기 → **게시**
5. 톱니바퀴 **프로젝트 설정 → 일반 → 내 앱 → 웹 `</>`** → 닉네임 `rift-stack`, 호스팅은 체크하지 않음 → 앱 등록 → 화면에 나오는 `apiKey` 와 `projectId` 두 줄을 채팅에 붙여 주세요. (이 두 값은 비밀번호가 아니라 앱에 원래 들어가는 공개 값입니다. 서비스 계정 키 JSON 은 비밀 값이니 만들거나 보내지 마세요)
6. 온라인 친구를 켠 버전을 올릴 때 Play Console **데이터 보안** 수정 (아래)

## 길드 켜기 (0.7.0, 규칙만 다시 게시)

길드는 새 서버 규칙이 게시돼야 열립니다. 그 전에는 길드 화면에 "길드 서버를 준비하고 있어요"가 나오고 연습만 됩니다. 친구 기능은 그대로 됩니다.

1. https://console.firebase.google.com/project/rift-stack-58be8/firestore/databases/-default-/rules 를 연다
2. 규칙 내용을 모두 지우고 `firebase/firestore.rules` 내용을 붙여넣는다
3. **게시**를 누른다 (1분 안에 적용)

색인을 따로 만들 필요는 없습니다. 이름 신고는 Firestore 데이터의 `reports` 에서 확인합니다.

## 데이터 보안 수정 (온라인 친구를 켠 버전을 올릴 때)

- 수집: **개인 정보 → 이름**(별명. 콘솔에 '별명' 항목은 따로 없고 '이름'에 닉네임이 포함된다), **앱 활동 → 앱 상호작용**(스테이지·전투력), **기기 또는 기타 ID**(익명 계정 번호)
- 목적: 앱 기능 / 선택 사항(사용자가 켤 때만) / 전송 중 암호화 예 / 삭제 요청 가능 예 (친구 화면 → 온라인 정보 삭제)

## 무료 한도

Firestore 무료 한도는 콘솔의 **사용량** 탭에서 확인합니다. 이용자가 늘어 한도에 닿으면 친구 조회만 잠시 안 되고 게임은 그대로 됩니다.

## 검사

`firebase/firestore.rules` 를 고치면 에뮬레이터로 확인합니다 (Java 21 은 firebase-tools 14).

```bash
npx firebase-tools@14 emulators:exec --project demo-rift --config firebase/firebase.json "node tools/rules-test.mjs && node tools/friends-test.mjs"
```

진짜 서버 확인 (임시 계정을 만들고 끝나면 지운다):

```bash
node tools/rules-test.mjs --live && node tools/friends-test.mjs --live
```
