import React, { useEffect, useState, useMemo, useCallback, useRef } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  Check,
  Copy,
  Headphones,
  Heart,
  Lock,
  MessageCircle,
  Plane,
  RefreshCw,
  ShieldCheck,
  ShoppingBag,
  ChevronLeft,
  ChevronRight,
  Play,
  Pause,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  CORRIDOR_REGIONS,
  OCCASION_PILLARS,
  PRODUCTS,
  SAREE_MAP_HOTSPOTS,
  formatPrice,
} from '../data/archiveData';
import {
  BRAND_INFO,
  DISCOUNT_PRIVILEGES,
  PolicyEntry,
} from '../data/priyontorInfo';
import {
  AuthUser,
  CurrencyCode,
  PageRoute,
  Product,
  ProductCategoryId,
  SareeMapCategoryId,
  TextileArtworkId,
  WardrobeSegment,
} from '../types/archive';
import { ContactStoreSection } from '../components/ContactStoreSection';
import { BenarasGhatMotif, LotusMotif } from '../components/HeritageMotifs';
import { InteractiveSareeMap } from '../components/InteractiveSareeMap';
import { TestimonialsSection } from '../components/TestimonialsSection';
import { HeroStarSparkle } from '../components/HeroEditorialVisuals';
import { TextileArtwork } from '../components/TextileArtwork';
import { loadStorefrontProducts } from '../data/storefrontProducts';
import type { StorefrontProduct } from '../data/storefrontProducts';

interface HomePageProps {
  currency: CurrencyCode;
  wishlistIds: string[];
  authUser?: AuthUser | null;
  authToken?: string | null;
  onToggleWishlist: (productId: string) => void;
  onSelectProduct: (product: Product) => void;
  onQuickAdd: (product: Product) => void;
  onNavigate: (page: PageRoute, sectionId?: string) => void;
  onFilterByCategory: (cat: 'all' | ProductCategoryId) => void;
  onFilterByWardrobe: (wardrobe: 'all' | WardrobeSegment) => void;
  onFilterByRegion: (region: string) => void;
  onSelectMapCategory: (mapCat: SareeMapCategoryId) => void;
  onApplyPromoCode: (code: string) => void;
  onOpenPolicyTab: (tab: PolicyEntry['id'] | 'size-chart') => void;
  onOpenContact: () => void;
  onInquirySubmitted?: (referenceNumber: string) => void;
}

/**
 * Tracks a CSS media query. Used so the desktop-only hero video is not
 * mounted (and therefore not downloaded) on mobile screens.
 */
function useMediaQuery(query: string): boolean {
  const [matches, setMatches] = useState<boolean>(() =>
    typeof window !== 'undefined' && typeof window.matchMedia === 'function'
      ? window.matchMedia(query).matches
      : false
  );

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const mq = window.matchMedia(query);
    const onChange = () => setMatches(mq.matches);
    onChange();
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, [query]);

  return matches;
}

const SPARKLE_BASE = 'absolute pointer-events-none';

const HERO_SLIDES: {
  kicker: string;
  body: string;
  origin: string;
  productId: string;
  silkMain: string;
  silkDeep: string;
  silkHighlight: string;
  zariGold: string;
}[] = [
  {
    kicker: 'LONDON MAHOTSAV 2026',
    body: "Celebrating India's diverse textile heritage — exquisite handloom sarees, designer drapes, and traditional attire for men, women, and children.",
    origin: 'UTTAR PRADESH · BANARASI',
    productId: 'up-banarasi-silk',
    silkMain: '#98311D',
    silkDeep: '#5C160C',
    silkHighlight: '#C95A42',
    zariGold: '#E6C275',
  },
  {
    kicker: 'ROOTED IN KOLKATA',
    body: 'Fine Bengal Jamdani and hand-stitched Kantha honouring Priyontor’s birthplace in Kolkata, West Bengal.',
    origin: 'WEST BENGAL · JAMDANI',
    productId: 'wb-jamdani-kantha',
    silkMain: '#4A0D1B',
    silkDeep: '#2F0710',
    silkHighlight: '#7D2036',
    zariGold: '#E5C37A',
  },
  {
    kicker: 'DESIGNER SAREES',
    body: 'Wembley, London launchpad designs marrying traditional zari borders with graceful contemporary draping.',
    origin: 'DESIGNER EDITION',
    productId: 'designer-lotus-silk-saree',
    silkMain: '#7D1928',
    silkDeep: '#450A14',
    silkHighlight: '#AD3345',
    zariGold: '#E8C57B',
  },
  {
    kicker: 'BRAHMAPUTRA MUGA',
    body: 'Authentic golden Assam Muga cotton and crisp pit-handloom drapes woven for enduring grace.',
    origin: 'ASSAM · MUGA COTTON',
    productId: 'assam-muga-cotton-saree',
    silkMain: '#9C6D24',
    silkDeep: '#61410F',
    silkHighlight: '#CF9B45',
    zariGold: '#F4DCA2',
  },
];

const HERO_IMAGE_SLIDES = [
  {
    src: '/assets/homepage/hero-banner-slides/Purple Sari at the Historic Ghat.webp',
    alt: 'Banarasi silk saree from Varanasi',
    location: 'VARANASI, UTTAR PRADESH',
    title: 'The Timeless Elegance of Banarasi Weaves',
    description: "Rooted in centuries of royal craftsmanship, Banarasi sarees are celebrated for their luxurious silk, intricate zari work and elaborate brocade patterns. Inspired by Mughal artistry, every weave reflects the grandeur and timeless elegance of India's textile heritage."
  },
  {
    src: '/assets/homepage/hero-banner-slides/Elegant Saree Portrait in a Modern Room.webp',
    alt: 'Ghicha Tussar silk saree from Bhagalpur',
    location: 'BHAGALPUR, BIHAR',
    title: 'The Natural Beauty of Ghicha Tussar',
    description: "Celebrated for its distinctive texture and natural golden sheen, Ghicha Tussar reflects the rustic elegance of Bihar's silk-weaving heritage. Its characteristic slubs, organic texture and earthy appeal make every saree a celebration of nature and traditional craftsmanship."
  },
  {
    src: '/assets/homepage/hero-banner-slides/jk1ss6bthtb589jkfcbu.webp',
    alt: 'Moirang Phee traditional textile from Manipur',
    location: 'MOIRANG, MANIPUR',
    title: 'The Cultural Legacy of Moirang Phee',
    description: "An expression of Manipur's rich cultural identity, Moirang Phee is renowned for its distinctive geometric motifs and traditional patterns. Rooted in local folklore and heritage, its motifs transform the fabric into a remarkable expression of indigenous artistry."
  },
  {
    src: '/assets/homepage/hero-banner-slides/img-9738.webp',
    alt: 'Pochampally Ikat saree from Telangana',
    location: 'POCHAMPALLY, TELANGANA',
    title: 'The Art of Intricate Ikat',
    description: 'Pochampally Ikat is renowned for its striking geometric patterns created through the intricate tie-and-dye technique of resist-dyeing yarns before weaving. Each design demands exceptional precision, transforming individually dyed threads into beautifully harmonious patterns.'
  },
  {
    src: '/assets/homepage/hero-banner-slides/Elegant Red Saree Studio Portrait.webp',
    alt: 'Chanderi silk cotton saree from Madhya Pradesh',
    location: 'CHANDERI SAREE, MADHYA PRADESH',
    title: 'The Grace of Lightweight Luxury',
    description: 'Known for its sheer texture, delicate motifs and understated lustre, Chanderi weaving represents the refined elegance of Madhya Pradesh. Its exquisite blend of silk and cotton creates an exceptionally lightweight fabric that embodies effortless sophistication.'
  },
  {
    src: '/assets/homepage/hero-banner-slides/Elegant Saree by the City Lights.webp',
    alt: 'Maheshwari silk cotton saree from Madhya Pradesh',
    location: 'MAHESHWARI, MADHYA PRADESH',
    title: 'A Legacy Woven Along the Narmada',
    description: 'Inspired by the vision of Queen Ahilyabai Holkar, Maheshwari sarees are distinguished by their elegant borders, fine stripes and reversible designs. Woven with a beautiful interplay of silk and cotton, they preserve a royal legacy of artistry and grace.'
  },
  {
    src: '/assets/homepage/hero-banner-slides/kzvpsmu5mowu1co2godi.webp',
    alt: 'Jamdani and Kantha textile traditions of Bengal',
    location: 'KANTHA STITCH, WEST BENGAL',
    title: 'The Heritage of Kantha Stitch',
    description: "Celebrating Bengal's rich textile heritage, Kantha is renowned for its delicate motifs intricately woven into fine fabric, while Kantha showcases the artistry of hand embroidery through layers of fine running stitches. Together, these crafts embody Bengal's timeless tradition of storytelling through textiles."
  },
  {
    src: '/assets/homepage/hero-banner-slides/img-1505.webp',
    alt: 'Kani weaving and Aari embroidery from Kashmir',
    location: 'KANI WORK, KASHMIR',
    title: 'The Exquisite Craftsmanship of Kani Work',
    description: "Inspired by Kashmir's celebrated textile traditions, Kani Work showcase two distinctive forms of craftsmanship. While Kani is renowned for intricate patterns woven using small wooden bobbins."
  },
  {
    src: '/assets/homepage/hero-banner-slides/arkha.webp',
    alt: 'Ajrakh hand block printing from Gujarat',
    location: 'AJRAKH, GUJARAT',
    title: 'The Timeless Art of Ajrakh Block Printing',
    description: 'Rooted in the textile traditions of Kutch, Ajrakh is an intricate art of hand block printing celebrated for its symmetrical patterns and rich hues of indigo, madder red and black. Through natural dyeing, resist printing and repeated layering of carved wooden blocks, every textile reflects generations of craftsmanship.'
  },
  {
    src: '/assets/homepage/hero-banner-slides/Elegant Festive Saree Portrait.webp',
    alt: 'Bandhej tie-dye saree from Rajasthan',
    location: 'BANDHEJ, RAJASTHAN',
    title: 'The Vibrant Art of Bandhej',
    description: "Rooted in Rajasthan's rich textile heritage, Bandhej is a traditional tie-and-dye art celebrated for its intricate patterns and vibrant colours. Created by carefully tying tiny sections of fabric before dyeing, this age-old craft produces distinctive dots, waves and elaborate motifs."
  }
];


