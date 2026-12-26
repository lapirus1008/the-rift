/**
 * 캐시샵 상품. id 는 Play Console > 수익 창출 > 인앱 상품의 "제품 ID"와 똑같아야 한다.
 * 가격은 Play Console에서 정하고, 게임은 스토어에서 받아온 가격을 표시한다 (아래 krw 는 기본 표시용).
 */
export type Grant = { gems?: number; gold?: number; monthlyDays?: number };

export interface ShopProduct {
  id: string;
  name: string;
  desc: string;
  krw: number;
  /** 1회 한정 (Play Console에서도 "소모성"으로 두되, 게임에서 1회만 판매) */
  once?: boolean;
  grant: Grant;
  /** 강조 표시 */
  badge?: string;
  /** 이 스테이지를 깬 뒤에만 노출 */
  showAfterStage?: number;
}

export const PACKAGES: ShopProduct[] = [
  {
    id: 'starter_pack', name: '스타터 팩', desc: '보석 1,000 + 골드 30,000 (1회 한정)', krw: 5900, once: true,
    grant: { gems: 1000, gold: 30000 }, badge: '가성비 최고',
  },
  {
    id: 'monthly_pass', name: '월정액 (30일)', desc: '즉시 보석 300 + 30일간 매일 보석 100', krw: 5900,
    grant: { gems: 300, monthlyDays: 30 }, badge: '총 3,300 보석',
  },
  {
    id: 'breakthrough_pack', name: '돌파 패키지', desc: '보석 1,500 + 골드 150,000 (1회 한정)', krw: 12000, once: true,
    grant: { gems: 1500, gold: 150000 }, badge: '막혔다면!', showAfterStage: 25,
  },
];

export const GEM_PACKS: ShopProduct[] = [
  { id: 'gems_120', name: '보석 120', desc: '', krw: 1200, grant: { gems: 120 } },
  { id: 'gems_650', name: '보석 650', desc: '+8% 보너스', krw: 5900, grant: { gems: 650 } },
  { id: 'gems_1400', name: '보석 1,400', desc: '+17% 보너스', krw: 12000, grant: { gems: 1400 } },
  { id: 'gems_4000', name: '보석 4,000', desc: '+21% 보너스', krw: 33000, grant: { gems: 4000 } },
  { id: 'gems_9000', name: '보석 9,000', desc: '+30% 보너스', krw: 69000, grant: { gems: 9000 } },
];

export const ALL_PRODUCTS = [...PACKAGES, ...GEM_PACKS];

/** 보석 → 골드 교환. 30단계 기준 보석 100 = 3,000골드 = 반복 클리어 3판쯤. 더 후하면 반복도 각성 골드도 의미를 잃는다 */
export const goldExchange = (gemCost: number, clearedStage: number) =>
  Math.round(((1500 + 50 * clearedStage) * (gemCost / 100) * (gemCost >= 500 ? 1.1 : 1)) / 50) * 50;
