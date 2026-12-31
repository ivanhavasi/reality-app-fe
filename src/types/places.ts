import type { Icon } from 'react-bootstrap-icons';
import {
  Balloon,
  CapsulePill,
  Cart3,
  Film,
  Hospital,
  Mask,
  Mortarboard,
  PersonArmsUp,
  TrainFreightFront,
  TrainFront,
  TrainLightrailFront,
  Tree,
} from 'react-bootstrap-icons';

// same order as the backend sends them
export type PlaceCategory =
  | 'SUPERMARKET'
  | 'PHARMACY'
  | 'PARK'
  | 'PLAYGROUND'
  | 'METRO'
  | 'TRAM'
  | 'TRAIN'
  | 'KINDERGARTEN'
  | 'SCHOOL'
  | 'HOSPITAL'
  | 'CINEMA'
  | 'THEATRE';

// straight-line distance; for a park, to its edge
export interface NearbyPlace {
  category: PlaceCategory;
  name: string | null;
  distanceInMeters: number;
  latitude: number;
  longitude: number;
}

export const PLACE_CATEGORY_META: Record<PlaceCategory, { label: string; icon: Icon }> = {
  SUPERMARKET: { label: 'Supermarket', icon: Cart3 },
  PHARMACY: { label: 'Pharmacy', icon: CapsulePill },
  PARK: { label: 'Park', icon: Tree },
  PLAYGROUND: { label: 'Playground', icon: PersonArmsUp },
  METRO: { label: 'Metro', icon: TrainFront },
  TRAM: { label: 'Tram stop', icon: TrainLightrailFront },
  TRAIN: { label: 'Train station', icon: TrainFreightFront },
  KINDERGARTEN: { label: 'Kindergarten', icon: Balloon },
  SCHOOL: { label: 'School', icon: Mortarboard },
  HOSPITAL: { label: 'Hospital', icon: Hospital },
  CINEMA: { label: 'Cinema', icon: Film },
  THEATRE: { label: 'Theatre', icon: Mask },
};

export const PLACE_CATEGORIES = Object.keys(PLACE_CATEGORY_META) as PlaceCategory[];

export interface MaxDistance {
  category: PlaceCategory;
  meters: number;
}

export const NEAR_DISTANCE_OPTIONS = [250, 500, 1000, 1500, 2000, 3000, 5000];
export const DEFAULT_NEAR_DISTANCE = 1000;

// "TRAIN:500", the form the backend takes; the page URL joins several with commas
export const formatMaxDistance = ({ category, meters }: MaxDistance) => `${category}:${meters}`;

export const parseMaxDistances = (value: string | null): MaxDistance[] => {
  const byCategory = new Map<PlaceCategory, number>();
  (value ?? '').split(',').forEach(part => {
    const [name, distance] = part.split(':');
    const category = PLACE_CATEGORIES.find(known => known === name);
    const meters = Number(distance);
    if (category && NEAR_DISTANCE_OPTIONS.includes(meters)) byCategory.set(category, meters);
  });
  return Array.from(byCategory, ([category, meters]) => ({ category, meters }));
};