const OCCASION_IMAGES = {
  FESTIVE: '/assets/homepage/SHOP BY OCCASSION/IMG_6996.webp',
  WEDDING: '/assets/homepage/SHOP BY OCCASSION/SRI03150.webp',
  PARTY: '/assets/homepage/SHOP BY OCCASSION/IMG_9781.webp',
  'DAILY WEAR': '/assets/homepage/SHOP BY OCCASSION/IMG_2535.webp',
  'SPECIAL OCCASIONS': '/assets/homepage/SHOP BY OCCASSION/IMG_2489.webp',
};


const FRAMED_SHOP_CATEGORIES: {
  id: string;
  label: string;
  sub: string;
  artworkId: TextileArtworkId;
  image: string;
  category: ProductCategoryId;
}[] = [
  {
    id: 'cat-sarees',
    label: 'TRADITIONAL SAREES',
    sub: '12 States · ₹1,200–₹25,000',
    artworkId: 'empress-varanasi',
    image: '/assets/homepage/shop-by-category/sri02586.webp',
    category: 'sarees',
  },
  {
    id: 'cat-designer',
    label: 'DESIGNER SAREES',
    sub: 'For Women · Free Size',
    artworkId: 'banarasi-jangla',
    image: '/assets/homepage/shop-by-category/sri02403.webp',
    category: 'designer-sarees',
  },
  {
    id: 'cat-womens-sets',
    label: "CO-ORD & KURTA SETS",
    sub: 'Breathable · Sizes 38–44',
    artworkId: 'silhouette-kurtas',
    image: '/assets/homepage/shop-by-category/img-1835.webp',
    category: 'womens-sets',
  },
  {
    id: 'cat-mens-punjabi',
    label: "MENS' PUNJABI",
    sub: 'Cotton & Silk · ₹1,000–₹6,000',
    artworkId: 'bandhgala-sherwani',
    image: '/assets/homepage/shop-by-category/sri03031.webp',
    category: 'mens-punjabi',
  },
  {
    id: 'cat-kids',
    label: "KIDS' ETHNIC WEAR",
    sub: 'Boys ₹1,900 · Girls ₹2,000',
    artworkId: 'rajputi-poshak',
    image: '/assets/homepage/shop-by-category/img-1149.webp',
    category: 'kids-wear',
  },
  {
    id: 'Winter Wears',
    label: "WINTER ETHNIC WEAR",
    sub: '',
    artworkId: '',
    image: '/assets/homepage/shop-by-category/IMG_4459.webp',
    category: 'winter-wear',
  },
];


const STATE_WISE_IMAGES: Record<string, string> = {
  'UTTAR PRADESH': '/assets/homepage/shop-by-state/benaras-up.webp',
  'WEST BENGAL': '/assets/homepage/shop-by-state/west-bengal-jamdani.webp',
  'JAMMU & KASHMIR': '/assets/homepage/shop-by-state/kashmir-aari.webp',
  'BIHAR': '/assets/homepage/shop-by-state/bhagalpur-ghicha-tussar.webp',
  'MANIPUR': '/assets/homepage/shop-by-state/moirang-phee-manipur.webp',
  'TELANGANA': '/assets/homepage/shop-by-state/pochampally-ikat-telengana.webp',
  'MADHYA PRADESH': '/assets/homepage/shop-by-state/madhya-pradesh-maheshwari.webp',
  'GUJARAT': '/assets/homepage/shop-by-state/gujarat-ajrakh.webp',
  'RAJASTHAN': '/assets/homepage/shop-by-state/rajasthan-bandhej.webp',
  'LUCKNOW': '/assets/homepage/shop-by-state/lucknow-chkiankari.webp',
  'ASSAM': '/assets/homepage/shop-by-state/muga-cotton-assam.webp',
  'ANDHRA PRADESH': '/assets/homepage/shop-by-state/andhra-pradesh-mangalgiri.webp',
};


const ARCHWAY_SHOWCASE: {
  title: string;
  origin: string;
  artworkId: TextileArtworkId;
  productId: string;
}[] = [
  { title: 'Banarasi Brocade Silk', origin: 'UTTAR PRADESH', artworkId: 'empress-varanasi', productId: 'up-banarasi-silk' },
  { title: 'Jamdani & Kantha', origin: 'WEST BENGAL', artworkId: 'dhakai-jamdani', productId: 'wb-jamdani-kantha' },
  { title: 'Kani & Ari Work', origin: 'JAMMU & KASHMIR', artworkId: 'darbar-sozni', productId: 'jk-kani-ari' },
  { title: 'Bhagalpuri Ghicha Tussar', origin: 'BIHAR', artworkId: 'khasi-ryndia', productId: 'bihar-bhagalpuri-tussar' },
  { title: 'Moirang Phee', origin: 'MANIPUR', artworkId: 'meitei-wangkhei', productId: 'manipur-moirang-phee' },
  { title: 'Pochampally Ikat', origin: 'TELANGANA', artworkId: 'sambalpuri-bomkai', productId: 'telangana-pochampally-ikat' },
  { title: 'Chanderi & Maheshwari', origin: 'MADHYA PRADESH', artworkId: 'chanderi-angrakha', productId: 'mp-chanderi-maheshwari' },
  { title: 'Ajrakh Block Print', origin: 'GUJARAT', artworkId: 'dhamadka-ajrakh', productId: 'gujarat-ajrakh-saree' },
  { title: 'Bandhej Tie-Dye', origin: 'RAJASTHAN', artworkId: 'rajputana-bandhej', productId: 'rajasthan-bandhej-saree' },
  { title: 'Chikankari', origin: 'LUCKNOW', artworkId: 'lucknowi-mukaish', productId: 'lucknow-chikankari-saree' },
  { title: 'Muga Cotton', origin: 'ASSAM', artworkId: 'assam-muga', productId: 'assam-muga-cotton-saree' },
  { title: 'Mangalgiri Cotton', origin: 'ANDHRA PRADESH', artworkId: 'balaramapuram-kasavu', productId: 'ap-mangalgiri-saree' },
];

const ARCHWAY_GAP_PX = 20;
const ARCHWAY_AUTOPLAY_MS = 3500;

const CORRIDOR_DEFAULT_HOTSPOT: Record<string, SareeMapCategoryId> = {
  east: 'jamdani-kantha',
  north: 'banarasi',
  west: 'bandhej',
  south: 'pochampally',
  northeast: 'muga-cotton',
};

