import type { TripSearchRequest } from './TripSearchRequest';

export interface Attraction {
  id: string;
  name: string;
  description: string | null;
  articleUrl: string | null;
  officialUrl: string | null;
  pricing: {
    status: 'free' | 'known' | 'estimated' | 'unknown';
    groupCost: number | null;
    adultPrice?: number;
    currency?: string | null;
    childCosts?: number[];
    disclaimer?: string | null;
  };
  opening: Record<string, unknown>;
  transportation: {
    status: 'available' | 'unavailable';
    details?: string;
    sourceUrl: string | null;
  };
  source: {
    provider: string;
    articleUrl: string | null;
    retrievedAt: string;
    license: string;
    freshnessStatus: 'fresh' | 'stale' | 'unavailable';
  };
}

export interface AttractionSearchResponse {
  results: Attraction[];
  sourceStatus: 'fresh' | 'stale' | 'unavailable';
  search: TripSearchRequest;
  noResults: boolean;
}
