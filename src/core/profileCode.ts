/**
 * 친구에게 보여 주는 내 정보(명함)와 공유 코드. 세이브·화면·서버에서 같이 쓴다.
 * 남이 보낸 값이므로 읽을 때 전부 범위를 검사한다 (cleanCard).
 */
import { UNITS, MAX_LEVEL, MAX_AWAKEN } from '../data/units';

export const FRIEND_MAX = 30;
export const NAME_MAX = 10;

/** 명함: 개인정보 없이 게임 진행만 */
export interface Card {
  name: string;
  stage: number;
  power: number;
  endless: number;
  /** 지원 보내는 용사 */
  hero: string;
  lv: number;
  aw: number;
  bag: string[];
  /** 만든 시각(ms) */
  at: number;
}
export interface Friend extends Card {
  /** 온라인 친구 코드(8자) 또는 오프라인 코드의 고유 번호('X'로 시작) */
  code: string;
}

const BAD = ['시발', '씨발', '병신', '지랄', '개새', '새끼', '좆', '보지', '자지', '섹스', 'fuck', 'shit', 'sex', 'bitch', '운영자', '관리자', 'admin'];
/** 별명: 한글·영문·숫자·공백만, 10자까지. 욕설·사칭은 빈 문자열 */
export function cleanName(v: unknown): string {
  if (typeof v !== 'string') return '';
  const n = [...v.replace(/[^가-힣ㄱ-ㅎㅏ-ㅣa-zA-Z0-9 _-]/g, '').replace(/\s+/g, ' ').trim()].slice(0, NAME_MAX).join('').trim();
  const flat = n.toLowerCase().replace(/[\s_-]/g, '');
  return BAD.some((b) => flat.includes(b)) ? '' : n;
}

const int = (v: unknown, lo: number, hi: number) => {
  const n = Number(v);
  return Number.isFinite(n) ? Math.min(hi, Math.max(lo, Math.floor(n))) : lo;
};

export function cleanCard(raw: unknown): Card | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const r = raw as Record<string, unknown>;
  const hero = typeof r.hero === 'string' && Object.hasOwn(UNITS, r.hero) ? r.hero : '';
  if (!hero) return null;
  return {
    name: cleanName(r.name) || '이름 없는 용사',
    stage: int(r.stage, 0, 60),
    power: int(r.power, 0, 99_999),
    endless: int(r.endless, 0, 200),
    hero,
    lv: int(r.lv, 1, MAX_LEVEL),
    aw: UNITS[hero].rarity === 'common' ? 0 : int(r.aw, 0, MAX_AWAKEN),
    bag: (Array.isArray(r.bag) ? r.bag : []).filter((x): x is string => typeof x === 'string' && Object.hasOwn(UNITS, x)).slice(0, 8),
    at: int(r.at, 0, 8_640_000_000_000_000),
  };
}

/** 온라인 코드 글자: 헷갈리는 0·O·1·I·L 제외 */
export const CODE_CHARS = '23456789ABCDEFGHJKMNPQRSTUVWXYZ';
export const isOnlineCode = (c: string) => /^[2-9A-HJKMNP-Z]{8}$/.test(c);

export function cleanFriend(raw: unknown): Friend | null {
  const c = cleanCard(raw);
  const code = (raw as { code?: unknown } | null)?.code;
  if (!c || typeof code !== 'string' || !(isOnlineCode(code) || /^X[a-z0-9]{6,14}$/.test(code))) return null;
  return { ...c, code };
}

/** 오프라인 명함 코드 (서버 없이 메신저로 주고받기). id = 만든 사람 구분용 */
export function encodeCard(c: Card, id: string): string {
  const body = JSON.stringify([id, c.name, c.stage, c.power, c.endless, c.hero, c.lv, c.aw, c.bag.join('.'), c.at]);
  return 'RF1-' + btoa(String.fromCharCode(...new TextEncoder().encode(body)));
}

export function decodeCard(text: string): Friend | null {
  // 메신저에서 앞뒤 안내 문구까지 통째로 복사해도 찾아낸다
  const m = text.replace(/[\r\n]+/g, ' ').match(/RF1-([A-Za-z0-9+/=]{20,1200})/);
  if (!m) return null;
  try {
    const a = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(m[1]), (ch) => ch.charCodeAt(0))));
    if (!Array.isArray(a)) return null;
    const [code, name, stage, power, endless, hero, lv, aw, bag, at] = a;
    return cleanFriend({ code, name, stage, power, endless, hero, lv, aw, bag: String(bag).split('.'), at });
  } catch {
    return null;
  }
}
