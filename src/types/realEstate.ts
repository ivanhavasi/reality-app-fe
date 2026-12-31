import { BuildingType, TransactionType } from './property';

export interface Locality {
  city: string;
  district: string | null;
  street: string | null;
  streetNumber: string | null;
  latitude: number | null;
  longitude: number | null;
}

export interface Duplicate {
  url: string;
  price: number;
  pricePerM2: number | null;
  images: string[];
  provider: string;
  foundAt?: string | null; // unknown for some older ones
  portalPrice?: number | null;
}

export interface RealEstate {
  id: string;
  fingerprint: string;
  name: string;
  url: string;
  price: number;
  pricePerM2: number | null;
  sizeInM2: number;
  landSizeInM2?: number | null; // houses only: the plot, sizeInM2 is the usable area
  currency: string;
  locality: Locality;
  mainCategory: BuildingType;
  subCategory: string | null;
  transactionType: TransactionType;
  images: string[];
  description: string | null;
  provider: string;
  duplicates: Duplicate[];
  createdAt?: string | null;
  portalPrice?: number | null; // what the portal says, when an admin corrected the price
  correctedAt?: string | null; // last edited by an admin
}

// every editable field; without coordinates the backend locates the listing from its address
export interface ListingCorrection {
  name: string;
  description: string | null;
  price: number;
  duplicatePrices: number[]; // in the order of RealEstate.duplicates
  sizeInM2: number;
  landSizeInM2: number | null;
  mainCategory: BuildingType;
  subCategory: string | null;
  transactionType: TransactionType;
  locality: Locality;
}

// slim listing from /api/real-estates/map; always has coordinates
export interface RealEstateMapPoint {
  id: string;
  name: string;
  price: number;
  lowestPrice: number;
  pricePerM2: number | null;
  sizeInM2: number;
  currency: string;
  mainCategory: BuildingType;
  subCategory: string | null;
  locality: Locality;
  image: string | null;
}

// map filter: listings added or last updated (new portal, lower price) within the period
export type UpdatedWithin = 'DAY' | 'WEEK' | 'MONTH' | 'HALF_YEAR' | 'YEAR';

export const UPDATED_WITHIN_OPTIONS: { value: UpdatedWithin; label: string }[] = [
  { value: 'DAY', label: 'Last 24 hours' },
  { value: 'WEEK', label: 'Last 7 days' },
  { value: 'MONTH', label: 'Last month' },
  { value: 'HALF_YEAR', label: 'Last 6 months' },
  { value: 'YEAR', label: 'Last year' },
];

export const toUpdatedWithin = (value: string | null): UpdatedWithin | null =>
  UPDATED_WITHIN_OPTIONS.find(option => option.value === value)?.value ?? null;

export interface FavoriteListing {
  listing: RealEstate;
  starredAt: string;
}

// prices are the lowest across portals; the area price is the median of similar listings within the radius
export interface AreaPriceComparison {
  pricePerM2: number;
  areaPricePerM2: number;
  differencePercent: number;
  comparableCount: number;
  radiusInMeters: number;
}

export interface RealEstateResponse {
  totalCount?: number;
  offset?: number;
  limit?: number;
}
