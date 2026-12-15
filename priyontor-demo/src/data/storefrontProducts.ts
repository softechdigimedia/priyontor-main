import type { Product, ProductCategoryId, SareeMapCategoryId, TextileArtworkId, WardrobeSegment } from '../types/archive';
import { PRODUCTS } from './archiveData';
import { supabase } from '../integrations/supabase/client';

export interface StorefrontProduct extends Product {
  imageUrls: string[];
  isFeatured: boolean;
  databaseProductId: string;
}

type DatabaseProductRow = Record<string, any>;
type DatabaseImageRow = {
  product_id: string | number;
  image_url: string | null;
  is_primary?: boolean | null;
  display_order?: number | null;
};

const CATEGORIES: ProductCategoryId[] = [
  'sarees',
  'designer-sarees',
  'mens-punjabi',
  'kids-wear',
  'blouses',
  'womens-sets',
];

const REGIONS = ['east', 'north', 'west', 'south', 'northeast'] as const;
const FIBERS: Product['fiberTag'][] = ['SILK', 'TUSSAR', 'COTTON', 'MUGA', 'KANI', 'GEORGETTE'];

const text = (value: unknown, fallback = ''): string =>
  value === null || value === undefined || String(value).trim() === ''
    ? fallback
    : String(value).trim();

const number = (value: unknown, fallback = 0): number => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
};

const asObject = (value: unknown): Record<string, any> => {
  if (value && typeof value === 'object' && !Array.isArray(value)) return value as Record<string, any>;
  if (typeof value === 'string') {
    try {
      const parsed = JSON.parse(value);
      return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
    } catch {
      return {};
    }
  }
  return {};
};

const normalizeCategory = (value: unknown, fallback: ProductCategoryId): ProductCategoryId => {
  const candidate = text(value).toLowerCase().replace(/_/g, '-');
  return CATEGORIES.includes(candidate as ProductCategoryId)
    ? (candidate as ProductCategoryId)
    : fallback;
};

const normalizeWardrobe = (value: unknown, fallback: WardrobeSegment): WardrobeSegment => {
  const candidate = text(value).toLowerCase();
  return candidate === 'her' || candidate === 'his' || candidate === 'little'
    ? candidate
    : fallback;
};

const normalizeRegion = (value: unknown, fallback: Product['regionId']): Product['regionId'] => {
  const candidate = text(value).toLowerCase();
  return (REGIONS as readonly string[]).includes(candidate)
    ? (candidate as Product['regionId'])
    : fallback;
};

const normalizeFiber = (material: unknown, metadataFiber: unknown, fallback: Product['fiberTag']): Product['fiberTag'] => {
  const candidate = text(metadataFiber || material).toUpperCase();
  if (candidate.includes('MUGA')) return 'MUGA';
  if (candidate.includes('TUSSAR') || candidate.includes('GHICHA')) return 'TUSSAR';
  if (candidate.includes('KANI') || candidate.includes('PASHMINA')) return 'KANI';
  if (candidate.includes('COTTON')) return 'COTTON';
  if (candidate.includes('GEORGETTE') || candidate.includes('CHIFFON')) return 'GEORGETTE';
  if (candidate.includes('SILK') || candidate.includes('ZARI')) return 'SILK';
  return fallback;
};

const normalizeSizes = (value: unknown, fallback: string[]): string[] => {
  if (Array.isArray(value)) return value.map((item) => String(item)).filter(Boolean);
  if (typeof value === 'string' && value.trim()) {
    return value.split(/[,|]/).map((item) => item.trim()).filter(Boolean);
  }
  return fallback;
};

const normalizeColorways = (value: unknown, fallback: Product['colorways']): Product['colorways'] => {
  if (!Array.isArray(value)) return fallback;
  const valid = value
    .map((item: any) => ({ name: text(item?.name), hex: text(item?.hex) }))
    .filter((item: { name: string; hex: string }) => item.name && item.hex);
  return valid.length ? valid : fallback;
};

