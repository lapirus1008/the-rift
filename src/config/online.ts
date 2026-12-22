/**
 * 친구 서버(Firebase) 설정. 비어 있으면 온라인 기능은 꺼지고 "명함 코드" 주고받기만 된다.
 * apiKey 는 비밀번호가 아니라 앱에 원래 들어가는 공개 식별자. 접근 통제는 firebase/firestore.rules 가 한다.
 * 설정 방법: docs/FRIENDS_SETUP.md
 */
const env = import.meta.env as Record<string, string | undefined>;
export const ONLINE = {
  apiKey: env.VITE_FB_KEY ?? 'AIzaSyCmH8WYSB8cE50HABA_9ODoQS8v5du0rSg',
  projectId: env.VITE_FB_PROJECT ?? 'rift-stack-58be8',
  /** 자동 검수·개발용 에뮬레이터 주소 */
  authHost: env.VITE_FB_AUTH_HOST ?? 'https://identitytoolkit.googleapis.com',
  tokenHost: env.VITE_FB_TOKEN_HOST ?? 'https://securetoken.googleapis.com',
  dbHost: env.VITE_FB_DB_HOST ?? 'https://firestore.googleapis.com',
};
export const onlineReady = () => !!(ONLINE.apiKey && ONLINE.projectId);
