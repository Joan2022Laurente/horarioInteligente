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
  readonly sellerAvatarUrl: string | null;
  readonly sellerAvatarColor: string | null;
  readonly sellerCampus: string | null;
  readonly courseName: string | null;
  readonly status: string | null;
  readonly isMine: boolean;
  readonly itemType: string | null;
}

export function listingStatusLabel(status: string | null): string {
  if (status === 'SOLD') return 'VENDIDO';
  if (status === 'PAUSED') return 'PAUSADO';
  if (status === 'RESERVED') return 'APARTADO';
  return '';
}

export function ownershipBadgeLabel(itemType: string | null): string {
  if (itemType === 'SERVICE') return 'Tu servicio';
  if (itemType === 'PRODUCT') return 'Tu producto';
  return 'Tu publicación';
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
    location: listing.location || listing.sellerCampus || '—',
    imageUrl: listing.imageUrl,
    thumbnailUrl: listing.thumbnailUrl,
    sellerName: listing.sellerName || listing.sellerCode?.value || '—',
    sellerCareer: listing.sellerCareer,
    sellerCycleLabel: listing.sellerCycle !== null ? `Ciclo ${listing.sellerCycle}` : null,
    sellerAvatarUrl: listing.sellerAvatarUrl,
    sellerAvatarColor: listing.sellerAvatarColor,
    sellerCampus: listing.sellerCampus,
    courseName: listing.courseName,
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
