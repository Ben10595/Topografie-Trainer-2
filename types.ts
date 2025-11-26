export type Category = 'Stadt' | 'Land' | 'Fluss' | 'See' | 'Gebirge' | 'Meer' | 'Sonstiges';

export interface Location {
  id: string;
  name: string;
  category: Category;
  lat: number;
  lng: number;
}

export interface QuizResult {
  locationId: string;
  distance: number; // in km
  guessLat: number;
  guessLng: number;
  points: number;
}

export interface QuizState {
  isActive: boolean;
  queue: Location[];
  currentLocationIndex: number;
  results: QuizResult[];
  phase: 'question' | 'result' | 'summary';
}

export const CATEGORIES: Category[] = [
  'Stadt', 'Land', 'Fluss', 'See', 'Gebirge', 'Meer', 'Sonstiges'
];