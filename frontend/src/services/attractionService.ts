import { useCallback, useState } from 'react';
import type { TripSearchRequest } from '../types/TripSearchRequest';
import type { Attraction, AttractionSearchResponse } from '../types/attraction';

export type { Attraction } from '../types/attraction';

export interface AttractionSearchState {
  attractions: Attraction[];
  isLoading: boolean;
  error: string | null;
}

export interface UseAttractionSearchResult extends AttractionSearchState {
  search: (request: TripSearchRequest) => Promise<void>;
  clearError: () => void;
}

const searchEndpoint = '/api/attractions/search';

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

function isAttraction(value: unknown): value is Attraction {
  if (!isRecord(value) || !isRecord(value.pricing) || !isRecord(value.transportation) || !isRecord(value.source)) {
    return false;
  }
  return (
    typeof value.id === 'string' &&
    typeof value.name === 'string' &&
    (typeof value.description === 'string' || value.description === null) &&
    (typeof value.articleUrl === 'string' || value.articleUrl === null) &&
    (typeof value.officialUrl === 'string' || value.officialUrl === null) &&
    ['free', 'known', 'estimated', 'unknown'].includes(String(value.pricing.status)) &&
    (typeof value.pricing.groupCost === 'number' || value.pricing.groupCost === null) &&
    isRecord(value.opening) &&
    ['available', 'unavailable'].includes(String(value.transportation.status)) &&
    (typeof value.transportation.sourceUrl === 'string' || value.transportation.sourceUrl === null) &&
    typeof value.source.provider === 'string' &&
    (typeof value.source.articleUrl === 'string' || value.source.articleUrl === null) &&
    typeof value.source.retrievedAt === 'string' &&
    typeof value.source.license === 'string' &&
    ['fresh', 'stale', 'unavailable'].includes(String(value.source.freshnessStatus))
  );
}

function isSearchResponse(value: unknown): value is AttractionSearchResponse {
  return (
    isRecord(value) &&
    Array.isArray(value.results) &&
    value.results.every(isAttraction) &&
    ['fresh', 'stale', 'unavailable'].includes(String(value.sourceStatus)) &&
    isRecord(value.search) &&
    typeof value.noResults === 'boolean'
  );
}

async function readErrorMessage(response: Response): Promise<string> {
  try {
    const payload: unknown = await response.json();
    if (isRecord(payload) && isRecord(payload.error) && typeof payload.error.message === 'string') {
      return payload.error.message;
    }
  } catch {
    return `Attraction search failed with status ${response.status}.`;
  }
  return `Attraction search failed with status ${response.status}.`;
}

export async function searchAttractions(
  request: TripSearchRequest,
  signal?: AbortSignal,
): Promise<Attraction[]> {
  const response = await fetch(searchEndpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify(request),
    signal,
  });

  if (!response.ok) {
    throw new Error(await readErrorMessage(response));
  }

  const payload: unknown = await response.json();
  if (!isSearchResponse(payload)) {
    throw new Error('The attraction service returned an invalid response.');
  }

  return payload.results;
}

/**
 * Provides loading, error, and result state for attraction searches.
 */
export function useAttractionSearch(): UseAttractionSearchResult {
  const [state, setState] = useState<AttractionSearchState>({
    attractions: [],
    isLoading: false,
    error: null,
  });

  const search = useCallback(async (request: TripSearchRequest) => {
    setState({
      attractions: [],
      isLoading: true,
      error: null,
    });

    try {
      const attractions = await searchAttractions(request);
      setState({ attractions, isLoading: false, error: null });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unable to search attractions.';
      setState((currentState) => ({
        ...currentState,
        isLoading: false,
        error: message,
      }));
    }
  }, []);

  const clearError = useCallback(() => {
    setState((currentState) => ({ ...currentState, error: null }));
  }, []);

  return { ...state, search, clearError };
}
