import React from 'react';
import { ArrowRight, MapPin } from 'lucide-react';
import { SAREE_MAP_HOTSPOTS } from '../data/archiveData';
import { SareeMapCategoryId, SareeMapHotspot } from '../types/archive';

interface InteractiveSareeMapProps {
  activeHotspotId: SareeMapCategoryId;
  activeCorridorId?: 'east' | 'north' | 'west' | 'south' | 'northeast';
  onPreviewHotspot: (id: SareeMapCategoryId) => void;
  onSelectSareeCategory: (id: SareeMapCategoryId) => void;
  productCounts: Record<SareeMapCategoryId, number>;
}

const SAREE_MAP_IMAGE_SRC =
  '/assets/aistudio/map.jfif';

export const InteractiveSareeMap: React.FC<InteractiveSareeMapProps> = ({
  activeHotspotId,
  activeCorridorId,
  onPreviewHotspot,
  onSelectSareeCategory,
  productCounts,
}) => {
  const activeHotspot: SareeMapHotspot =
    SAREE_MAP_HOTSPOTS.find((h) => h.id === activeHotspotId) ?? SAREE_MAP_HOTSPOTS[6];

  return (
    <div className="space-y-3">
      {/* Interactive Saree Map Canvas */}
      <div className="relative w-full aspect-square bg-[#F7F1E4] border border-[#DFCCA6] overflow-hidden select-none">
        <img
          src={SAREE_MAP_IMAGE_SRC}
          alt="Interactive Saree Map of India showing 12 state-wise traditional weaves from Kashmir Kani & Ari to Banarasi, Bengal Jamdani, Assam Muga & Andhra Mangalgiri"
          className="w-full h-full object-contain block"
        />

        {/* Subtle Top-Left Cartographic Instruction Badge */}
        <div className="pointer-events-none absolute bottom-2.5 right-2.5 bg-[#FDF3DC]/95 border border-[#DFCCA6] px-2.5 py-1 text-[9px] font-semibold tracking-[0.12em] uppercase text-[#4A0D1B] shadow-xs">
          CLICK ANY SAREE TO SHOP COLLECTION
        </div>

        {/* 12 Clickable Saree Vignette & Label Hotspots */}
        {SAREE_MAP_HOTSPOTS.map((hotspot) => {
          const isActive = hotspot.id === activeHotspotId;
          const inCorridor = activeCorridorId ? hotspot.corridorId === activeCorridorId : false;
          const count = productCounts[hotspot.id] ?? 0;

          return (
            <React.Fragment key={hotspot.id}>
              {/* Folded Saree + Region Text Hotspot */}
              <button
                type="button"
                onMouseEnter={() => onPreviewHotspot(hotspot.id)}
                onFocus={() => onPreviewHotspot(hotspot.id)}
                onClick={() => onSelectSareeCategory(hotspot.id)}
                aria-label={`${hotspot.sareeName} sarees from ${hotspot.state} (${count} heirlooms) — click to shop collection`}
                style={{
                  left: hotspot.hotspotBox.left,
                  top: hotspot.hotspotBox.top,
                  width: hotspot.hotspotBox.width,
                  height: hotspot.hotspotBox.height,
                }}
                className={`group absolute rounded-xs transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-[#4A0D1B] focus-visible:outline-offset-2 ${
                  isActive
                    ? 'border-2 border-[#4A0D1B] bg-[#4A0D1B]/10 shadow-sm'
                    : inCorridor
                      ? 'border border-[#B5832C]/80 bg-[#B5832C]/5 hover:border-2 hover:border-[#4A0D1B] hover:bg-[#4A0D1B]/10'
                      : 'border border-transparent hover:border-2 hover:border-[#4A0D1B] hover:bg-[#4A0D1B]/10'
                }`}
              >
                <span
                  className={`pointer-events-none absolute -top-2.5 left-1/2 -translate-x-1/2 whitespace-nowrap px-1.5 py-0.5 text-[8px] font-bold tracking-[0.1em] uppercase transition-opacity shadow-xs ${
                    isActive
                      ? 'opacity-100 bg-[#4A0D1B] text-[#FDF3DC]'
                      : 'opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 bg-[#2F0710] text-[#FDF3DC]'
                  }`}
                >
                  {hotspot.sareeName} ({count}) →
                </span>
              </button>

              {/* State Map Pin Hotspot */}
              <button
                type="button"
                onMouseEnter={() => onPreviewHotspot(hotspot.id)}
                onFocus={() => onPreviewHotspot(hotspot.id)}
                onClick={() => onSelectSareeCategory(hotspot.id)}
                aria-label={`Select ${hotspot.state} — ${hotspot.sareeName} collection`}
                style={{
                  left: hotspot.pinPos.left,
                  top: hotspot.pinPos.top,
                }}
                className="group absolute -translate-x-1/2 -translate-y-1/2 w-7 h-7 flex items-center justify-center cursor-pointer focus-visible:outline-none"
              >
                <span
                  className={`rounded-full transition-all flex items-center justify-center ${
                    isActive
                      ? 'w-5 h-5 bg-[#4A0D1B] ring-4 ring-[#B5832C]/45 border border-[#FDF3DC]'
                      : inCorridor
                        ? 'w-3.5 h-3.5 bg-[#B5832C] ring-2 ring-[#FDF3DC] hover:w-4.5 hover:h-4.5 hover:bg-[#4A0D1B]'
                        : 'w-3 h-3 bg-[#2F0710]/80 border border-[#FDF3DC] hover:w-4.5 hover:h-4.5 hover:bg-[#4A0D1B]'
                  }`}
                >
                  {isActive && <span className="w-1.5 h-1.5 rounded-full bg-[#FDF3DC]" />}
                </span>
              </button>
            </React.Fragment>
          );
        })}
      </div>

      {/* Textile image directory supplied for every state / craft in the asset pack */}
      <div className="bg-[#FFFFFF] border border-[#DFCCA6] p-3 sm:p-4 space-y-3">
        <div className="flex items-end justify-between gap-3">
          <div>
            <p className="text-[9px] tracking-[0.16em] uppercase font-semibold text-[#7D5718]">Explore by region</p>
            <h3 className="font-serif text-lg text-[#4A0D1B]">Textiles across India</h3>
          </div>
          <span className="text-[9px] text-[#5E4346]">14 textile references · 12 map locations</span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2.5">
          {[
            { label: 'Andhra Pradesh', craft: 'Mangalgiri', image: 'andhra-pradesh-mangalgiri.webp', id: 'mangalgiri' },
            { label: 'Uttar Pradesh', craft: 'Banarasi', image: 'benaras-up.webp', id: 'banarasi' },
            { label: 'Bihar', craft: 'Bhagalpur Ghicha Tussar', image: 'bhagalpur-ghicha-tussar.webp', id: 'bhagalpuri' },
            { label: 'Gujarat', craft: 'Ajrakh', image: 'gujarat-ajrakh.webp', id: 'ajrakh' },
            { label: 'Jammu & Kashmir', craft: 'Aari', image: 'kashmir-aari.webp', id: 'kani-ari' },
            { label: 'Jammu & Kashmir', craft: 'Kani', image: 'kashmir-kani.webp', id: 'kani-ari' },
            { label: 'Uttar Pradesh', craft: 'Lucknow Chikankari', image: 'lucknow-chkiankari.webp', id: 'chikankari' },
            { label: 'Madhya Pradesh', craft: 'Chanderi', image: 'madhya-pradesh-chanderi.webp', id: 'chanderi-maheshwari' },
            { label: 'Madhya Pradesh', craft: 'Maheshwari', image: 'madhya-pradesh-maheshwari.webp', id: 'chanderi-maheshwari' },
            { label: 'Manipur', craft: 'Moirang Phee', image: 'moirang-phee-manipur.webp', id: 'moirang-phee' },
            { label: 'Assam', craft: 'Muga Cotton', image: 'muga-cotton-assam.webp', id: 'muga-cotton' },
            { label: 'Telangana', craft: 'Pochampally Ikat', image: 'pochampally-ikat-telengana.webp', id: 'pochampally' },
            { label: 'Rajasthan', craft: 'Bandhej', image: 'rajasthan-bandhej.webp', id: 'bandhej' },
            { label: 'West Bengal', craft: 'Jamdani', image: 'west-bengal-jamdani.webp', id: 'jamdani-kantha' },
          ].map((item) => {
            const isActive = item.id === activeHotspotId;
            return (
              <button key={`${item.image}`} type="button" onClick={() => onSelectSareeCategory(item.id as SareeMapCategoryId)} onMouseEnter={() => onPreviewHotspot(item.id as SareeMapCategoryId)} className={`group text-left border transition-colors overflow-hidden ${isActive ? 'border-[#4A0D1B] ring-1 ring-[#4A0D1B]' : 'border-[#DFCCA6] hover:border-[#4A0D1B]'}`}>
                <div className="aspect-[4/3] overflow-hidden bg-[#F7E8C6]"><img src={`/assets/homepage/shop-by-state/${item.image}`} alt={`${item.label} ${item.craft}`} loading="lazy" className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" /></div>
                <div className="px-2 py-2 bg-[#FDF3DC]"><span className="block text-[8px] uppercase tracking-[0.1em] text-[#7D5718]">{item.label}</span><span className="block text-[10px] font-semibold text-[#4A0D1B] mt-0.5">{item.craft}</span></div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Accessible Quick-Select Saree Directory (Mobile & Keyboard Friendly) */}
      <div className="bg-[#FDF3DC] border border-[#DFCCA6] p-3 space-y-2">
        <div className="flex items-center justify-between gap-2 text-[9px] font-semibold tracking-[0.14em] uppercase text-[#7D5718]">
          <span className="inline-flex items-center gap-1.5">
            <MapPin className="w-3 h-3 text-[#4A0D1B]" aria-hidden="true" />
            <span>ACTIVE: {activeHotspot.state.toUpperCase()} · {activeHotspot.sareeName.toUpperCase()}</span>
          </span>
          <button
            type="button"
            onClick={() => onSelectSareeCategory(activeHotspot.id)}
            className="inline-flex items-center gap-1 text-[#4A0D1B] hover:text-[#7D5718] underline underline-offset-2"
          >
            <span>SHOP ({productCounts[activeHotspot.id] ?? 0})</span>
            <ArrowRight className="w-3 h-3" aria-hidden="true" />
          </button>
        </div>

        <div className="flex flex-wrap gap-1.5" role="list" aria-label="Regional Saree Categories">
          {SAREE_MAP_HOTSPOTS.map((hotspot) => {
            const isActive = hotspot.id === activeHotspotId;
            return (
              <button
                key={hotspot.id}
                type="button"
                onMouseEnter={() => onPreviewHotspot(hotspot.id)}
                onFocus={() => onPreviewHotspot(hotspot.id)}
                onClick={() => onSelectSareeCategory(hotspot.id)}
                className={`px-2.5 py-1 text-[9px] font-semibold tracking-[0.1em] uppercase border transition-colors min-h-[28px] ${
                  isActive
                    ? 'bg-[#4A0D1B] text-[#FDF3DC] border-[#4A0D1B]'
                    : 'bg-[#FFFFFF] text-[#5E4346] border-[#DFCCA6] hover:border-[#4A0D1B] hover:text-[#4A0D1B]'
                }`}
              >
                {hotspot.sareeName}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
