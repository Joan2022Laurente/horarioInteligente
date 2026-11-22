import { CourseCode, StudentCode } from '../../../../kernel/index';
import { Price } from '../value-objects/price.vo';

export type ListingCategory =
  | 'SNACKS_FOOD' | 'CLOTHING_THRIFT' | 'SECOND_HAND_TECH' | 'TECH_GADGETS'
  | 'PRINTING_SUPPLIES' | 'TUTORING' | 'EXAM_PREP' | 'PROJECT_HELP' | string;

export type ListingStatus = 'AVAILABLE' | 'RESERVED' | 'SOLD' | 'PAUSED';

export interface Listing {
  readonly id: string;
  readonly title: string;
  readonly description: string;
  readonly category: ListingCategory;
  readonly price: Price | null;
  readonly unit: string | null;
  readonly condition: string | null;
  readonly location: string | null;
  readonly imageUrl: string | null;
  readonly thumbnailUrl: string | null;
  readonly status: ListingStatus;
  readonly sellerCode: StudentCode | null;
  readonly sellerName: string | null;
  readonly sellerCareer: string | null;
  readonly sellerCycle: number | null;
  readonly courseCode: CourseCode | null;
  readonly contactMethod: string | null;
  readonly itemType: 'PRODUCT' | 'SERVICE';
  readonly isMine: boolean;
}

export interface Offer {
  readonly listingId: string;
  readonly message: string;
  readonly contactMethod: string;
}

export interface ListingFilter {
  readonly category: ListingCategory | 'ALL';
  readonly query: string;
  readonly courseName: string | 'ALL';
  readonly sortBy: 'POPULAR' | 'RATING' | 'PRICE_LOW' | 'PRICE_HIGH' | 'NEWEST' | 'PRICE_ASC' | 'PRICE_DESC' | 'RECENT';
}

export const EMPTY_FILTER: ListingFilter = {
  category: 'ALL',
  query: '',
  courseName: 'ALL',
  sortBy: 'POPULAR',
};
