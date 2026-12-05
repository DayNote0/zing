export type CoinPack = {
  id: string;
  coins: number;
  priceLabel: string;
  label: string;
  bonus?: string;
  highlight?: 'popular' | 'best';
};

export const COIN_PACKS: CoinPack[] = [
  {
    id: 'pack_100',
    coins: 100,
    priceLabel: '$1.99',
    label: 'Starter',
  },
  {
    id: 'pack_350',
    coins: 350,
    priceLabel: '$4.99',
    label: 'Popular',
    bonus: '+50 bonus coins',
    highlight: 'popular',
  },
  {
    id: 'pack_800',
    coins: 800,
    priceLabel: '$9.99',
    label: '+18%',
    bonus: '+150 bonus coins',
  },
  {
    id: 'pack_2000',
    coins: 2000,
    priceLabel: '$19.99',
    label: 'Best',
    bonus: '+500 bonus coins',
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
