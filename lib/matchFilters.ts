import * as SecureStore from 'expo-secure-store';

const KEY = 'zing_match_filters';

export type MatchFilters = {
  lookingFor: 'any' | 'male' | 'female';
  country: string;
  language: string;
};

export async function saveMatchFilters(filters: MatchFilters): Promise<void> {
  try {
    await SecureStore.setItemAsync(KEY, JSON.stringify(filters));
  } catch {
    // ignore — call screen falls back to defaults
  }
}

export async function loadMatchFilters(): Promise<MatchFilters> {
  try {
    const raw = await SecureStore.getItemAsync(KEY);
    if (!raw) return { lookingFor: 'any', country: 'ANY', language: 'ANY' };
    const parsed = JSON.parse(raw) as Partial<MatchFilters>;
    const lookingFor =
      parsed.lookingFor === 'male' || parsed.lookingFor === 'female'
        ? parsed.lookingFor
        : 'any';
    const country = typeof parsed.country === 'string' ? parsed.country : 'ANY';
    const language = typeof parsed.language === 'string' ? parsed.language : 'ANY';
    return { lookingFor, country, language };
  } catch {
    return { lookingFor: 'any', country: 'ANY', language: 'ANY' };
  }
}

export function matchFilterCost(filters: {
  lookingFor: string;
  country: string;
  language?: string;
}): number {
  const hasFilter =
    filters.lookingFor !== 'any' ||
    (filters.country !== 'ANY' && !!filters.country) ||
    (!!filters.language && filters.language !== 'ANY');
  return hasFilter ? 10 : 0;
}