const templateFor = (row: DatabaseProductRow): Product | undefined => {
  const slug = text(row.slug).toLowerCase();
  const name = text(row.name).toLowerCase();
  return (
    PRODUCTS.find((product) => slug && product.slug.toLowerCase() === slug) ||
    PRODUCTS.find((product) => name && product.title.toLowerCase() === name)
  );
};

const toStorefrontProduct = (
  row: DatabaseProductRow,
  images: string[],
): StorefrontProduct => {
  const template = templateFor(row);
  const metadata = asObject(row.metadata);
  const category = normalizeCategory(metadata.category ?? row.category, template?.category ?? 'sarees');
  const categoryLabels: Record<ProductCategoryId, string> = {
    sarees: 'Indian Heritage Sarees',
    'designer-sarees': 'Designer Sarees',
    'mens-punjabi': 'Menswear',
    'kids-wear': 'Kidswear',
    blouses: 'Blouses',
    'womens-sets': 'Womenswear',
  };
  const basePrice = number(row.base_price, template?.priceINR ?? 0);
  const salePrice = number(row.sale_price, 0);
  const priceINR = salePrice > 0 && salePrice < basePrice ? salePrice : basePrice;
  const material = text(row.material, template?.fiberComposition ?? '');
  const productName = text(row.name, template?.title ?? 'Heritage Product');
  const description = text(row.description, text(row.short_description, template?.description ?? ''));
  const id = template?.id ?? text(row.id, text(row.slug, productName));
  const wardrobeFallback: WardrobeSegment =
    category === 'mens-punjabi' ? 'his' : category === 'kids-wear' ? 'little' : 'her';
  const fiberFallback: Product['fiberTag'] = template?.fiberTag ?? 'SILK';
  const artworkId = (template?.artworkId ?? 'empress-varanasi') as TextileArtworkId;
  const mapCategory = text(metadata.mapCategory, template?.mapCategory ?? '') as SareeMapCategoryId | '';
  const isFeatured = Boolean(row.is_featured ?? metadata.featuredOnHome ?? template?.featuredOnHome);

  const product: Product = {
    id,
    slug: text(row.slug, template?.slug ?? id),
    title: productName,
    subtitle: text(row.short_description, template?.subtitle ?? description),
    description,
    category,
    categoryLabel: text(metadata.categoryLabel, template?.categoryLabel ?? categoryLabels[category]),
    wardrobe: normalizeWardrobe(metadata.wardrobe, template?.wardrobe ?? wardrobeFallback),
    regionId: normalizeRegion(metadata.regionId, template?.regionId ?? 'east'),
    regionLabel: text(metadata.regionLabel, template?.regionLabel ?? 'India'),
    guildLabel: text(metadata.guildLabel, template?.guildLabel ?? text(row.material, 'INDIAN TEXTILE COLLECTION').toUpperCase()),
    weaveType: text(metadata.weaveType, template?.weaveType ?? text(row.material, 'Traditional Craft')),
    fiberTag: normalizeFiber(row.material, metadata.fiberTag, fiberFallback),
    ...(mapCategory ? { mapCategory } : {}),
    originBadge: text(metadata.stateLabel, text(metadata.state, text(metadata.stateTag, text(metadata.originBadge, template?.originBadge ?? 'INDIA')))),
    secondaryBadge: text(metadata.secondaryBadge, template?.secondaryBadge ?? ''),
    certificationText: text(metadata.certificationText, template?.certificationText ?? 'PRIYONTOR COLLECTION'),
    priceINR,
    originalPriceINR: number(metadata.originalPriceINR, basePrice) > priceINR
      ? number(metadata.originalPriceINR, basePrice)
      : (basePrice > priceINR ? basePrice : template?.originalPriceINR),
    statusText: text(metadata.statusText, template?.statusText ?? 'AVAILABLE'),
    readiness: template?.readiness ?? 'ready',
    craftHours: number(metadata.craftHours, template?.craftHours ?? 0),
    heritageRating: number(metadata.heritageRating, template?.heritageRating ?? 0),
    reviewCount: number(metadata.reviewCount, template?.reviewCount ?? 0),
    archiveRef: text(metadata.archiveRef, template?.archiveRef ?? `#PRY-${String(row.id ?? id).slice(0, 8)}`),
    batchLabel: text(metadata.batchLabel, template?.batchLabel ?? 'PRIYONTOR EDITION'),
    giNumber: text(metadata.giNumber, template?.giNumber ?? ''),
    loomOrigin: text(metadata.stateLabel, text(metadata.state, text(metadata.loomOrigin, template?.loomOrigin ?? 'India'))),
    coordinates: text(metadata.coordinates, template?.coordinates ?? ''),
    loomMechanism: text(metadata.loomMechanism, template?.loomMechanism ?? 'Traditional Craft'),
    fiberComposition: text(metadata.fiberComposition, material || template?.fiberComposition || 'As described'),
    weavingDuration: text(metadata.weavingDuration, template?.weavingDuration ?? ''),
    masterCraftsman: text(metadata.masterCraftsman, template?.masterCraftsman ?? 'Indian Artisan Collective'),
    craftsmanBio: text(metadata.craftsmanBio, template?.craftsmanBio ?? ''),
    warpDensity: text(metadata.warpDensity, template?.warpDensity ?? ''),
    weftDensity: text(metadata.weftDensity, template?.weftDensity ?? ''),
    availableSizes: normalizeSizes(metadata.availableSizes, template?.availableSizes ?? ['Free Size']),
    sizeNote: text(metadata.sizeNote, template?.sizeNote ?? 'Please refer to the size guide.'),
    careInstructions: text(metadata.careInstructions, template?.careInstructions ?? 'Dry clean recommended.'),
    artworkId,
    ...(template?.galleryArtworks ? { galleryArtworks: template.galleryArtworks } : {}),
    colorways: normalizeColorways(metadata.colorways, template?.colorways ?? []),
    giMarks: Array.isArray(metadata.giMarks)
      ? metadata.giMarks.map((item: unknown) => String(item))
      : (template?.giMarks ?? []),
    featuredOnHome: isFeatured,
    ...(metadata.varanasiTreasure !== undefined
      ? { varanasiTreasure: Boolean(metadata.varanasiTreasure) }
      : template?.varanasiTreasure !== undefined
        ? { varanasiTreasure: template.varanasiTreasure }
        : {}),
    imageUrls: images.length ? images : (template?.imageUrls ?? []),
  };

  return {
    ...product,
    imageUrls: product.imageUrls ?? [],
    isFeatured,
    databaseProductId: String(row.id),
  };
};

