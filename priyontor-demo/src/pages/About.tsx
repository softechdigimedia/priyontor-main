
import React,{useState} from 'react';
import { MapPin, ArrowRight } from 'lucide-react';

import {
  LotusMotif,
  BenarasGhatMotif,
  MotifSectionDivider,
} from '../components/HeritageMotifs';

import {
  ABOUT_PRIYONTOR,

  FOUNDER_STORY,
  PRIYONTOR_TEAM,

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
  const [isFounderExpanded, setIsFounderExpanded] = useState(false);
  return (
    <main className="flex-1 ">
      

<section
  id="about-heritage"
  aria-labelledby="about-heading"
  className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-16 space-y-10"
>
  <MotifSectionDivider theme="light" showGhat />

  <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">

    {/* ABOUT PRIYONTOR */}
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


    {/* FOUNDER STORY */}
    <div className="lg:col-span-6">

      <div className="relative overflow-hidden rounded-lg border-2 border-[#B5832C] h-[720px]">

        {/* FOUNDER BACKGROUND IMAGE */}
        <img
          src="/assets/homepage/shop-by-category/IMG_4338.webp"
          alt="Founder of Priyontor"
          className={`absolute inset-0 w-full h-full object-cover object-center transition-transform duration-1000 ease-in-out ${
            isFounderExpanded ? "scale-110" : "scale-100"
          }`}
        />

        {/* INITIAL STATE IMAGE OVERLAY */}
        <div
          className={`absolute inset-0 bg-gradient-to-t from-[#2F0710]/90 via-transparent to-transparent transition-opacity duration-700 ${
            isFounderExpanded ? "opacity-0" : "opacity-100"
          }`}
        />

        {/* EXPANDED BURGUNDY OVERLAY */}
        <div
          className={`absolute inset-0 bg-gradient-to-br from-[#4A0D1B]/95 via-[#4A0D1B]/80 to-[#2F0710]/70 transition-opacity duration-1000 ${
            isFounderExpanded ? "opacity-100" : "opacity-0"
          }`}
        />

        {/* INITIAL STATE */}
        <div
          aria-hidden={isFounderExpanded}
          className={`absolute inset-0 z-20 flex flex-col justify-end p-6 sm:p-8 transition-all duration-700 ${
            isFounderExpanded
              ? "opacity-0 translate-y-5 pointer-events-none"
              : "opacity-100 translate-y-0"
          }`}
        >

          <div className="text-center">

            <p className="text-[#FDF3DC] text-xs font-serif tracking-wide mb-5">
              The Story Behind Priyontor
            </p>

            <button
              type="button"
              onClick={() => setIsFounderExpanded(true)}
              className="w-full flex items-center justify-center gap-3 px-6 py-4 bg-[#4A0D1B] hover:bg-[#641629] text-[#FDF3DC] text-[10px] font-bold tracking-[0.18em] uppercase transition-all duration-300 border border-[#B5832C]"
            >
              Discover Our Founder Story

              <span className="text-[#E5C37A] text-lg">
                ↗
              </span>
            </button>

          </div>
        </div>


        {/* EXPANDED FOUNDER CONTENT */}
        <div
          aria-hidden={!isFounderExpanded}
          className={`absolute inset-0 z-10 flex flex-col justify-between p-6 sm:p-9 transition-all duration-1000 ease-out ${
            isFounderExpanded
              ? "opacity-100 translate-y-0 delay-200"
              : "opacity-0 translate-y-8 pointer-events-none"
          }`}
        >

          {/* FOUNDER STORY TEXT */}
          <div className="space-y-4">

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


          {/* STORE AND CONTACT */}
          <div className="pt-5 mt-5 border-t border-[#E5C37A]/40 space-y-4">

            <div className="text-xs">

              <p className="text-[10px] font-semibold tracking-[0.14em] uppercase text-[#E5C37A]">
                KOLKATA STORE &amp; WHATSAPP
              </p>

              <p className="text-[#FDF3DC] mt-2">
                Astra Tower, Newtown, Kolkata – 700161
              </p>

            </div>

            <div className="flex flex-wrap items-center gap-3">

              <button
                type="button"
                onClick={onOpenContact}
                className="inline-flex items-center gap-2 px-4 py-3 bg-[#B5832C] hover:bg-[#D4A44B] text-[#2F0710] text-[10px] font-bold tracking-[0.14em] uppercase transition-colors"
              >
                <MapPin className="w-3.5 h-3.5" aria-hidden="true" />

                Store &amp; Contact Info
              </button>

              <button
                type="button"
                onClick={() => setIsFounderExpanded(false)}
                className="px-4 py-3 border border-[#E5C37A]/60 text-[#FDF3DC] hover:bg-[#FDF3DC]/10 text-[10px] font-semibold tracking-[0.14em] uppercase transition-colors"
              >
                Show Less ↑
              </button>

            </div>

          </div>

        </div>

      </div>
    </div>

  </div>
</section>


      
<section
  aria-labelledby="team-heading"
  className="bg-transparent"
>
  <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-16 space-y-8">

    {/* SECTION HEADING */}
    <div className="text-center max-w-3xl mx-auto space-y-3">

      <LotusMotif
        className="w-9 h-6 mx-auto"
        color="#4A0D1B"
        accentColor="#B5832C"
      />

      <p className="text-[10px] font-semibold tracking-[0.22em] uppercase text-[#7D5718]">
        THE PEOPLE BEHIND THE VISION
      </p>

      <h2
        id="team-heading"
        className="font-serif text-3xl sm:text-4xl text-[#4A0D1B]"
      >
        Meet Our Team
      </h2>

      <p className="text-xs sm:text-sm text-[#5E4346] leading-relaxed">
        Driven by expertise, guided by innovation, and united by a vision
        to create meaningful business opportunities across borders.
      </p>
    </div>


    {/* TEAM CARDS */}
    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">

      {PRIYONTOR_TEAM.map((member, index) => (
        <article
          key={member.name}
          className="group relative overflow-hidden rounded-lg border border-[#DFCCA6] bg-[#FFFFFF]/30 transition-all duration-500 hover:border-[#B5832C] hover:-translate-y-1"
        >

          {/* TEAM MEMBER IMAGE */}
          <div className="relative h-[280px] sm:h-[320px] overflow-hidden bg-[#FAF6F4]">

            <img
              src={member.image}
              alt={member.name}
              loading="lazy"
              className="w-full h-full object-cover object-center transition-transform duration-700 group-hover:scale-105"
            />

            {/* Image Gradient */}
            <div className="absolute inset-0 bg-gradient-to-t from-[#2F0710]/45 via-transparent to-transparent opacity-70" />

            {/* Member Number */}
            {/* <span className="absolute top-4 left-4 font-serif text-3xl text-[#FDF3DC] drop-shadow-md">
              0{index + 1}
            </span> */}

            {/* Decorative Motif */}
            {/* <div className="absolute top-4 right-4">
              {index % 2 === 0 ? (
                <LotusMotif
                  className="w-7 h-5"
                  color="#FDF3DC"
                  accentColor="#E5C37A"
                />
              ) : (
                <BenarasGhatMotif
                  className="w-16 h-5"
                  color="#FDF3DC"
                  accentColor="#E5C37A"
                />
              )}
            </div> */}

          </div>


          {/* MEMBER DETAILS */}
          <div className="p-5 sm:p-6 flex flex-col gap-3">

            <div className="space-y-1">

              <h3 className="font-serif text-xl text-[#4A0D1B]">
                {member.name}
              </h3>

              <p className="text-[9px] leading-relaxed font-semibold tracking-[0.12em] uppercase text-[#8B6427]">
                {member.role}
              </p>

            </div>

            <div className="w-10 h-[1px] bg-[#B5832C] transition-all duration-500 group-hover:w-16" />

            <p className="text-xs leading-relaxed text-[#5E4346]">
              {member.bio}
            </p>

          </div>

        </article>
      ))}

    </div>
  </div>
</section>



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
