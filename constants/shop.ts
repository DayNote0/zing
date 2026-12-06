export type CoinPack = {
  id: string;
  /** App Store / Play Console product id — create these exactly */
  storeProductId: string;
  coins: number;
  /** Display price (store shows the real localized price) */
  priceLabel: string;
  /** USD amount for console setup */
  priceUsd: number;
  label: string;
  bonus?: string;
  highlight?: 'popular' | 'best';
};

/**
 * In-app purchase catalog.
 * Create these product IDs in App Store Connect + Google Play Console.
 */
export const COIN_PACKS: CoinPack[] = [
  {
    id: 'pack_100',
    storeProductId: 'com.eyvazco.zing.coins.100',
    coins: 100,
    priceLabel: '$0.99',
    priceUsd: 0.99,
    label: 'Starter',
  },
  {
    id: 'pack_350',
    storeProductId: 'com.eyvazco.zing.coins.350',
    coins: 350,
    priceLabel: '$2.99',
    priceUsd: 2.99,
    label: 'Popular',
    highlight: 'popular',
  },
  {
    id: 'pack_800',
    storeProductId: 'com.eyvazco.zing.coins.800',
    coins: 800,
    priceLabel: '$6.99',
    priceUsd: 6.99,
    label: 'Plus',
  },
  {
    id: 'pack_2000',
    storeProductId: 'com.eyvazco.zing.coins.2000',
    coins: 2000,
    priceLabel: '$14.99',
    priceUsd: 14.99,
    label: 'Best',
    highlight: 'best',
  },
];

/** Flat coin cost when any match filter is applied */
export const FILTER_COST = {
  flat: 10,
  gender: 10,
  country: 10,
} as const;

export const STARTER_COINS = 100;

export const IAP_PRODUCT_IDS = COIN_PACKS.map((p) => p.storeProductId);
