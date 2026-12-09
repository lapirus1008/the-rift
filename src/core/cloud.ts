/**
 * 계정 연동 (Google Play 게임즈 클라우드 저장). 네이티브 플러그인은 android/app 의 CloudSavePlugin.
 * Play Console 에서 Play 게임즈 서비스를 설정하기 전에는 available=false.
 */
export interface CloudState {
  available: boolean;
  signedIn: boolean;
  player?: string;
}

export async function cloudState(): Promise<CloudState> {
  return { available: false, signedIn: false };
}

export async function cloudSignIn(): Promise<CloudState> {
  return cloudState();
}

export async function cloudSave(): Promise<string | null> {
  return '아직 준비 중이에요';
}

export async function cloudLoad(): Promise<{ error?: string; data?: unknown; when?: number }> {
  return { error: '아직 준비 중이에요' };
}
