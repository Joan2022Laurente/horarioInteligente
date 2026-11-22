import { Listing } from '../../domain/entities/listing.entity';

export interface ListingCardVm {
  readonly id: string;
  readonly title: string;
  readonly description: string;
  readonly priceLabel: string;
  readonly unit: string;
  readonly category: string;
  readonly condition: string | null;
  readonly location: string;
  readonly imageUrl: string | null;
  readonly thumbnailUrl: string | null;
  readonly sellerName: string;
  readonly sellerCareer: string | null;
  readonly sellerCycleLabel: string | null;
  readonly status: string;
  readonly isMine: boolean;
  readonly itemType: string;
}

export function toCardVm(listing: Listing): ListingCardVm {
  return {
    id: listing.id,
    title: listing.title,
    description: listing.description,
    priceLabel: listing.price?.label ?? '—',
    unit: listing.unit || '',
    category: listing.category,
    condition: listing.condition,
    location: listing.location || '—',
    imageUrl: listing.imageUrl,
    thumbnailUrl: listing.thumbnailUrl,
    sellerName: listing.sellerName || '—',
    sellerCareer: listing.sellerCareer || null,
    sellerCycleLabel: listing.sellerCycle !== null ? `Ciclo ${listing.sellerCycle}` : null,
    status: listing.status,
    isMine: listing.isMine,
    itemType: listing.itemType,
  };
}

export const LISTING_CATEGORIES: readonly { id: string; label: string }[] = [
  { id: 'ALL', label: 'Todo el Marketplace' },
  { id: 'SNACKS_FOOD', label: 'Comida & Snacks' },
  { id: 'CLOTHING_THRIFT', label: 'Ropa & Segunda Mano' },
  { id: 'SECOND_HAND_TECH', label: 'Tecnología Seminueva' },
  { id: 'TECH_GADGETS', label: 'Hardware & USBs' },
  { id: 'PRINTING_SUPPLIES', label: 'Impresiones & Útiles' },
  { id: 'TUTORING', label: 'Tutorías 1 a 1' },
  { id: 'EXAM_PREP', label: 'Repaso Exámenes' },
  { id: 'PROJECT_HELP', label: 'Proyectos & RSL' },
];
