
import React from 'react';
import { MapPin, ArrowRight } from 'lucide-react';

import {
  LotusMotif,
  BenarasGhatMotif,
  MotifSectionDivider,
} from '../components/HeritageMotifs';

import {
  ABOUT_PRIYONTOR,

  FOUNDER_STORY,
  // PRIYONTOR_TEAM,

} from '../data/priyontorInfo';

import {
  LOOKBOOKS,
} from '../data/archiveData';

import { TextileArtwork } from '../components/TextileArtwork';
import { PageRoute } from '../types/archive';

interface AboutProps {
  onOpenContact: () => void;
  onFilterByRegion: (region: string) => void;
    onNavigate: (page: PageRoute, sectionId?: string) => void;
}

export const AboutPage: React.FC<AboutProps> = ({
  onOpenContact,
  onFilterByRegion,
  onNavigate,
}) => {
  return (
    <main className="flex-1 ">
      <section
        id="about-heritage"
        aria-labelledby="about-heading"
        className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-16 space-y-10"
      >
        <MotifSectionDivider theme="light" showGhat />

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">

          {/* About Priyontor */}
          <div className="lg:col-span-6 bg-[#FFFFFF]/30 rounded-lg border border-[#DFCCA6] p-6 sm:p-9 space-y-4">

            <div className="flex items-center justify-between gap-3">
              <p className="text-[10px] font-semibold tracking-[0.2em] uppercase text-[#7D5718]">
                {ABOUT_PRIYONTOR.heading}
              </p>

              <LotusMotif
                className="w-7 h-5"
                color="#4A0D1B"
                accentColor="#B5832C"
              />
            </div>

            <h2
              id="about-heading"
              className="font-serif text-2xl sm:text-3xl text-[#4A0D1B]"
            >
              {ABOUT_PRIYONTOR.leadTagline}
            </h2>

            <div className="space-y-3 text-xs sm:text-sm leading-relaxed text-[#5E4346]">
              {ABOUT_PRIYONTOR.paragraphs.map((para, i) => (
                <p
                  key={i}
                  className={
                    i === ABOUT_PRIYONTOR.paragraphs.length - 1
                      ? 'font-serif italic text-base text-[#4A0D1B] pt-1 font-medium'
                      : ''
                  }
                >
                  {para}
                </p>
              ))}
            </div>
          </div>

          {/* Founder Story */}

{/* Founder Story */}
<div
  className="lg:col-span-6 relative overflow-hidden rounded-lg border-2 border-[#B5832C] min-h-[520px] flex flex-col justify-between p-6 sm:p-9"
>

  {/* Background Image */}
  <img
    src="/assets/homepage/shop-by-category/img-1835.webp"
    alt=""
    aria-hidden="true"
    className="absolute inset-0 w-full h-full object-cover object-center"
  />

  {/* Dark Burgundy Overlay */}
  <div className="absolute inset-0 bg-gradient-to-br from-[#4A0D1B]/95 via-[#4A0D1B]/75 to-[#2F0710]/50" />

  {/* Content */}
  <div className="relative z-10 space-y-4">

    <div className="flex items-center justify-between gap-3">
      <p className="text-[10px] font-semibold tracking-[0.2em] uppercase text-[#E5C37A]">
        {FOUNDER_STORY.kicker}
      </p>

      <BenarasGhatMotif
        className="w-24 h-7"
        color="#E5C37A"
        accentColor="#D87277"
      />
    </div>

    <h2 className="font-serif text-2xl sm:text-3xl text-[#FDF3DC]">
      {FOUNDER_STORY.title}
    </h2>

    <div className="space-y-3 text-xs sm:text-sm leading-relaxed text-[#FDF3DC]">
      {FOUNDER_STORY.paragraphs.map((para, i) => (
        <p key={i}>{para}</p>
      ))}
    </div>

  </div>

  {/* Store and Contact */}
  <div className="relative z-10 pt-5 mt-8 border-t border-[#E5C37A]/40 flex flex-wrap items-center justify-between gap-3">

    <div className="text-xs">
      <p className="text-[10px] font-semibold tracking-[0.14em] uppercase text-[#E5C37A]">
        KOLKATA STORE &amp; WHATSAPP
      </p>

      <p className="text-[#FDF3DC] mt-1">
        Astra Tower, Newtown, Kolkata – 700161
      </p>
    </div>

    <button
      type="button"
      onClick={onOpenContact}
      className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#B5832C] hover:bg-[#D4A44B] text-[#2F0710] text-[10px] font-bold tracking-[0.14em] uppercase min-h-[40px] transition-colors"
    >
      <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
      <span>STORE &amp; CONTACT INFO</span>
    </button>

  </div>

</div>


        </div>
      </section>

      {/* <section aria-labelledby="team-heading" className="bg-transparent ">
              <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-16 space-y-8">
                <div className="text-center max-w-3xl mx-auto space-y-3">
                  <LotusMotif className="w-9 h-6 mx-auto" color="#4A0D1B" accentColor="#B5832C" />
                  <p className="text-[10px] font-semibold tracking-[0.22em] uppercase text-[#7D5718]">THE PEOPLE BEHIND THE VISION</p>
                  <h2 id="team-heading" className="font-serif text-3xl sm:text-4xl text-[#4A0D1B]">Meet Our Team</h2>
                  <p className="text-xs sm:text-sm text-[#5E4346] leading-relaxed">Driven by expertise, guided by innovation, and united by a vision to create meaningful business opportunities across borders.</p>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                  {PRIYONTOR_TEAM.map((member, index) => (
                    <article key={member.name} className="rounded-lg border border-[#DFCCA6] p-5 sm:p-6 flex flex-col gap-4">
                      <div className="flex items-center justify-between">
                        <span className="font-serif text-3xl text-[#B5832C]/70">0{index + 1}</span>
                        {index % 2 === 0
                          ? <LotusMotif className="w-7 h-5" color="#4A0D1B" accentColor="#B5832C" />
                          : <BenarasGhatMotif className="w-16 h-5" color="#4A0D1B" accentColor="#B5832C" />}
                      </div>
                      <div className="space-y-1">
                        <h3 className="font-serif text-xl text-[#4A0D1B]">{member.name}</h3>
                        <p className="text-[9px] leading-relaxed font-semibold tracking-[0.12em] uppercase text-[#8B6427]">{member.role}</p>
                      </div>
                      <p className="text-xs leading-relaxed text-[#5E4346]">{member.bio}</p>
                    </article>
                  ))}
                </div>
              </div>
            </section> */}


            {/* 7. CURATED COLLECTIONS & LOOKBOOKS */}
                  <section id="curated-lookbooks" aria-labelledby="lookbooks-heading" className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 py-9 sm:py-11">
                    <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
                      <div>
                        <p className="text-[10px] font-semibold tracking-[0.2em] uppercase text-[#7D5718] mb-1">
                          LONDON TO KOLKATA
                        </p>
                        <h2 id="lookbooks-heading" className="font-serif text-4xl sm:text-5xl text-[#4A0D1B]">
                          Collections &amp; Brand Milestones
                        </h2>
                      </div>
                      <button
                        type="button"
                        onClick={() => onNavigate('collections')}
                        className="inline-flex items-center gap-2 text-[11px] font-semibold tracking-[0.14em] uppercase text-[#4A0D1B] hover:text-[#7D5718]"
                      >
                        <span>BROWSE FULL CATALOG</span>
                        <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </div>
            
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                      {LOOKBOOKS.map((book) => (
                        <article
                          key={book.id}
                          className="bg-[#FFFFFF]/30 border border-[#DFCCA6] flex flex-col overflow-hidden group rounded-lg"
                        >
                          <div className="relative aspect-[16/10] overflow-hidden">
                            <TextileArtwork
                              artworkId={book.artworkId}
                              alt={book.title}
                              className="w-full h-full group-hover:scale-[1.02] transition-transform duration-200"
                            />
                            <span className="absolute top-4 left-4 bg-[#FDF3DC]/95 border border-[#DFCCA6] px-3 py-1 text-[10px] font-semibold tracking-[0.14em] uppercase text-[#4A0D1B]">
                              {book.volume}
                            </span>
                          </div>
                          <div className="p-6 flex-1 flex flex-col justify-between space-y-4">
                            <div className="space-y-2">
                              <h3 className="font-serif text-3xl text-[#241214]">{book.title}</h3>
                              <p className="text-sm sm:text-base leading-relaxed text-[#5E4346]">
                                {book.description}
                              </p>
                            </div>
                            <div className="flex items-center justify-between pt-3 border-t border-[#F7E8C6]">
                              <button
                                type="button"
                                onClick={() => onFilterByRegion(book.regionFilter)}
                                className="inline-flex items-center gap-2 text-[11px] font-semibold tracking-[0.14em] uppercase text-[#4A0D1B] hover:text-[#7D5718]"
                              >
                                <span>{book.cta}</span>
                                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                              </button>
                              <span className="font-serif italic text-xs text-[#5E4346]">{book.editionNote}</span>
                            </div>
                          </div>
                        </article>
                      ))}
                    </div>
                  </section>
      
    </main>
  );
};