/**
 * Loads all active storefront products and their gallery images.
 * Product rows remain the source of truth; archive data supplies only optional
 * heritage presentation defaults for products that match the original catalogue.
 */
export async function loadStorefrontProducts(): Promise<StorefrontProduct[]> {
  const { data: rows, error } = await supabase
    .from('products')
    .select('*')
    .eq('status', 'active')
    .order('created_at', { ascending: false });

  if (error) throw error;
  if (!rows?.length) return [];

  const productIds = rows
    .map((row: DatabaseProductRow) => row.id)
    .filter((id: unknown) => id !== null && id !== undefined);

  let imagesByProductId = new Map<string, string[]>();
  if (productIds.length) {
    const { data: imageRows, error: imageError } = await supabase
      .from('product_images')
      .select('product_id,image_url,is_primary,display_order')
      .in('product_id', productIds)
      .order('is_primary', { ascending: false })
      .order('display_order', { ascending: true });

    if (imageError) throw imageError;
    imagesByProductId = new Map<string, string[]>();
    ((imageRows ?? []) as DatabaseImageRow[]).forEach((image) => {
      if (!image.image_url) return;
      const key = String(image.product_id);
      const current = imagesByProductId.get(key) ?? [];
      current.push(image.image_url);
      imagesByProductId.set(key, current);
    });
  }

  return (rows as DatabaseProductRow[]).map((row) =>
    toStorefrontProduct(row, imagesByProductId.get(String(row.id)) ?? []),
  );
}
