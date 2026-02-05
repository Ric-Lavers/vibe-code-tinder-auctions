
export interface Vector {
  utilitarian: number;
  durability: number;
  statusSignaling: number;
  affordability: number;
  novelty: number;
  trendiness: number;
  playfulness: number;
  giftingPotential: number;
  recreation: number;
  brandRecognition: number;
  collectibility: number;
  professionalGrade: number;
}

export interface AlgoliaHit {
  objectID: string;
  ObjectTitle: string;
  SALE_SHRT_DESC: string;
  ImageURLS: string[];
  Category: string;
  ObjectPrice: number;
  SaleState: string;
  SaleSuburb: string;
  url: string;
  _highlightResult?: {
    Description?: {
      value: string;
    };
  };
  // Synthetic vector for preference scoring
  vector: Vector;
}

export interface UserPreferences {
  vector: Vector;
  swipeCount: number;
  likedItems: AlgoliaHit[];
  dislikedItems: AlgoliaHit[];
}

export enum SwipeDirection {
  LEFT = 'left',
  RIGHT = 'right',
  UP = 'up'
}
