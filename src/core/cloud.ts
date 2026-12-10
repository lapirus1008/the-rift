/**
 * 계정 연동 (Google Play 게임즈 저장된 게임). 네이티브: android/app/.../PlayGamesPlugin.java
 * 클라우드에는 서명된 세이브 문자열을 그대로 올리고, 받을 때 서명·값 검사를 다시 한다.
 */
import { Capacitor, registerPlugin } from '@capacitor/core';
import { encodeSave, decodeSave, sanitize, load, SaveData } from './save';

interface PlayGamesPlugin {
  status(): Promise<{ signedIn: boolean; player?: string }>;
  signIn(): Promise<{ signedIn: boolean; player?: string }>;
  save(o: { data: string; description: string }): Promise<{ when: number }>;
  load(): Promise<{ data?: string; when?: number }>;
}

const PlayGames = registerPlugin<PlayGamesPlugin>('PlayGames');

export interface CloudState {
  available: boolean;
  signedIn: boolean;
  player?: string;
}

export const cloudAvailable = () => Capacitor.getPlatform() === 'android';

/** 진행도 요약: 클리어한 스테이지 수 */
export const progressOf = (s: SaveData) => Object.values(s.stars).filter((v) => v > 0).length;

export async function cloudState(): Promise<CloudState> {
  if (!cloudAvailable()) return { available: false, signedIn: false };
  try {
    return { available: true, ...(await PlayGames.status()) };
  } catch {
    return { available: true, signedIn: false };
  }
}

export async function cloudSignIn(): Promise<CloudState> {
  if (!cloudAvailable()) return { available: false, signedIn: false };
  try {
    return { available: true, ...(await PlayGames.signIn()) };
  } catch {
    return { available: true, signedIn: false };
  }
}

/** 지금 진행을 클라우드에 저장. 실패하면 오류 문구 */
export async function cloudSave(s: SaveData = load()): Promise<string | null> {
  if (!cloudAvailable()) return '휴대폰 앱에서만 쓸 수 있어요';
  try {
    await PlayGames.save({ data: encodeSave(s), description: `스테이지 ${progressOf(s)}개 클리어` });
    return null;
  } catch {
    return '저장하지 못했어요. 인터넷 연결을 확인해 주세요';
  }
}

/** 클라우드 세이브 받기. 서명이 맞는 것만 */
export async function cloudLoad(): Promise<{ error?: string; data?: SaveData; when?: number }> {
  if (!cloudAvailable()) return { error: '휴대폰 앱에서만 쓸 수 있어요' };
  try {
    const r = await PlayGames.load();
    if (!r.data) return {};
    const d = decodeSave(r.data);
    if (!d || d.status !== 'ok') return { error: '클라우드 저장 파일이 손상됐어요' };
    return { data: sanitize(d.data), when: r.when };
  } catch {
    return { error: '불러오지 못했어요. 인터넷 연결을 확인해 주세요' };
  }
}
