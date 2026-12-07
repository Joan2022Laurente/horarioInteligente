export type ServiceCategory = 
  | 'ALL'
  | 'SNACKS_FOOD'
  | 'SECOND_HAND_TECH'
  | 'CLOTHING_THRIFT'
  | 'TECH_GADGETS'
  | 'PRINTING_SUPPLIES'
  | 'TUTORING' 
  | 'EXAM_PREP' 
  | 'PROJECT_HELP'
  | 'CODE_REVIEW'
  | 'MATERIAL_NOTES';

export type ServiceSortBy = 'POPULAR' | 'RATING' | 'RECENT' | 'PRICE_LOW' | 'PRICE_HIGH';

export type MarketplaceType = 'PRODUCT' | 'SERVICE';

export type MarketplaceItem = ServiceItem;

export interface ServiceItem {
  id: string;
  itemType?: MarketplaceType;
  category: ServiceCategory;
  serviceType?: string | null;
  condition?: string | null;
  price?: string | null;
  numericPrice?: number | null;
  unit?: string | null;
  title: string;
  description: string;
  imageUrl?: string | null;
  thumbnailUrl?: string | null;
  location?: string | null;
  tutorName?: string | null;
  tutorCareer?: string | null;
  tutorCycle?: number | null;
  courseName?: string | null;
  status?: 'AVAILABLE' | 'RESERVED' | 'SOLD' | 'PAUSED';
  createdAt?: string;

  sellerCode?: string | null;
  campus?: string | null;
  avatarUrl?: string | null;
  avatarColor?: string | null;
  isMine?: boolean;
}

export interface ServiceFilter {
  category: ServiceCategory;
  searchQuery: string;
  courseName: string | 'ALL';
  sortBy: ServiceSortBy;
  itemType?: MarketplaceType | 'ALL';
  maxPrice?: number;
}