export const HomePage: React.FC<HomePageProps> = ({
  currency,
  wishlistIds,
  authUser = null,
  authToken = null,
  onToggleWishlist,
  onSelectProduct,
  onQuickAdd,
  onNavigate,
  onFilterByCategory,
  onSelectMapCategory,
  onApplyPromoCode,
  onOpenPolicyTab,
  onOpenContact,
  onInquirySubmitted,
}) => {
  const [storefrontProducts, setStorefrontProducts] = useState<StorefrontProduct[]>([]);
  const [heroIdx] = useState(0);
  const [heroImageIdx, setHeroImageIdx] = useState(0);

  // Only mount the hero video on md+ screens so mobile never downloads it
  const isDesktop = useMediaQuery('(min-width: 768px)');

  // Hero video playback and audio controls
  const desktopVideoRef = useRef<HTMLVideoElement>(null);
  const mobileVideoRef = useRef<HTMLVideoElement>(null);
  const [isVideoPlaying, setIsVideoPlaying] = useState(true);
  const [isVideoMuted, setIsVideoMuted] = useState(true);

  const toggleVideoPlayback = () => {
    const video = isDesktop ? desktopVideoRef.current : mobileVideoRef.current;
    if (!video) return;

    if (video.paused) {
      video.play().catch(() => setIsVideoPlaying(false));
    } else {
      video.pause();
    }
  };

  const toggleVideoMute = () => {
    const video = isDesktop ? desktopVideoRef.current : mobileVideoRef.current;
    if (!video) return;

    video.muted = !video.muted;
    setIsVideoMuted(video.muted);
  };

  // Load the active catalogue and product galleries from Supabase.
  useEffect(() => {
    let cancelled = false;
    loadStorefrontProducts()
      .then((products) => { if (!cancelled) setStorefrontProducts(products); })
      .catch((error) => {
        console.error('Homepage products failed to load:', error);
        if (!cancelled) setStorefrontProducts([]);
      });
    return () => { cancelled = true; };
  }, []);


  useEffect(() => {
    const timer = window.setInterval(() => setHeroImageIdx((index) => (index + 1) % HERO_IMAGE_SLIDES.length), 5000);
    return () => window.clearInterval(timer);
  }, []);
  const [activeCorridorId, setActiveCorridorId] = useState<
    'east' | 'north' | 'west' | 'south' | 'northeast'
  >('east');
  const [previewHotspotId, setPreviewHotspotId] = useState<SareeMapCategoryId>('jamdani-kantha');
  const [fiberFilter, setFiberFilter] = useState<'ALL' | 'SILK' | 'COTTON' | 'TUSSAR' | 'MUGA'>(
    'ALL'
  );
  const [copiedCode, setCopiedCode] = useState(false);

  // Archway carousel (state-wise sarees)
  const [archwayIdx, setArchwayIdx] = useState(0);
  const [archwayPaused, setArchwayPaused] = useState(false);
  const [archwayPerView, setArchwayPerView] = useState(4);
  const archwayTouchX = React.useRef<number | null>(null);
  const archwayMaxIdx = Math.max(0, ARCHWAY_SHOWCASE.length - archwayPerView);

  useEffect(() => {
    const update = () => {
      const w = window.innerWidth;
      setArchwayPerView(w >= 1024 ? 4 : w >= 640 ? 3 : 2);
    };
    update();
    window.addEventListener('resize', update);
    return () => window.removeEventListener('resize', update);
  }, []);

  useEffect(() => {
    setArchwayIdx((i) => Math.min(i, archwayMaxIdx));
  }, [archwayMaxIdx]);

  useEffect(() => {
    if (archwayPaused) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const timer = window.setInterval(() => {
      setArchwayIdx((i) => (i >= archwayMaxIdx ? 0 : i + 1));
    }, ARCHWAY_AUTOPLAY_MS);
    return () => window.clearInterval(timer);
  }, [archwayPaused, archwayMaxIdx]);

  const archwayPrev = () => setArchwayIdx((i) => (i <= 0 ? archwayMaxIdx : i - 1));
  const archwayNext = () => setArchwayIdx((i) => (i >= archwayMaxIdx ? 0 : i + 1));

  const activeSlide = HERO_SLIDES[heroIdx];

  // Resolve the hero product once instead of repeating PRODUCTS.find() inline
  const activeProduct = useMemo(
    () => PRODUCTS.find((p) => p.id === activeSlide.productId) ?? PRODUCTS[0],
    [activeSlide.productId]
  );

  const handleHeroClick = useCallback(
    () => onSelectProduct(activeProduct),
    [activeProduct, onSelectProduct]
  );

  const activeHotspot =
    SAREE_MAP_HOTSPOTS.find((h) => h.id === previewHotspotId) ?? SAREE_MAP_HOTSPOTS[7];

  const mapProductCounts = React.useMemo(() => {
    const counts = {} as Record<SareeMapCategoryId, number>;
    for (const spot of SAREE_MAP_HOTSPOTS) {
      counts[spot.id] = storefrontProducts.filter((p) => p.mapCategory === spot.id).length;
    }
    return counts;
  }, [storefrontProducts]);

  const activeMapProducts = React.useMemo(
    () => storefrontProducts.filter((p) => p.mapCategory === activeHotspot.id),
    [activeHotspot.id, storefrontProducts]
  );

  const handleSelectCorridorTab = (
    corridorId: 'east' | 'north' | 'west' | 'south' | 'northeast'
  ) => {
    setActiveCorridorId(corridorId);
    setPreviewHotspotId(CORRIDOR_DEFAULT_HOTSPOT[corridorId] ?? 'banarasi');
  };

  const handlePreviewHotspot = (hotspotId: SareeMapCategoryId) => {
    setPreviewHotspotId(hotspotId);
    const matched = SAREE_MAP_HOTSPOTS.find((h) => h.id === hotspotId);
    if (matched) {
      setActiveCorridorId(matched.corridorId);
    }
  };

  const curatedCatalogSelection =
    fiberFilter === 'ALL'
      ? [...storefrontProducts].sort(
          (a, b) => Number(b.isFeatured) - Number(a.isFeatured)
        )
      : storefrontProducts.filter((p) => p.fiberTag === fiberFilter);

  const handleCopyCode = () => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(BRAND_INFO.welcomePromoCode).catch(() => {});
    }
    onApplyPromoCode(BRAND_INFO.welcomePromoCode);
    setCopiedCode(true);
    window.setTimeout(() => setCopiedCode(false), 2500);
  };

  const featuredProducts = useMemo(
    () => {
      const featured = storefrontProducts.filter((product) => product.isFeatured);
      return featured.length ? featured : storefrontProducts.slice(0, 5);
    },
    [storefrontProducts]
  );
  const [categoryIndex, setCategoryIndex] = useState(0);
  const [productIndex, setProductIndex] = useState(0);

  const [categoryVisibleCount, setCategoryVisibleCount] = useState(5);
  const [productVisibleCount, setProductVisibleCount] = useState(5);

  const [isCategoryPaused, setIsCategoryPaused] = useState(false);
  const [isProductPaused] = useState(false);

  useEffect(() => {
    const updateVisibleCount = () => {
      const width = window.innerWidth;

      if (width < 640) {
        setCategoryVisibleCount(2);
        setProductVisibleCount(2);
      } else if (width < 1024) {
        setCategoryVisibleCount(3);
        setProductVisibleCount(3);
      } else {
        setCategoryVisibleCount(5);
        setProductVisibleCount(5);
      }
    };

    updateVisibleCount();
    window.addEventListener('resize', updateVisibleCount);

    return () => window.removeEventListener('resize', updateVisibleCount);
  }, []);

  const categoryMaxIndex = Math.max(
    0,
    FRAMED_SHOP_CATEGORIES.length - categoryVisibleCount
  );

  const productMaxIndex = Math.max(
    0,
    featuredProducts.length - productVisibleCount
  );

  useEffect(() => {
    setCategoryIndex((current) => Math.min(current, categoryMaxIndex));
  }, [categoryMaxIndex]);

  useEffect(() => {
    setProductIndex((current) => Math.min(current, productMaxIndex));
  }, [productMaxIndex]);

  useEffect(() => {
    if (isCategoryPaused || categoryMaxIndex === 0) return;

    const interval = window.setInterval(() => {
      setCategoryIndex((current) =>
        current >= categoryMaxIndex ? 0 : current + 1
      );
    }, 4000);

    return () => window.clearInterval(interval);
  }, [isCategoryPaused, categoryMaxIndex, categoryIndex]);

  useEffect(() => {
    if (isProductPaused || productMaxIndex === 0) return;

    const interval = window.setInterval(() => {
      setProductIndex((current) =>
        current >= productMaxIndex ? 0 : current + 1
      );
    }, 4500);

    return () => window.clearInterval(interval);
  }, [isProductPaused, productMaxIndex, productIndex]);

  const categoryCardWidth = 100 / categoryVisibleCount;


  return (
    <div id="top" className="bg-transparent">
      {/* 1. EDITORIAL TYPOGRAPHIC HERO BANNER */}
      <section
        aria-labelledby="hero-heading"
        className="relative w-full max-w-full bg-transparent text-[#241214] overflow-x-clip"
      >
        <div className="w-full max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 pt-4 sm:pt-7">

          {/* EDITORIAL IMAGE CAROUSEL */}
          <div className="relative w-full mb-6 sm:mb-10 overflow-hidden border border-[#DFCCA6] bg-[#2F0710] rounded-lg group">

            {/* RESPONSIVE BANNER SIZE */}
            <div className="relative aspect-[4/4.5] sm:aspect-[16/6] lg:aspect-[16/5.3] min-h-0">

              {/* SLIDES */}
              {HERO_IMAGE_SLIDES.map((slide, index) => (
                <img
                  key={slide.src}
                  src={slide.src}
                  alt={slide.alt}
                  loading={index === 0 ? 'eager' : 'lazy'}
                  decoding="async"
                  aria-hidden={index !== heroImageIdx}
                  className={`absolute inset-0 w-full h-full object-cover object-top transition-opacity duration-700 ${
                    index === heroImageIdx ? 'opacity-100' : 'opacity-0'
                  }`}
                />
              ))}

              {/* RESPONSIVE IMAGE OVERLAY */}
              <div className="absolute inset-0 bg-gradient-to-t from-[#241214]/95 via-[#241214]/35 to-transparent sm:bg-gradient-to-r sm:from-[#241214]/75 sm:via-[#241214]/25 sm:to-transparent pointer-events-none" />

              {/* TEXT CONTENT */}
              <div className="absolute bottom-12 sm:bottom-8 left-4 right-4 sm:left-8 sm:right-auto text-[#FDF3DC] max-w-sm">

                <p className="text-[9px] sm:text-[10px] tracking-[0.2em] uppercase text-[#E5C37A] font-semibold">
                  {HERO_IMAGE_SLIDES[heroImageIdx].location}
                </p>

                <h2 className="font-serif text-[26px] leading-[1.12] sm:text-4xl mt-2">
                  {HERO_IMAGE_SLIDES[heroImageIdx].title}
                </h2>

                <p className="text-[11px] sm:text-xs tracking-[0.02em] mt-3 text-[#FDF3DC]/90 leading-relaxed line-clamp-4 sm:line-clamp-none">
                  {HERO_IMAGE_SLIDES[heroImageIdx].description}
                </p>

              </div>

              {/* PREVIOUS BUTTON */}
              <button
                type="button"
                aria-label="Previous hero image"
                onClick={() =>
                  setHeroImageIdx(
                    (i) => (i - 1 + HERO_IMAGE_SLIDES.length) % HERO_IMAGE_SLIDES.length
                  )
                }
                className="absolute left-2 sm:left-3 top-1/2 -translate-y-1/2 w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-[#FDF3DC]/90 text-[#4A0D1B] flex items-center justify-center hover:bg-[#E5C37A] transition-colors z-10"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>

              {/* NEXT BUTTON */}
              <button
                type="button"
                aria-label="Next hero image"
                onClick={() =>
                  setHeroImageIdx(
                    (i) => (i + 1) % HERO_IMAGE_SLIDES.length
                  )
                }
                className="absolute right-2 sm:right-3 top-1/2 -translate-y-1/2 w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-[#FDF3DC]/90 text-[#4A0D1B] flex items-center justify-center hover:bg-[#E5C37A] transition-colors z-10"
              >
                <ArrowRight className="w-4 h-4" />
              </button>

              {/* SLIDE INDICATORS */}
              <div className="absolute bottom-4 left-0 right-0 flex justify-center gap-1.5 z-10">
                {HERO_IMAGE_SLIDES.map((slide, index) => (
                  <button
                    key={slide.src}
                    type="button"
                    aria-label={`Show hero image ${index + 1}`}
                    aria-current={index === heroImageIdx ? 'true' : undefined}
                    onClick={() => setHeroImageIdx(index)}
                    className={`h-1.5 rounded-full transition-all ${
                      index === heroImageIdx
                        ? 'w-7 bg-[#E5C37A]'
                        : 'w-1.5 bg-white/70'
                    }`}
                  />
                ))}
              </div>

            </div>
          </div>


          <div className="relative grid grid-cols-1 md:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] gap-6 lg:gap-10 items-stretch">

            {/* RIGHT: MODEL VIDEO — kept in document flow to prevent hero overlap */}
            {isDesktop && (
              <div className="hidden md:block md:col-start-2 md:row-start-1 relative h-full min-h-0 w-full justify-self-stretch self-stretch overflow-hidden rounded-2xl border border-[#DFCCA6] bg-[#F7E8C6] shadow-[0_20px_50px_-20px_rgba(36,18,20,0.30)]">
                <button
                  type="button"
               
                  aria-label={`View ${activeProduct.title}`}
                  className="
                    group pointer-events-auto absolute inset-0 h-full w-full
                    cursor-pointer overflow-hidden rounded-2xl
                    shadow-[0_20px_50px_-20px_rgba(36,18,20,0.45)]
                    focus-visible:outline-none focus-visible:ring-2
                    focus-visible:ring-[#C9973F] focus-visible:ring-offset-2
                  "
                >
                  <video
                    ref={desktopVideoRef}
                    autoPlay
                    muted
                    onPlay={() => setIsVideoPlaying(true)}
                    onPause={() => setIsVideoPlaying(false)}
                    loop
                    playsInline
                    
                    preload="metadata"
                    poster="/assets/homepage/hero-banner-slides/IMG_4465-poster.jpg"
                    aria-hidden="true"
                    className="
                      block h-full w-full object-cover object-top
                      transition-transform duration-300 ease-out
                      will-change-transform
                      group-hover:scale-[1.03]
                      motion-reduce:transition-none motion-reduce:group-hover:scale-100
                    "
                  >
                    <source src="/assets/homepage/hero-banner-slides/IMG_4465.webm" type="video/webm" />
                    <source src="/assets/homepage/hero-banner-slides/IMG_4465.mp4" type="video/mp4" />
                  </video>
                </button>
                <div className="absolute bottom-5 right-5 z-20 flex items-center gap-3">
                  <button
                    type="button"
                    onClick={toggleVideoPlayback}
                    aria-label={isVideoPlaying ? 'Pause video' : 'Play video'}
                    className="flex h-11 w-11 items-center justify-center rounded-full border border-white/30 bg-black/40 text-white backdrop-blur-md hover:bg-white hover:text-black transition-all duration-300"
                  >
                    {isVideoPlaying ? <Pause size={19} /> : <Play size={19} />}
                  </button>
                  <button
                    type="button"
                    onClick={toggleVideoMute}
                    aria-label={isVideoMuted ? 'Unmute video' : 'Mute video'}
                    className="flex h-11 w-11 items-center justify-center rounded-full border border-white/30 bg-black/40 text-white backdrop-blur-md hover:bg-white hover:text-black transition-all duration-300"
                  >
                    {isVideoMuted ? <VolumeX size={19} /> : <Volume2 size={19} />}
                  </button>
                </div>
              </div>
            )}

            {/* LEFT: ALL CONTENT IN NATURAL FLOW */}
            <div className="relative z-10 w-full md:col-start-1 md:row-start-1 md:w-full pb-5">

              {/* MAIN EDITORIAL HERO HEADING */}
              <h1
            id="hero-heading"
            className="relative z-10 select-none font-serif font-bold uppercase leading-[0.88] tracking-[-0.025em] text-[#241214] text-[clamp(2.85rem,7vw,8.25rem)]"
          >
            <span className="block">
              <span className="relative inline-block">
                T
                <HeroStarSparkle
                  className={`${SPARKLE_BASE} left-[0.04em] top-[0.42em] h-[0.26em] w-[0.26em]`}
                />
              </span>
              RADITI
              <span className="relative inline-flex items-center justify-center">
                O
                <HeroStarSparkle
                  className={`${SPARKLE_BASE} h-[0.34em] w-[0.34em]`}
                />
              </span>
              N,
            </span>

            <span className="mt-1 block text-[#4A0D1B]">REDEFINED</span>
              </h1>



              {/* BRAND TAGLINE */}
              <p className="text-xs font-semibold tracking-[0.14em] uppercase text-[#7D5718]">
                {BRAND_INFO.tagline}
              </p>

              {/* DESCRIPTION */}
              <p className="text-sm sm:text-base leading-relaxed text-[#5E4346] max-w-md mt-4">
                {activeSlide.body}
              </p>

              {/* STATISTICS */}
              <div className="flex items-start gap-8 sm:gap-12 mt-6">

                <div>
                  <p className="font-sans font-bold text-3xl sm:text-4xl text-[#241214] tabular-nums leading-none text-center">
                    12
                  </p>
                  <p className="text-[10px] font-semibold tracking-[0.16em] uppercase text-[#5E4346] mt-2">
                    STATE SAREES
                  </p>
                </div>

                <div>
                  <p className="font-sans font-bold text-3xl sm:text-4xl text-[#241214] tabular-nums leading-none text-center">
                    6
                  </p>
                  <p className="text-[10px] font-semibold tracking-[0.16em] uppercase text-[#5E4346] mt-2">
                    GARMENT CATEGORIES
                  </p>
                </div>

              </div>

              {/* CTA BUTTON */}
              <div className="flex flex-wrap items-center gap-3 mt-6 mb-0">

                <button
                  type="button"
                  onClick={() => onNavigate('collections')}
                  className="
                    inline-flex items-center gap-2.5
                    bg-[#4A0D1B]
                    hover:bg-[#390914]
                    text-[#FDF3DC]
                    px-6 py-3.5
                    text-[10px]
                    font-semibold
                    tracking-[0.16em]
                    uppercase
                    transition-colors
                    min-h-[44px]
                    cursor-pointer
                    rounded-lg
                  "
                >
                  <span>SHOP COLLECTIONS</span>
                  <ArrowRight className="w-4 h-4 text-[#E5C37A]" aria-hidden="true" />
                </button>

              </div>

            </div>

            {/* MOBILE MODEL VIDEO */}
            <div className="md:hidden relative w-full h-[100svh] min-h-[560px] mt-5 flex justify-center">
              <button
                type="button"
                onClick={handleHeroClick}
                aria-label={`View ${activeProduct.title}`}
                className="relative w-full h-full max-w-none group overflow-hidden rounded-2xl border border-[#DFCCA6] bg-[#F7E8C6] shadow-[0_12px_30px_-16px_rgba(36,18,20,0.35)]"
              >
                <video
                  ref={mobileVideoRef}
                  autoPlay
                  muted
                  onPlay={() => setIsVideoPlaying(true)}
                  onPause={() => setIsVideoPlaying(false)}
                  loop
                  playsInline
                  disablePictureInPicture
                  preload="metadata"
                  poster="/assets/homepage/hero-banner-slides/IMG_4465-poster.jpg"
                  aria-hidden="true"
                  className="block h-full w-full object-cover object-top transition-transform duration-300 group-hover:scale-[1.015]"
                >
                  <source src="/assets/homepage/hero-banner-slides/IMG_4465.webm" type="video/webm" />
                  {/* <source src="/assets/homepage/hero-banner-slides/IMG_4465.mp4" type="video/mp4" /> */}
                </video>
              </button>
              <div className="absolute bottom-5 right-5 z-20 flex items-center gap-3">
                <button
                  type="button"
                  onClick={toggleVideoPlayback}
                  aria-label={isVideoPlaying ? 'Pause video' : 'Play video'}
                  className="flex h-11 w-11 items-center justify-center rounded-full border border-white/30 bg-black/40 text-white backdrop-blur-md hover:bg-white hover:text-black transition-all duration-300"
                >
                  {isVideoPlaying ? <Pause size={19} /> : <Play size={19} />}
                </button>
                <button
                  type="button"
                  onClick={toggleVideoMute}
                  aria-label={isVideoMuted ? 'Unmute video' : 'Mute video'}
                  className="flex h-11 w-11 items-center justify-center rounded-full border border-white/30 bg-black/40 text-white backdrop-blur-md hover:bg-white hover:text-black transition-all duration-300"
                >
                  {isVideoMuted ? <VolumeX size={19} /> : <Volume2 size={19} />}
                </button>
              </div>
            </div>

          </div>

        </div>

        {/* GOLD MARQUEE */}
        <div
          aria-label="Brand Highlights"
          className="
            relative z-20
            w-full max-w-full
            bg-[#D4A44B]
            text-[#241214]
            border-y border-[#B5832C]
            py-3
            overflow-hidden
            mt-0
          "
        >
          <div className="animate-priyontor-marquee whitespace-nowrap text-xs sm:text-sm font-semibold tracking-[0.18em] uppercase">

            <div className="flex items-center gap-8 pr-8 shrink-0">
              <span>PRIYONTOR</span>
              <span>★</span>
              <span>LONDON MAHOTSAV 2026 DEBUT</span>
              <span>★</span>
              <span>12 INDIAN STATE TRADITIONAL SAREES</span>
              <span>★</span>
              <span>INDIA &amp; WORLDWIDE DELIVERY</span>
              <span>★</span>
              <span>PRIYONTOR</span>
              <span>★</span>
              <span>ROOTED IN KOLKATA · WEMBLEY LAUNCHPAD</span>
              <span>★</span>
            </div>

            <div aria-hidden="true" className="flex items-center gap-8 pr-8 shrink-0">
              <span>PRIYONTOR</span>
              <span>★</span>
              <span>LONDON MAHOTSAV 2026 DEBUT</span>
              <span>★</span>
              <span>12 INDIAN STATE TRADITIONAL SAREES</span>
              <span>★</span>
              <span>INDIA &amp; WORLDWIDE DELIVERY</span>
              <span>★</span>
              <span>PRIYONTOR</span>
              <span>★</span>
              <span>ROOTED IN KOLKATA · WEMBLEY LAUNCHPAD</span>
              <span>★</span>
            </div>

          </div>
        </div>

      </section>



      {/* 2. ROYAL TRI-ARCH CAMPAIGN BANNER */}

      <section
        aria-labelledby="grace-drape-heading"
        className="bg-[#2F0710] text-[#FDF3DC] border-b-2 border-[#B5832C] relative overflow-hidden dark-surface"
      >
        <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 pt-8 sm:pt-10 pb-8 sm:pb-12">

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-stretch">

            {/* LEFT PANEL - WOVEN STORIES */}
            <div className="flex">
              <div className="jharokha-panel w-full min-h-[420px] border border-[#B5832C]/65 bg-[#F7E8C6] px-7 sm:px-9 pt-12 pb-9 flex flex-col items-center justify-center text-center space-y-4">

                <LotusMotif
                  className="w-9 h-6"
                  color="#4A0D1B"
                  accentColor="#D87277"
                />

                <div className="space-y-1">

                  <p className="font-serif text-2xl sm:text-3xl tracking-[0.06em] text-[#4A0D1B]">
                    Woven
                  </p>

                  <p className="font-serif text-2xl sm:text-3xl tracking-[0.06em] text-[#4A0D1B]">
                    Stories
                  </p>

                </div>

                <p className="text-sm text-[#4A0D1B] max-w-xs leading-relaxed">
                  indian ethnic wear crafted into timeless drapes for every generation.
                </p>

                <BenarasGhatMotif
                  className="w-32 h-8"
                  color="#4A0D1B"
                  accentColor="#D87277"
                />

                <div className="pt-1">
                  <button
                    type="button"
                    onClick={() => onNavigate('collections')}
                    className="rounded-lg inline-flex items-center gap-2.5 px-6 py-3 border border-[#E5C37A] bg-[#4A0D1B] hover:bg-[#E5C37A] hover:text-[#2F0710] text-[#FDF3DC] text-[10px] font-semibold tracking-[0.16em] uppercase transition-colors min-h-[42px] cursor-pointer"
                  >
                    <span>SHOP NOW</span>
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>

              </div>
            </div>


            {/* MIDDLE PANEL - HERITAGE IN EVERY THREAD */}
            <div className="flex">
              <div className="jharokha-panel w-full min-h-[420px] border border-[#B5832C]/65 bg-[#F7E8C6] px-7 sm:px-9 pt-12 pb-9 flex flex-col items-center justify-center text-center space-y-4">

                <LotusMotif
                  className="w-9 h-6"
                  color="#4A0D1B"
                  accentColor="#D87277"
                />

                <div className="space-y-1">

                  <p className="font-serif text-2xl sm:text-3xl tracking-[0.06em] text-[#4A0D1B]">
                    Heritage
                  </p>

                  <p className="font-serif text-2xl sm:text-3xl tracking-[0.06em] text-[#4A0D1B]">
                    in Every Thread
                  </p>

                </div>

                <p className="text-sm text-[#4A0D1B] max-w-xs leading-relaxed">
                  Celebrating India’s rich textile legacy with designs that stay relevant, season after season.
                </p>

                <BenarasGhatMotif
                  className="w-32 h-8"
                  color="#4A0D1B"
                  accentColor="#D87277"
                />

                <div className="pt-1">
                  <button
                    type="button"
                    onClick={() => onNavigate('collections')}
                    className="rounded-lg inline-flex items-center gap-2.5 px-6 py-3 border border-[#E5C37A] bg-[#4A0D1B] hover:bg-[#E5C37A] hover:text-[#2F0710] text-[#FDF3DC] text-[10px] font-semibold tracking-[0.16em] uppercase transition-colors min-h-[42px] cursor-pointer"
                  >
                    <span>SHOP NOW</span>
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>

              </div>
            </div>


            {/* RIGHT PANEL - CLASSIC ROOTS MODERN LOOK */}
            <div className="flex">
              <div className="jharokha-panel w-full min-h-[420px] border border-[#B5832C]/65 bg-[#F7E8C6] px-7 sm:px-9 pt-12 pb-9 flex flex-col items-center justify-center text-center space-y-4">

                <LotusMotif
                  className="w-9 h-6"
                  color="#4A0D1B"
                  accentColor="#D87277"
                />

                <div className="space-y-1">

                  <p className="font-serif text-2xl sm:text-3xl tracking-[0.06em] text-[#4A0D1B]">
                    Classic Roots
                  </p>

                  <p className="font-serif text-2xl sm:text-3xl tracking-[0.06em] text-[#4A0D1B]">
                    Modern Look
                  </p>

                </div>


                <p className="text-sm text-[#4A0D1B] max-w-xs leading-relaxed">
                  Traditional craftsmanship reimagined in versatile, contemporary styles for wardrobe.
                </p>

                <BenarasGhatMotif
                  className="w-32 h-8"
                  color="#4A0D1B"
                  accentColor="#D87277"
                />
                <div className="pt-1">
                  <button
                    type="button"
                    onClick={() => onNavigate('collections')}
                    className="rounded-lg inline-flex items-center gap-2.5 px-6 py-3 border border-[#E5C37A] bg-[#4A0D1B] hover:bg-[#E5C37A] hover:text-[#2F0710] text-[#FDF3DC] text-[10px] font-semibold tracking-[0.16em] uppercase transition-colors min-h-[42px] cursor-pointer"
                  >
                    <span>SHOP NOW</span>
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>

              </div>
            </div>

          </div>
        </div>
      </section>



      {/* 8. INTERACTIVE 12-STATE SAREE MAP OF INDIA */}

      <section
        aria-labelledby="cartography-heading"
        className="bg-transparent border-y border-[#DFCCA6] py-9 sm:py-11"
      >
        <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8">

          {/* SECTION HEADER */}
          <div className="w-full max-w-none text-center mx-auto mb-8">

            <div className="flex justify-center mb-2">
              <LotusMotif
                className="w-48 h-30"
                color="#4A0D1B"
                accentColor="#B5832C"
              />
            </div>

            <p className="text-[21px] font-semibold tracking-[0.2em] uppercase text-[#7D5718] mb-2">
              INDIAN STATE-WISE TRADITIONAL SAREES
            </p>

            <h2
              id="cartography-heading"
              className="w-full font-serif text-4xl sm:text-5xl lg:text-6xl text-[#4A0D1B]"
            >
              12 Regional Saree Traditions Across India
            </h2>

            <p className="text-[18px] sm:text-[21px] text-[#5E4346] mt-3 max-w-4xl mx-auto leading-relaxed">
              Select any state or weave on the interactive map to explore its
              heritage saree and jump directly to that category on our Shop
              Collections page.
            </p>
          </div>


          {/* REGION TABS */}
          <div
            role="tablist"
            aria-label="Indian Regions"
            className="flex flex-wrap justify-center gap-2 mb-8"
          >
            {CORRIDOR_REGIONS.map((region) => {
              const isSelected = region.id === activeCorridorId;

              return (
                <button
                  key={region.id}
                  role="tab"
                  aria-selected={isSelected}
                  type="button"
                  onClick={() => handleSelectCorridorTab(region.id)}
                  className={`px-6 py-3 text-[15px] font-semibold tracking-[0.12em] uppercase border transition-colors min-h-[46px] rounded-lg cursor-pointer ${
                    isSelected
                      ? 'bg-[#4A0D1B] text-[#FDF3DC] border-[#4A0D1B] '
                      : 'bg-[#FFFFFF]/20 text-[#5E4346] border-[#DFCCA6] hover:border-[#4A0D1B]'
                  }`}
                >
                  {region.tabLabel}
                </button>
              );
            })}
          </div>


          {/* MAIN MAP AND DETAILS LAYOUT */}
          <div className="bg-transparent p-3 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">

            {/* LEFT: INTERACTIVE MAP */}
            <div className="lg:col-span-6 flex flex-col">

              <div className="flex items-center justify-between text-[15px] font-mono text-[#5E4346] mb-3">

                <span className="font-sans font-semibold tracking-[0.14em] uppercase text-[#7D5718]">
                  INTERACTIVE SAREE MAP OF INDIA
                </span>

              </div>

              <InteractiveSareeMap
                activeHotspotId={activeHotspot.id}
                activeCorridorId={activeCorridorId}
                onPreviewHotspot={handlePreviewHotspot}
                onSelectSareeCategory={onSelectMapCategory}
                productCounts={mapProductCounts}
              />

            </div>


            {/* RIGHT: SAREE DETAILS PANEL */}
            <div className="lg:col-span-6 flex flex-col justify-between space-y-7">

              <div className="space-y-5">

                {/* STATE AND AVAILABILITY */}
                <div className="flex flex-wrap items-center justify-between gap-3 text-[15px] font-semibold tracking-[0.14em] uppercase">

                  <div className="flex items-center gap-3">

                    <span className="px-3 py-2 bg-[#4A0D1B] text-[#FDF3DC] rounded-lg">
                      {activeHotspot.state.toUpperCase()}
                    </span>

                    <span className="text-[#7D5718]">
                      {activeHotspot.corridorLabel}
                    </span>

                  </div>

                  <span className="font-mono text-[15px] text-[#5E4346]">
                    {activeMapProducts.length} AVAILABLE · FREE SIZE
                  </span>

                </div>


                {/* SAREE NAME AND DESCRIPTION */}
                <div>

                  <h3 className="font-serif text-[36px] sm:text-[45px] lg:text-[48px] leading-tight text-[#241214]">
                    {activeHotspot.state}: {activeHotspot.sareeName}
                  </h3>

                  <p className="text-[18px] sm:text-[21px] leading-relaxed text-[#5E4346] mt-3">
                    {activeHotspot.description}
                  </p>

                </div>


                {/* FIBER AND WEAVING INFORMATION */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">

                  <div className="bg-[#FDF3DC] border border-[#DFCCA6] p-4 rounded-lg">

                    <p className="text-[13.5px] font-semibold tracking-[0.14em] uppercase text-[#7D5718]">
                      PRIMARY FIBER
                    </p>

                    <p className="text-[18px] font-semibold text-[#241214] mt-2">
                      {activeHotspot.primaryFiber}
                    </p>

                  </div>

                  <div className="bg-[#FDF3DC] border border-[#DFCCA6] p-4 rounded-lg">

                    <p className="text-[13.5px] font-semibold tracking-[0.14em] uppercase text-[#7D5718]">
                      WEAVE &amp; TECHNIQUE
                    </p>

                    <p className="text-[18px] font-semibold text-[#241214] mt-2">
                      {activeHotspot.loomMechanism}
                    </p>

                  </div>

                </div>


                {/* FEATURED PRODUCTS */}
                {activeMapProducts.length > 0 && (
                  <div className="pt-1 space-y-3">

                    <p className="text-[15px] font-semibold tracking-[0.14em] uppercase text-[#7D5718]">
                      FEATURED IN {activeHotspot.state.toUpperCase()}
                    </p>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-stretch">

                      {/* LEFT: FEATURED PRODUCT */}
                      <div className="space-y-3">
                        {activeMapProducts.slice(0, 1).map((item) => (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => onSelectProduct(item)}
                            className="w-full rounded-lg flex items-center gap-3 p-3 bg-[#FDF3DC]/65 hover:bg-[#FDF3DC] border border-[#DFCCA6] hover:border-[#4A0D1B] text-left transition-colors group min-h-[145px]"
                          >
                            <div className="w-16 h-20 shrink-0 overflow-hidden bg-[#F7E8C6] border border-[#DFCCA6] rounded-lg">
                              <TextileArtwork
                                artworkId={item.artworkId}
                                alt={item.title}
                                className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                              />
                            </div>

                            <div className="min-w-0">
                              <p className="font-serif text-[18px] sm:text-[21px] text-[#241214] leading-snug">
                                {item.title}
                              </p>

                              <p className="text-[16px] font-semibold text-[#4A0D1B] tabular-nums mt-2">
                                {formatPrice(item.priceINR, currency)}
                              </p>
                            </div>
                          </button>
                        ))}
                      </div>

                      {/* RIGHT: ACTION BUTTON */}
                      <div className="flex flex-col justify-center items-start gap-4">

                        <button
                          type="button"
                          onClick={() => onSelectMapCategory(activeHotspot.id)}
                          className="rounded-lg inline-flex items-center justify-center gap-3 w-full bg-[#4A0D1B] hover:bg-[#390914] text-[#FDF3DC] px-5 py-10 text-[14px] font-semibold tracking-[0.12em] uppercase transition-colors min-h-[54px] cursor-pointer"
                        >
                          <span>
                            SHOP {activeHotspot.sareeName.toUpperCase()}
                          </span>

                          <ArrowRight className="w-4 h-4 text-[#E5C37A] shrink-0" />
                        </button>

                      </div>

                    </div>
                  </div>
                )}

              </div>

            </div>

          </div>
        </div>
      </section>


      {/* 3. SHOP BY CATEGORY & FEATURED SELECTION */}

      <section className="bg-transparent py-8 sm:py-10 border-b border-[#DFCCA6] shop-category-section">
        <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 space-y-12">

          {/* SHOP BY CATEGORY */}
          <div>
            <div className="flex items-center gap-4 mb-6">
              <div className="h-[1px] flex-1 bg-[#B5832C]/50" />

              <div className="flex items-center gap-2.5">
                <LotusMotif
                  className="w-6 h-4"
                  color="#4A0D1B"
                  accentColor="#B5832C"
                />

                <h2 className="font-serif text-2xl sm:text-3xl tracking-[0.16em] uppercase text-[#4A0D1B] whitespace-nowrap">
                  SHOP BY CATEGORY
                </h2>
              </div>

              <div className="h-[1px] flex-1 bg-[#B5832C]/50" />
            </div>

            <div
              className="relative"
              onMouseEnter={() => setIsCategoryPaused(true)}
              onMouseLeave={() => setIsCategoryPaused(false)}
              onFocus={() => setIsCategoryPaused(true)}
              onBlur={(event) => {
                if (!event.currentTarget.contains(event.relatedTarget as Node)) {
                  setIsCategoryPaused(false);
                }
              }}
            >
              <div className="overflow-hidden">
                <div
                  className="flex transition-transform duration-700 ease-in-out"
                  style={{
                    transform: `translateX(-${categoryIndex * categoryCardWidth}%)`,
                  }}
                >
                  {FRAMED_SHOP_CATEGORIES.map((cat) => (
                    <div
                      key={cat.id}
                      className="shrink-0 px-1.5 sm:px-2"
                      style={{ width: `${categoryCardWidth}%` }}
                    >
                      <button
                        type="button"
                        onClick={() => onFilterByCategory(cat.category)}
                        className="group relative block w-full aspect-[3/4] overflow-hidden text-left shop-category-card jharokha-panel cursor-pointer"
                      >
                        <img
                          src={cat.image}
                          alt={cat.label}
                          loading="lazy"
                          decoding="async"
                          width={900}
                          height={1200}
                          className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                        />

                        <div className="absolute inset-0 bg-gradient-to-t from-[#2F0710]/95 via-[#2F0710]/25 to-transparent" />

                        <div className="absolute inset-2 border border-[#E5C37A]/35 pointer-events-none" />

                        <div className="absolute bottom-3.5 inset-x-4 space-y-1">
                          <span className="block font-serif text-sm sm:text-base tracking-[0.1em] uppercase text-[#FDF3DC]">
                            {cat.label}
                          </span>

                          <span className="block text-[10px] text-[#E5C37A]">
                            {cat.sub}
                          </span>

                          <p className="inline-flex items-center gap-1.5 text-[17px] font-medium text-[#FDF3DC] pt-1 group-hover:translate-x-0.5 transition-transform">
                            <span>Explore</span>
                            <ArrowRight
                              className="w-3 h-3 text-[#E5C37A]"
                              aria-hidden="true"
                            />
                          </p>
                        </div>
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              {categoryMaxIndex > 0 && (
                <div className="flex items-center justify-center gap-4 mt-5">
                  <button
                    type="button"
                    onClick={() =>
                      setCategoryIndex((current) =>
                        current <= 0 ? categoryMaxIndex : current - 1
                      )
                    }
                    aria-label="Previous categories"
                    className="w-8 h-8 flex items-center justify-center rounded-full border border-[#B5832C]/60 text-[#4A0D1B] hover:bg-[#4A0D1B] hover:text-[#FDF3DC] transition-colors"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>

                  <div className="flex items-center gap-2">
                    {Array.from({ length: categoryMaxIndex + 1 }).map((_, index) => (
                      <button
                        key={index}
                        type="button"
                        onClick={() => setCategoryIndex(index)}
                        aria-label={`Go to category slide ${index + 1}`}
                        aria-current={categoryIndex === index ? 'true' : undefined}
                        className={`h-1.5 rounded-full transition-all duration-300 ${
                          categoryIndex === index
                            ? 'w-7 bg-[#4A0D1B]'
                            : 'w-1.5 bg-[#B5832C]/50'
                        }`}
                      />
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      setCategoryIndex((current) =>
                        current >= categoryMaxIndex ? 0 : current + 1
                      )
                    }
                    aria-label="Next categories"
                    className="w-8 h-8 flex items-center justify-center rounded-full border border-[#B5832C]/60 text-[#4A0D1B] hover:bg-[#4A0D1B] hover:text-[#FDF3DC] transition-colors"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              )}
            </div>
          </div>


          {/* SHOP SAREES BY OCCASION */}
          <div>
            <div className="flex items-center gap-4 mb-6">
              <div className="h-[1px] flex-1 bg-[#B5832C]/50" />

              <h2 className="font-serif text-xl sm:text-3xl tracking-[0.12em] uppercase text-[#4A0D1B] text-center">
                SHOP SAREES BY OCCASION
              </h2>

              <div className="h-[1px] flex-1 bg-[#B5832C]/50" />
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-5">
              {[
                'FESTIVE',
                'WEDDING',
                'PARTY',
                'DAILY WEAR',
                'SPECIAL OCCASIONS',
              ].map((occasion) => (
                <button
                  key={occasion}
                  type="button"
                  onClick={() => onFilterByCategory(occasion as ProductCategoryId)}
                  className="group relative aspect-[3/4] overflow-hidden border border-[#B5832C]/40 bg-[#F7E8C6] text-left cursor-pointer"
                >
                  {/* OCCASION BACKGROUND IMAGE */}
                  <img
                    src={OCCASION_IMAGES[occasion as keyof typeof OCCASION_IMAGES]}
                    alt={`${occasion} saree collection`}
                    loading="lazy"
                    decoding="async"
                    className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                  />

                  {/* DARK CINEMATIC OVERLAY */}
                  <div className="absolute inset-0 bg-gradient-to-t from-[#2F0710]/95 via-[#2F0710]/35 to-[#2F0710]/10" />

                  {/* INNER GOLD BORDER */}
                  <div className="absolute inset-2 border border-[#E5C37A]/50 pointer-events-none" />

                  {/* OCCASION TITLE */}
                  <div className="absolute bottom-5 inset-x-2 text-center space-y-2">
                    <span className="block font-serif text-sm sm:text-lg tracking-[0.12em] text-[#FDF3DC] uppercase">
                      {occasion}
                    </span>

                    <span className="inline-flex items-center gap-1 text-[9px] tracking-[0.18em] uppercase text-[#E5C37A] group-hover:translate-x-1 transition-transform">
                      EXPLORE
                      <ArrowRight className="w-3 h-3" />
                    </span>
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* TRENDING PRODUCTS */}
          <div>
            <div className="flex items-center gap-4 mb-6">
              <div className="h-[1px] flex-1 bg-[#B5832C]/50" />

              <div className="flex items-center gap-2.5">
                <LotusMotif
                  className="w-6 h-4"
                  color="#4A0D1B"
                  accentColor="#B5832C"
                />

                <h2 className="font-serif text-2xl sm:text-3xl tracking-[0.16em] uppercase text-[#4A0D1B] text-center">
                  TRENDING PRODUCTS
                </h2>
              </div>

              <div className="h-[1px] flex-1 bg-[#B5832C]/50" />
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-5">
              {[
                'MUL COTTON',
                'SHORT KURTA',
                'KIDS WEAR',
                'LINEN CO-ORDS',
                'BLOUSES',
              ].map((category) => (
                <button
                  key={category}
                  type="button"
                  onClick={() => onFilterByCategory(category as ProductCategoryId)}
                  className="group relative aspect-[3/4] overflow-hidden border border-[#B5832C]/40 bg-[#F7E8C6] text-left cursor-pointer"
                >
                  <div className="absolute inset-0 bg-gradient-to-br from-[#FDF3DC] via-[#E8D3B0] to-[#B5832C]/40 transition-transform duration-700 group-hover:scale-105" />

                  <div className="absolute inset-0 bg-gradient-to-t from-[#2F0710]/95 via-[#2F0710]/15 to-transparent" />

                  <div className="absolute inset-2 border border-[#E5C37A]/50 pointer-events-none" />

                  <div className="absolute top-5 inset-x-0 flex justify-center">
                    <LotusMotif
                      className="w-10 h-7 opacity-70"
                      color="#4A0D1B"
                      accentColor="#B5832C"
                    />
                  </div>

                  <div className="absolute bottom-5 inset-x-2 text-center space-y-2">
                    <span className="block font-serif text-sm sm:text-lg tracking-[0.12em] text-[#FDF3DC] uppercase">
                      {category}
                    </span>

                    <span className="inline-flex items-center gap-1 text-[9px] tracking-[0.18em] uppercase text-[#E5C37A] group-hover:translate-x-1 transition-transform">
                      EXPLORE
                      <ArrowRight className="w-3 h-3" />
                    </span>
                  </div>
                </button>
              ))}
            </div>

            {/* VIEW ALL COLLECTIONS */}
            <div className="pt-8 text-center">
              <button
                type="button"
                onClick={() => onNavigate('collections')}
                className="inline-flex items-center gap-2.5 text-[11px] font-semibold tracking-[0.18em] uppercase text-[#4A0D1B] hover:text-[#7D5718] border-b border-[#B5832C] pb-1 transition-colors cursor-pointer"
              >
                <span>VIEW ALL COLLECTIONS ({storefrontProducts.length} ITEMS)</span>
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>

        </div>
      </section>



      {/* 4. ROYAL ARCHWAY SHOWCASE BAND (Benaras Ghat & State Weaves) */}

      <section
        aria-labelledby="archway-heading"
        className="bg-[#4A0D1B] text-[#FDF3DC] py-8 sm:py-10 border-b-2 border-[#B5832C] dark-surface"
      >
        <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8">

          {/* SECTION HEADER */}
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-7">
            <div>
              <p className="text-[10px] font-semibold tracking-[0.22em] uppercase text-[#E5C37A]">
                STATE-WISE INDIAN TRADITIONS
              </p>

              <h2
                id="archway-heading"
                className="font-serif text-3xl sm:text-4xl text-[#FDF3DC] mt-0.5"
              >
                Signature Sarees Across India
              </h2>
            </div>

            <BenarasGhatMotif
              className="w-28 h-8 shrink-0"
              color="#E5C37A"
              accentColor="#D87277"
            />
          </div>

          {/* STATE-WISE IMAGE CAROUSEL */}
          <div
            className="relative"
            role="region"
            aria-roledescription="carousel"
            aria-label="Signature sarees across India"
            onMouseEnter={() => setArchwayPaused(true)}
            onMouseLeave={() => setArchwayPaused(false)}
            onFocus={() => setArchwayPaused(true)}
            onBlur={() => setArchwayPaused(false)}
            onTouchStart={(e) => {
              archwayTouchX.current = e.touches[0].clientX;
            }}
            onTouchEnd={(e) => {
              if (archwayTouchX.current === null) return;

              const dx = e.changedTouches[0].clientX - archwayTouchX.current;
              archwayTouchX.current = null;

              if (Math.abs(dx) > 40) {
                (dx < 0 ? archwayNext : archwayPrev)();
              }
            }}
          >
            <div className="overflow-hidden py-2">
              <div
                className="flex transition-transform duration-500 ease-out"
                aria-live={archwayPaused ? 'polite' : 'off'}
                style={{
                  gap: `${ARCHWAY_GAP_PX}px`,
                  transform: `translateX(calc(-1 * ${archwayIdx} * (100% + ${ARCHWAY_GAP_PX}px) / ${archwayPerView}))`,
                }}
              >
                {ARCHWAY_SHOWCASE.map((item, index) => {
                  const targetProduct =
                    PRODUCTS.find((p) => p.id === item.productId) ?? PRODUCTS[0];

                  const isVisible =
                    index >= archwayIdx &&
                    index < archwayIdx + archwayPerView;

                  const stateImage = STATE_WISE_IMAGES[item.origin];

                  return (
                    <button
                      key={item.productId}
                      type="button"
                      onClick={() => onSelectProduct(targetProduct)}
                      aria-hidden={!isVisible}
                      tabIndex={isVisible ? 0 : -1}
                      aria-label={`${item.title}, ${item.origin}`}
                      className="group flex flex-col items-center text-center flex-none"
                      style={{
                        width: `calc((100% - ${(archwayPerView - 1) * ARCHWAY_GAP_PX}px) / ${archwayPerView})`,
                      }}
                    >
                      {/* IMAGE FRAME — SAME SIZE FOR EVERY CARD */}
                      <div className="relative w-full aspect-[3/4] flex-none overflow-hidden p-[3px] bg-[#B5832C] group-hover:bg-[#E5C37A] shadow-lg transition-colors rounded-lg">

                        {/* FIXED INNER IMAGE AREA */}
                        <div className="absolute inset-[3px] overflow-hidden bg-[#2F0710] rounded-md">

                          {stateImage && (
                            <img
                              src={stateImage}
                              alt={`${item.title} traditional saree from ${item.origin}`}
                              loading={index < archwayPerView ? 'eager' : 'lazy'}
                              decoding="async"
                              className="absolute inset-0 w-full h-full object-cover object-center transition-transform duration-700 group-hover:scale-110"
                            />
                          )}

                          {/* IMAGE OVERLAY */}
                          <div className="absolute inset-0 bg-gradient-to-t from-[#2F0710]/90 via-[#2F0710]/10 to-transparent pointer-events-none" />

                          {/* STATE AND SAREE DETAILS */}
                          <div className="absolute bottom-3 inset-x-3 text-left">
                            <span className="block text-[9px] sm:text-[10px] font-semibold tracking-[0.16em] uppercase text-[#E5C37A]">
                              {item.origin}
                            </span>

                            <span className="block font-serif text-lg sm:text-xl text-[#FDF3DC] mt-0.5 leading-tight">
                              {item.title}
                            </span>

                            <span className="inline-block mt-2 text-[9px] tracking-[0.15em] uppercase text-[#E5C37A] border-b border-[#E5C37A]/70 pb-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
                              EXPLORE COLLECTION
                            </span>
                          </div>

                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* PREVIOUS BUTTON */}
            <button
              type="button"
              onClick={archwayPrev}
              aria-label="Previous states"
              className="absolute left-2 top-1/2 -translate-y-1/2 w-10 h-10 flex items-center justify-center rounded-full bg-[#2F0710]/85 border border-[#E5C37A] text-[#E5C37A] hover:bg-[#E5C37A] hover:text-[#2F0710] shadow-lg transition-colors cursor-pointer z-10"
            >
              <ChevronLeft className="w-5 h-5" aria-hidden="true" />
            </button>

            {/* NEXT BUTTON */}
            <button
              type="button"
              onClick={archwayNext}
              aria-label="Next states"
              className="absolute right-2 top-1/2 -translate-y-1/2 w-10 h-10 flex items-center justify-center rounded-full bg-[#2F0710]/85 border border-[#E5C37A] text-[#E5C37A] hover:bg-[#E5C37A] hover:text-[#2F0710] shadow-lg transition-colors cursor-pointer z-10"
            >
              <ChevronRight className="w-5 h-5" aria-hidden="true" />
            </button>
          </div>

          {/* CAROUSEL PAGINATION */}
          <div className="flex items-center justify-center gap-2 mt-5">
            {Array.from({ length: archwayMaxIdx + 1 }).map((_, index) => (
              <button
                key={index}
                type="button"
                onClick={() => setArchwayIdx(index)}
                aria-label={`Go to slide ${index + 1}`}
                aria-current={archwayIdx === index ? 'true' : undefined}
                className={`h-1.5 rounded-full transition-all duration-300 cursor-pointer ${
                  archwayIdx === index
                    ? 'w-7 bg-[#E5C37A]'
                    : 'w-1.5 bg-[#B5832C]/60'
                }`}
              />
            ))}
          </div>

        </div>
      </section>


      {/* 5. INTERACTIVE FIBER FILTER & COLLECTION GRID */}
      <section
        aria-labelledby="loved-heading"
        className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10"
      >
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
          <div>
            <p className="text-[10px] font-semibold tracking-[0.2em] uppercase text-[#7D5718] mb-1">
              SAREES · SETS · PUNJABI · KIDS
            </p>
            <h2 id="loved-heading" className="font-serif text-4xl sm:text-5xl text-[#4A0D1B]">
              Crafted Heritage &amp; Everyday Grace
            </h2>
            <p className="text-sm text-[#5E4346] mt-1">
              Browse across pure silk, natural cotton, golden Assam Muga, and organic Ghicha Tussar.
            </p>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {(['ALL', 'SILK', 'COTTON', 'TUSSAR', 'MUGA'] as const).map((fiber) => (
              <button
                key={fiber}
                type="button"
                onClick={() => setFiberFilter(fiber)}
                className={`rounded-lg px-3 py-1.5 text-[10px] font-semibold tracking-[0.14em] uppercase border transition-colors min-h-[34px] cursor-pointer ${
                  fiberFilter === fiber
                    ? 'bg-[#4A0D1B] text-[#FDF3DC] border-[#4A0D1B]'
                    : 'bg-[#FFFFFF]/20 text-[#5E4346] border-[#DFCCA6] hover:border-[#4A0D1B]'
                }`}
              >
                {fiber}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {curatedCatalogSelection.slice(0, 12).map((product) => {
            const isSaved = wishlistIds.includes(product.id);
            return (
              <article
                key={product.id}
                className="bg-[#FFFFFF]/10 flex flex-col justify-between group hover:shadow-md transition-shadow"
              >
                <div>
                  <div className="relative aspect-[3/4] overflow-hidden bg-[#F7E8C6] rounded-lg">
                    <button
                      type="button"
                      onClick={() => onSelectProduct(product)}
                      className="w-full h-full block cursor-pointer"
                      aria-label={`Inspect ${product.title}`}
                    >
                      {product.imageUrls?.[0] ? (
                        <img
                          src={product.imageUrls[0]}
                          alt={product.title}
                          className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-200"
                          loading="lazy"
                          decoding="async"
                        />
                      ) : (
                        <div className="w-full h-full bg-[#F7E8C6] flex items-center justify-center text-[#5E4346] text-sm" />
                      )}
                    </button>
                    <span className="absolute bottom-3 left-3 bg-[#FDF3DC]/95 px-2 py-0.5 text-[9px] font-semibold tracking-[0.12em] uppercase text-[#4A0D1B]">
                      {product.originBadge}
                    </span>
                    <button
                      type="button"
                      onClick={() => onToggleWishlist(product.id)}
                      aria-label={isSaved ? `Remove ${product.title}` : `Save ${product.title}`}
                      aria-pressed={isSaved}
                      className="absolute top-3 right-3 w-8 h-8 rounded-full bg-[#FDF3DC]/95 flex items-center justify-center text-[#4A0D1B]"
                    >
                      <Heart
                        className={`w-4 h-4 cursor-pointer ${isSaved ? 'fill-[#D87277] text-[#D87277]' : ''}`}
                        aria-hidden="true"
                      />
                    </button>
                  </div>

                  <div className="p-4 space-y-1.5">
                    <p className="text-[9px] font-semibold tracking-[0.12em] uppercase text-[#7D5718]">
                      {product.secondaryBadge} · {product.weaveType}
                    </p>
                    <h3 className="font-serif text-xl text-[#241214] leading-snug">
                      <button
                        type="button"
                        onClick={() => onSelectProduct(product)}
                        className="text-left hover:text-[#4A0D1B] transition-colors"
                      >
                        {product.title}
                      </button>
                    </h3>
                  </div>
                </div>

                <div className="px-4 pb-4">
                  <button
                    type="button"
                    onClick={() => onQuickAdd(product)}
                    className="w-full py-2.5 bg-[#4A0D1B] hover:bg-[#390914] text-[#FDF3DC] text-[10px] font-semibold tracking-[0.14em] uppercase inline-flex items-center justify-center gap-2 transition-colors min-h-[40px] cursor-pointer rounded-lg"
                  >
                    <ShoppingBag className="w-3.5 h-3.5 text-[#E5C37A]" aria-hidden="true" />
                    <span>Add to Bag</span>
                  </button>
                </div>
              </article>
            );
          })}
        </div>

        {/* View More CTA */}
        <div className="flex justify-center mt-10">
          <button
            type="button"
            onClick={() => onNavigate('collections')}
            className="inline-flex items-center justify-center gap-3 px-10 py-3.5 bg-[#4A0D1B] text-[#FDF3DC] hover:bg-[#390914] transition-all duration-300 rounded-lg text-xs font-semibold tracking-[0.16em] uppercase cursor-pointer group"
          >
            View More Products

            <ArrowRight
              className="w-4 h-4 text-[#E5C37A] group-hover:translate-x-1 transition-transform"
              aria-hidden="true"
            />
          </button>
        </div>
      </section>

      {/* 6. PROMOTIONAL OFFERS & DISCOUNT PRIVILEGES */}
      <section className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div className="bg-[#4A0D1B] text-[#FDF3DC] border-2 border-[#B5832C] overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch dark-surface rounded-lg">
          <div className="lg:col-span-7 p-7 sm:p-10 flex flex-col justify-center space-y-4">
            <div className="flex items-center gap-2.5 text-[10px] font-semibold tracking-[0.22em] uppercase text-[#E5C37A]">
              <LotusMotif className="w-5 h-3.5" color="#E5C37A" accentColor="#D87277" />
              <span>EXCLUSIVE PRIYONTOR PRIVILEGES</span>
            </div>
            <h2 className="font-serif text-3xl sm:text-4xl text-[#FDF3DC] leading-tight">
              Welcome Discount 5% Off on 1st Order
            </h2>
            <p className="text-xs sm:text-sm text-[#E9DAC0] leading-relaxed">
              Apply code <strong>PRIYO5</strong> for 5% off your first online order on all products, plus <strong>10% off orders of ₹20,000+</strong> and <strong>10% off your 1st physical purchase</strong> at our Newtown, Kolkata store.
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={handleCopyCode}
                className="inline-flex items-center gap-2.5 px-5 py-2.5 rounded-full border border-[#E5C37A] bg-[#2F0710] hover:bg-[#B5832C] hover:text-[#2F0710] text-xs font-mono tracking-wider transition-colors min-h-[42px] cursor-pointer"
              >
                <span>Use Code: {BRAND_INFO.welcomePromoCode}</span>
                {copiedCode ? (
                  <Check className="w-3.5 h-3.5" aria-hidden="true" />
                ) : (
                  <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                )}
              </button>
              {copiedCode && (
                <span role="status" className="text-xs text-[#E5C37A] font-medium">
                  PRIYO5 applied &amp; copied
                </span>
              )}
            </div>
          </div>

          <div className="lg:col-span-5 bg-[#2F0710] p-6 sm:p-8 flex flex-col justify-center gap-3 border-t lg:border-t-0 lg:border-l border-[#B5832C]/40">
            {DISCOUNT_PRIVILEGES.map((priv) => (
              <div key={priv.code} className="bg-[#4A0D1B]/70 border border-[#B5832C]/45 p-3.5">
                <div className="flex items-center justify-between gap-2 text-[9px] font-semibold tracking-[0.14em] uppercase text-[#E5C37A]">
                  <span>{priv.badge}</span>
                  <span className="font-mono">{priv.code}</span>
                </div>
                <p className="font-serif text-base text-[#FDF3DC] mt-0.5">{priv.title}</p>
                <p className="text-[11px] text-[#E9DAC0] mt-0.5">{priv.detail}</p>
              </div>
            ))}
          </div>
        </div>
      </section>


      {/* 11. PATRON TESTIMONIALS */}

      <TestimonialsSection />

      {/* 11. CONTACT FORM & NEWTOWN STORE DETAILS */}
      <ContactStoreSection
        id="contact-store"
        authUser={authUser}
        authToken={authToken}
        onInquirySubmitted={(receipt) => onInquirySubmitted?.(receipt.referenceNumber)}
      />

      {/* 12. WARDROBES & TRUST BAR */}
      <section
        aria-labelledby="crafted-occasion-heading"
        className="bg-transparent text-[#FDF3DC] border-t-2 border-[#B5832C] dark-surface"
      >
        <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-7">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-4 space-y-3">
              <p className="text-[10px] font-semibold tracking-[0.2em] uppercase text-[#4A0D1B]">
                WOMEN · MEN · KIDS
              </p>
              <h2
                id="crafted-occasion-heading"
                className="font-serif text-4xl sm:text-5xl text-[#4A0D1B] leading-[1.08]"
              >
                Curated for Her, His &amp; Little Wardrobes
              </h2>
              <p className="text-sm sm:text-base text-[#4A0D1B] leading-relaxed">
                Explore Sarees, Designer Sarees, Women&apos;s Co-Ord &amp; Kurta Sets, Blouses, Mens&apos; Ethnic Punjabi, and Kids&apos; Ethnic Wear.
              </p>
            </div>

            <div className="lg:col-span-8 grid grid-cols-1 md:grid-cols-3 gap-4">
              {OCCASION_PILLARS.map((pillar) => (
                <div
                  key={pillar.tag}
                  className="bg-[#4A0D1B] border border-[#B5832C]/80 p-5 flex flex-col justify-between space-y-4 rounded-lg"
                >
                  <div className="space-y-2">
                    <p className="text-[9px] font-semibold tracking-[0.18em] uppercase text-[#E5C37A]">
                      {pillar.tag}
                    </p>
                    <h3 className="font-serif text-2xl text-[#FDF3DC]">{pillar.title}</h3>
                    <p className="text-sm text-[#E9DAC0] leading-relaxed">{pillar.description}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onFilterByCategory(pillar.category === 'mens-kurta' ? 'mens-punjabi' : pillar.category)}
                    className="cursor-pointer inline-flex items-center gap-2 text-[10px] font-semibold tracking-[0.14em] uppercase text-[#E5C37A] hover:text-[#FDF3DC]"
                  >
                    <span>{pillar.cta}</span>
                    <ArrowRight className="w-3 h-3" aria-hidden="true" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* 4-Guarantee Strip */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-4 border-t border-[#B5832C]/35">
            {[
              {
                icon: Plane,
                title: 'INDIA & WORLDWIDE',
                sub: 'Nationwide & international delivery',
                action: () => onOpenPolicyTab('shipping'),
              },
              {
                icon: Lock,
                title: 'UPI & CARD ONLY',
                sub: 'Secure digital payment support',
                action: () => onOpenPolicyTab('terms'),
              },
              {
                icon: RefreshCw,
                title: 'DOMESTIC RETURNS',
                sub: 'Draft window: 3 days in West Bengal / 7 days elsewhere; confirmation pending',
                action: () => onOpenPolicyTab('returns'),
              },
              {
                icon: MessageCircle,
                title: 'WHATSAPP & SUPPORT',
                sub: `${BRAND_INFO.whatsappNumbers[0]} / ${BRAND_INFO.supportNumbers[0]}`,
                action: () => onOpenContact(),
              },
            ].map((item) => (
              <button
                key={item.title}
                type="button"
                onClick={item.action}
                className="flex items-center gap-3.5 text-left p-3 bg-[#4A0D1B] hover:bg-[#4A0D1B] border border-[#B5832C]/40 transition-colors rounded-lg"
              >
                <div className="w-9 h-9 rounded-full border border-[#B5832C] bg-[#2F0710] flex items-center justify-center text-[#E5C37A] shrink-0">
                  <item.icon className="w-4 h-4" aria-hidden="true" />
                </div>
                <div>
                  <p className="text-[11px] font-semibold tracking-[0.12em] uppercase text-[#FDF3DC]">
                    {item.title}
                  </p>
                  <p className="text-[11px] text-[#E9DAC0]">{item.sub}</p>
                </div>
              </button>
            ))}
          </div>

          {/* Bottom 3-Column Trust Bar */}
          <div className="pt-4 border-t border-[#B5832C]/35 grid grid-cols-1 sm:grid-cols-3 gap-6">
            {[
              {
                icon: Award,
                title: 'LONDON MAHOTSAV 2026',
                sub: 'International cultural debut',
              },
              {
                icon: ShieldCheck,
                title: `GSTIN ${BRAND_INFO.gstNumber}`,
                sub: 'Registered Newtown, Kolkata brand',
              },
              {
                icon: Headphones,
                title: 'DEDICATED SUPPORT',
                sub: BRAND_INFO.supportNumbers.join(' / '),
              },
            ].map((pillar) => (
              <div
                key={pillar.title}
                className="flex items-center justify-start sm:justify-center gap-3.5"
              >
                <div className="w-10 h-10 rounded-full border border-[#B5832C] bg-[#4A0D1B] flex items-center justify-center text-[#E5C37A] shrink-0">
                  <pillar.icon className="w-4 h-4" aria-hidden="true" />
                </div>
                <div>
                  <p className="text-[11px] font-semibold tracking-[0.14em] uppercase text-[#4A0D1B]">
                    {pillar.title}
                  </p>
                  <p className="text-[11px] text-[#4A0D1B]">{pillar.sub}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
};