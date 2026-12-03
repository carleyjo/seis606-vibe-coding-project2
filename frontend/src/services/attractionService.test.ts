import { afterEach, describe, expect, it, vi } from 'vitest';
import { searchAttractions } from './attractionService';
import type { AttractionSearchResponse } from '../types/attraction';
import type { TripSearchRequest } from '../types/TripSearchRequest';

const request: TripSearchRequest = {
  city: 'London',
  startDate: '2026-12-10',
  endDate: '2026-12-12',
  adultCount: 2,
  childAges: [8],
  hasCar: false,
  budget: 100,
};

const responseBody: AttractionSearchResponse = {
  results: [{
    id: 'london-eye',
    name: 'London Eye',
    description: 'A riverside observation wheel.',
    articleUrl: 'https://en.wikivoyage.org/wiki/London',
    officialUrl: null,
    pricing: { status: 'known', groupCost: 75, adultPrice: 25, currency: 'GBP', childCosts: [25] },
    opening: { status: 'unknown' },
    transportation: { status: 'available', details: 'Take the Underground.', sourceUrl: null },
    source: {
      provider: 'Wikivoyage',
      articleUrl: 'https://en.wikivoyage.org/wiki/London',
      retrievedAt: '2026-12-02T00:00:00.000Z',
      license: 'CC BY-SA 4.0',
      freshnessStatus: 'fresh',
    },
  }],
  sourceStatus: 'fresh',
  search: request,
  noResults: false,
};

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('searchAttractions', () => {
  it('posts the backend TripSearch shape and returns backend results', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify(responseBody), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    );
    vi.stubGlobal('fetch', fetchMock);

    await expect(searchAttractions(request)).resolves.toEqual(responseBody.results);
    expect(fetchMock).toHaveBeenCalledWith('/api/attractions/search', expect.objectContaining({
      method: 'POST',
      body: JSON.stringify(request),
    }));
  });

  it('surfaces the backend error message', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(
      new Response(JSON.stringify({
        error: { code: 'INVALID_INPUT', message: 'City is required.', details: [] },
      }), { status: 400 }),
    ));

    await expect(searchAttractions(request)).rejects.toThrow('City is required.');
  });
});
