export type CountryOption = { code: string; name: string; flag: string };

export const COUNTRIES: CountryOption[] = [
  { code: 'TR', name: 'Türkiye', flag: '🇹🇷' },
  { code: 'US', name: 'United States', flag: '🇺🇸' },
  { code: 'GB', name: 'United Kingdom', flag: '🇬🇧' },
  { code: 'DE', name: 'Germany', flag: '🇩🇪' },
  { code: 'FR', name: 'France', flag: '🇫🇷' },
  { code: 'NL', name: 'Netherlands', flag: '🇳🇱' },
  { code: 'AZ', name: 'Azerbaijan', flag: '🇦🇿' },
  { code: 'SA', name: 'Saudi Arabia', flag: '🇸🇦' },
  { code: 'AE', name: 'UAE', flag: '🇦🇪' },
  { code: 'RU', name: 'Russia', flag: '🇷🇺' },
  { code: 'BR', name: 'Brazil', flag: '🇧🇷' },
  { code: 'IN', name: 'India', flag: '🇮🇳' },
];

export function countryLabel(code?: string | null) {
  if (!code) return 'Worldwide';
  const hit = COUNTRIES.find((c) => c.code === code);
  return hit ? `${hit.flag} ${hit.name}` : code;
}

export function countryFlag(code?: string | null) {
  if (!code) return '🌍';
  return COUNTRIES.find((c) => c.code === code)?.flag ?? '🌍';
}
