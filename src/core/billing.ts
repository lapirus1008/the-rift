/**
 * 인앱결제 (Google Play Billing) — cordova-plugin-purchase 사용.
 * - 안드로이드 앱 안: 실제 결제
 * - 개발 서버(npm run dev): 가짜 결제로 즉시 지급 (화면 확인용)
 * - 그 외 웹: 구매 불가
 */
import { ALL_PRODUCTS } from '../data/shop';
import { load, persist, applyGrant } from './save';

type Mode = 'native' | 'mock' | 'unavailable';
let mode: Mode = 'unavailable';
// eslint-disable-next-line @typescript-eslint/no-explicit-any
let C: any = null;
const listeners = new Set<(productId: string) => void>();

export const billingMode = () => mode;
export function onPurchased(cb: (productId: string) => void) {
  listeners.add(cb);
  return () => listeners.delete(cb);
}

/**
 * 결제 1건 지급. 같은 거래 id 는 한 번만 지급한다.
 * 1회 한정 상품은 상점 화면에서 막고, 혹시 두 번 결제된 경우(대기 결제 등)에도 돈을 낸 만큼은 지급한다.
 * @returns 지급했으면 true
 */
export function deliver(productId: string, txnId: string): boolean {
  if (!txnId) return false;
  const s = load();
  if (s.purchases.includes(txnId)) return false; // 같은 결제 중복 지급 방지
  const p = ALL_PRODUCTS.find((x) => x.id === productId);
  if (!p) return false; // 모르는 상품 id 는 지급하지 않음
  s.purchases.push(txnId);
  if (s.purchases.length > 500) s.purchases.splice(0, s.purchases.length - 500);
  if (p.once && !s.oneTime.includes(p.id)) s.oneTime.push(p.id);
  applyGrant(s, p.grant);
  persist();
  listeners.forEach((cb) => cb(productId));
  return true;
}

export async function initBilling() {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const w = window as any;
  // 안드로이드 앱이면 코르도바 플러그인 로딩(deviceready)을 기다린다
  if (w.Capacitor?.isNativePlatform?.() && !w.CdvPurchase) {
    await new Promise<void>((res) => {
      document.addEventListener('deviceready', () => res(), { once: true });
      setTimeout(res, 5000);
    });
  }
  C = w.CdvPurchase;
  if (!C) {
    mode = import.meta.env.DEV ? 'mock' : 'unavailable';
    return;
  }
  const { store, ProductType, Platform } = C;
  store.register(ALL_PRODUCTS.map((p) => ({ id: p.id, type: ProductType.CONSUMABLE, platform: Platform.GOOGLE_PLAY })));
  store
    .when()
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    .approved((t: any) => {
      // Google Play 거래만, 거래 id 가 있는 것만 지급 (대기 중 결제는 approved 가 오지 않는다)
      if (t.platform !== Platform.GOOGLE_PLAY || !t.transactionId) return;
      for (const p of t.products) deliver(p.id, `${t.transactionId}:${p.id}`);
      t.finish(); // 소모 처리 → 다시 구매 가능
    });
  const errors = await store.initialize([Platform.GOOGLE_PLAY]);
  mode = 'native';
  if (errors?.length) console.warn('billing init', errors);
}

/** 스토어에서 받은 현지화 가격 (예: ₩5,900). 없으면 undefined */
export function priceOf(id: string): string | undefined {
  if (mode !== 'native') return undefined;
  return C.store.get(id)?.pricing?.price;
}

export async function buy(id: string): Promise<string | null> {
  if (mode === 'mock') {
    deliver(id, `mock-${Date.now()}`);
    return null;
  }
  if (mode !== 'native') return '앱에서만 구매할 수 있어요';
  const offer = C.store.get(id)?.getOffer();
  if (!offer) return '상품 정보를 불러오지 못했어요';
  const err = await offer.order();
  return err && err.code !== C.ErrorCode.PAYMENT_CANCELLED ? err.message ?? '결제 실패' : null;
}
