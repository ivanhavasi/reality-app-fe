import {AreaPriceComparison, ListingCorrection, RealEstate, RealEstateMapPoint, UpdatedWithin} from '../types/realEstate';
import {BuildingType, TransactionType} from '../types/property';
import {formatMaxDistance, MaxDistance, NearbyPlace} from '../types/places';
import {API_BASE_URL, getAuthHeaders, handleApiError, apiRequest} from "./api";

export type SortDirection = 'ASC' | 'DESC';

export const fetchRealEstateById = async (id: string): Promise<RealEstate> => {
  const url = `${API_BASE_URL}/api/real-estates/${id}`;

  const res = await fetch(url);

  if (!res.ok) {
    const error = await res.text();
    throw new Error(error || 'Failed to fetch real estate details');
  }

  return await res.json();
};

// admins only; returns the listing with its prices per m² and position recalculated
export const correctRealEstate = async (id: string, correction: ListingCorrection): Promise<RealEstate> => {
  const res = await apiRequest(`${API_BASE_URL}/api/real-estates/${id}`, {
    method: 'PUT',
    headers: { ...getAuthHeaders(), 'Content-Type': 'application/json' },
    body: JSON.stringify(correction),
  });
  if (!res.ok) await handleApiError(res, 'Failed to save the listing');
  return await res.json();
};

// null when there are too few similar listings nearby
export const fetchAreaPriceComparison = async (id: string, signal?: AbortSignal): Promise<AreaPriceComparison | null> => {
  const res = await fetch(`${API_BASE_URL}/api/real-estates/${id}/area-price`, { signal });
  if (res.status === 204) return null;
  if (!res.ok) throw new Error('Failed to compare the price with the area');
  return await res.json();
};

// empty for a listing without coordinates or before places are imported
export const fetchNearbyPlaces = async (id: string, signal?: AbortSignal): Promise<NearbyPlace[]> => {
  const res = await fetch(`${API_BASE_URL}/api/real-estates/${id}/nearby`, { signal });
  if (!res.ok) throw new Error('Failed to load nearby places');
  const places = await res.json();
  return Array.isArray(places) ? places : [];
};

export interface FetchRealEstatesOptions {
  offset?: number;
  limit?: number;
  sortDirection?: SortDirection;
  search?: string;
  transaction?: TransactionType;
  building?: BuildingType;
  subCategories?: string[];
  sizeMin?: number;
  sizeMax: number;
  priceMin?: number;
  priceMax?: number;
  // within all of these distances
  near?: MaxDistance[];
  signal?: AbortSignal;
}

const appendFilters = (url: URL, {
  sortDirection = 'DESC',
  search,
  transaction = 'SALE',
  building = 'APARTMENT',
  subCategories = [],
  sizeMin = 0,
  sizeMax,
  priceMin = 0,
  priceMax = 1000000000,
  near = [],
}: FetchRealEstatesOptions) => {
  url.searchParams.append('sortDirection', sortDirection);

  if (search && search.trim() !== '') {
    url.searchParams.append('search', search.trim());
  }

  url.searchParams.append('transaction', transaction);
  url.searchParams.append('building', building);
  subCategories.forEach(sub => url.searchParams.append('subCategory', sub));
  url.searchParams.append('sizeMin', sizeMin.toString());
  url.searchParams.append('sizeMax', sizeMax.toString());
  url.searchParams.append('priceMin', priceMin.toString());
  url.searchParams.append('priceMax', priceMax.toString());
  near.forEach(place => url.searchParams.append('near', formatMaxDistance(place)));
};

export const fetchRealEstates = async (options: FetchRealEstatesOptions): Promise<RealEstate[]> => {
  const { offset = 0, limit = 10, signal } = options;
  const url = new URL(`${API_BASE_URL}/api/real-estates`);
  url.searchParams.append('offset', offset.toString());
  url.searchParams.append('limit', limit.toString());
  appendFilters(url, options);

  const res = await apiRequest(url.toString(), {
    headers: getAuthHeaders(),
    signal,
  });

  if (!res.ok) await handleApiError(res, 'Failed to fetch real estates');
  const response = await res.json();

  // Handle different response formats
  if (Array.isArray(response)) {
    // If API returns just an array of real estates
    return response;
  } else if (response.data && Array.isArray(response.data)) {
    // If API returns an object with a data property containing the array
    return response.data;
  } else {
    // Default fallback
    return [];
  }
};

// the backend caps this at 500, newest first
export const fetchRealEstateMapPoints = async (
  options: FetchRealEstatesOptions & { updatedWithin?: UpdatedWithin | null },
): Promise<RealEstateMapPoint[]> => {
  const url = new URL(`${API_BASE_URL}/api/real-estates/map`);
  if (options.limit) url.searchParams.append('limit', options.limit.toString());
  if (options.updatedWithin) url.searchParams.append('updatedWithin', options.updatedWithin);
  appendFilters(url, options);

  const res = await apiRequest(url.toString(), {
    headers: getAuthHeaders(),
    signal: options.signal,
  });

  if (!res.ok) await handleApiError(res, 'Failed to fetch map listings');
  const points = await res.json();
  return Array.isArray(points) ? points : [];
};

export const realEstateService = {
  fetchRealEstates,
  fetchRealEstateById
};
