/**
 * 보상형 광고 (AdMob). 강제 전면 광고는 쓰지 않고, 유저가 직접 눌러서 보는 광고만.
 *
 * - 앱(Android): AdMob 보상형 광고
 * - 개발 서버(npm run dev): 가짜 광고(1초 대기 후 보상) → 흐름 테스트용
 * - 그 외 웹: 광고 없음 (버튼 숨김)
 *
 * 실제 광고 단위 ID 사용 중. 앱 ID는 android/app/src/main/res/values/strings.xml 의 admob_app_id.
 * 개발 중 테스트 광고로 돌리려면 REWARDED_ID = TEST_REWARDED_ID 로 바꾼다.
 * (본인 폰은 AdMob 설정 → 테스트 기기에 등록해서 실제 광고 클릭으로 인한 계정 정지를 피할 것)
 */
import { Capacitor } from '@capacitor/core';
import { AdMob, RewardAdPluginEvents } from '@capacitor-community/admob';
import { load, persist } from './save';

const TEST_REWARDED_ID = 'ca-app-pub-3940256099942544/5224354917';
/** AdMob: Rift Stack / rewarded_main */
export const REWARDED_ID: string = 'ca-app-pub-4704949910760770/4833966101';
export const IS_TEST_ADS = REWARDED_ID === TEST_REWARDED_ID;

/** 광고 종류별 하루 최대 횟수 */
export const AD_LIMITS = {
  /** 로비 무료 보석 */
  gems: 3,
  /** 승리 보상 골드 2배 */
  doubleGold: 5,
  /** 패배 시 이어하기 (전투당 1회와 별개로 하루 제한) */
  revive: 3,
} as const;
export type AdKind = keyof typeof AD_LIMITS;
export const AD_GEMS = 20;

type Mode = 'native' | 'mock' | 'off';
let mode: Mode = 'off';
let loaded = false;
let loading: Promise<void> | null = null;

export function adsAvailable() {
  return mode !== 'off';
}

const today = () => new Date().toISOString().slice(0, 10);

/** 오늘 남은 횟수 */
export function adsLeft(kind: AdKind): number {
  const s = load();
  if (s.adDay !== today()) return AD_LIMITS[kind];
  return Math.max(0, AD_LIMITS[kind] - (s.adCount[kind] ?? 0));
}

function countAd(kind: AdKind) {
  const s = load();
  if (s.adDay !== today()) {
    s.adDay = today();
    s.adCount = {};
  }
  s.adCount[kind] = (s.adCount[kind] ?? 0) + 1;
  persist();
}

function preload() {
  if (mode !== 'native' || loaded) return loading ?? Promise.resolve();
  loading = AdMob.prepareRewardVideoAd({ adId: REWARDED_ID, isTesting: IS_TEST_ADS })
    .then(() => {
      loaded = true;
    })
    .catch(() => {
      loaded = false;
    })
    .finally(() => {
      loading = null;
    });
  return loading;
}

export async function initAds() {
  if (Capacitor.isNativePlatform()) {
    try {
      await AdMob.initialize({ initializeForTesting: IS_TEST_ADS });
      // EU 등 동의가 필요한 지역이면 동의 화면 (그 외 지역은 아무것도 안 뜸)
      try {
        const info = await AdMob.requestConsentInfo();
        if (info.isConsentFormAvailable && info.status === 'REQUIRED') await AdMob.showConsentForm();
      } catch {
        /* 동의 확인 실패해도 광고는 비개인화로 동작 */
      }
      mode = 'native';
      void preload();
    } catch {
      mode = 'off';
    }
  } else if (import.meta.env.DEV) {
    mode = 'mock';
  }
}

/**
 * 보상형 광고를 보여주고, 끝까지 봐서 보상을 받을 자격이 생기면 true.
 * 하루 제한을 넘었거나 광고를 못 불러오면 false.
 */
export async function showRewarded(kind: AdKind): Promise<{ ok: boolean; reason?: string }> {
  if (mode === 'off') return { ok: false, reason: '광고를 사용할 수 없어요' };
  if (adsLeft(kind) <= 0) return { ok: false, reason: '오늘은 더 볼 수 없어요' };
  if (mode === 'mock') {
    await new Promise((r) => setTimeout(r, 1000));
    countAd(kind);
    return { ok: true };
  }
  if (!loaded) await preload();
  if (!loaded) return { ok: false, reason: '광고를 불러오지 못했어요. 잠시 후 다시 시도해 주세요' };

  let rewarded = false;
  let onClosed!: () => void;
  const closed = new Promise<void>((r) => (onClosed = r));
  // 광고를 띄우기 전에 리스너 등록을 끝낸다 (닫힘 이벤트를 놓치지 않게)
  const subs = await Promise.all([
    AdMob.addListener(RewardAdPluginEvents.Rewarded, () => {
      rewarded = true;
    }),
    AdMob.addListener(RewardAdPluginEvents.Dismissed, () => onClosed()),
    AdMob.addListener(RewardAdPluginEvents.FailedToShow, () => onClosed()),
  ]);
  try {
    loaded = false;
    await AdMob.showRewardVideoAd();
    await closed;
  } catch {
    /* 표시 실패 */
  } finally {
    subs.forEach((h) => void h.remove());
    void preload();
  }
  if (rewarded) countAd(kind);
  return rewarded ? { ok: true } : { ok: false, reason: '광고를 끝까지 봐야 보상을 받아요' };
}
