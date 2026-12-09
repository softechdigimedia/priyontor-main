
import React, { useState, useEffect } from 'react';
import { Quote, Star, ChevronLeft, ChevronRight } from 'lucide-react';
import { PATRON_TESTIMONIALS, PatronTestimonial } from '../data/priyontorInfo';
import { LotusMotif } from './HeritageMotifs';

type TestimonialFilter = 'all' | PatronTestimonial['segment'];

const FILTER_TABS: { id: TestimonialFilter; label: string }[] = [
  { id: 'all', label: 'All Stories' },
  { id: 'sarees', label: 'State & Designer Sarees' },
  { id: 'family', label: "Mens' & Kids' Wardrobe" },
  { id: 'store-london', label: 'London Mahotsav & Store' },
];

export const TestimonialsSection: React.FC = () => {
  const [activeFilter, setActiveFilter] = useState<TestimonialFilter>('all');
  const [currentIndex, setCurrentIndex] = useState(0);
  const [visibleCount, setVisibleCount] = useState(3);
  const [isPaused, setIsPaused] = useState(false);

  const visibleTestimonials =
    activeFilter === 'all'
      ? PATRON_TESTIMONIALS
      : PATRON_TESTIMONIALS.filter(
          (t) => t.segment === activeFilter
        );

  const maxIndex = Math.max(
    0,
    visibleTestimonials.length - visibleCount
  );

  // Responsive carousel cards
  useEffect(() => {
    const updateVisibleCount = () => {
      if (window.innerWidth < 640) {
        setVisibleCount(1);
      } else if (window.innerWidth < 1024) {
        setVisibleCount(2);
      } else {
        setVisibleCount(3);
      }
    };

    updateVisibleCount();
    window.addEventListener('resize', updateVisibleCount);

    return () => window.removeEventListener('resize', updateVisibleCount);
  }, []);

  // Keep index within bounds
  useEffect(() => {
    setCurrentIndex((prev) => Math.min(prev, maxIndex));
  }, [maxIndex]);

  // Auto play
  useEffect(() => {
    if (isPaused || maxIndex === 0) return;

    const interval = setInterval(() => {
      setCurrentIndex((prev) =>
        prev >= maxIndex ? 0 : prev + 1
      );
    }, 3000);

    return () => clearInterval(interval);
  }, [isPaused, maxIndex, currentIndex]);

  const nextSlide = () => {
    setCurrentIndex((prev) =>
      prev >= maxIndex ? 0 : prev + 1
    );
  };

  const prevSlide = () => {
    setCurrentIndex((prev) =>
      prev <= 0 ? maxIndex : prev - 1
    );
  };

  const handleFilterChange = (filter: TestimonialFilter) => {
    setActiveFilter(filter);
    setCurrentIndex(0);
  };

  return (
    <section
      id="patron-testimonials"
      aria-labelledby="testimonials-heading"
      className="bg-transparent py-14 sm:py-16"
    >
      <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 space-y-10">

        {/* HEADER */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 border-b border-[#DFCCA6] pb-6">

          <div className="space-y-2 max-w-2xl">

            <div className="flex items-center gap-2.5">
              <LotusMotif
                className="w-7 h-5"
                color="#4A0D1B"
                accentColor="#B5832C"
              />

              <p className="text-[10px] font-semibold tracking-[0.2em] uppercase text-[#7D5718]">
                Happy Customers
              </p>
            </div>

            <h2
              id="testimonials-heading"
              className="font-serif text-3xl sm:text-4xl text-[#4A0D1B] text-balance"
            >
              Cherished Across Generations &amp; Borders
            </h2>

            <p className="text-xs sm:text-sm text-[#5E4346] leading-relaxed">
              Reflections from families, brides, and collectors wearing
              Priyontor across India, our Newtown boutique, and our
              London Mahotsav 2026 showcase.
            </p>

          </div>

          {/* RATING */}
          <div className="bg-[#4A0D1B] border border-[#DFCCA6] px-4 py-3 flex items-center gap-3 shrink-0">

            <div
              className="flex items-center gap-0.5 text-[#B5832C]"
              aria-label="Rated 5 out of 5"
            >
              {[0, 1, 2, 3, 4].map((idx) => (
                <Star
                  key={idx}
                  className="w-3.5 h-3.5 fill-current"
                />
              ))}
            </div>

            <div className="text-xs">
              <span className="font-serif font-semibold text-white">
                5.0
              </span>

              <span className="text-[#E5C37A] mx-1.5">·</span>

              <span className="text-white">
                {PATRON_TESTIMONIALS.length} Verified Stories
              </span>
            </div>

          </div>
        </div>


        {/* FILTER TABS */}
        <div
          role="tablist"
          aria-label="Filter patron testimonials"
          className="flex flex-wrap items-center gap-2"
        >
          {FILTER_TABS.map((tab) => {
            const active = activeFilter === tab.id;

            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => handleFilterChange(tab.id)}
                className={`rounded-lg px-4 py-2 text-[10px] sm:text-[11px] font-semibold tracking-[0.14em] uppercase border transition-colors whitespace-nowrap min-h-[40px] ${
                  active
                    ? 'bg-[#4A0D1B] text-[#FDF3DC] border-[#4A0D1B]'
                    : 'bg-[#FFFFFF]/60 text-[#5E4346] border-[#DFCCA6] hover:border-[#4A0D1B]'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>


        {/* CAROUSEL */}
        {visibleTestimonials.length > 0 ? (
          <div
            className="space-y-7"
            onMouseEnter={() => setIsPaused(true)}
            onMouseLeave={() => setIsPaused(false)}
            onFocus={() => setIsPaused(true)}
            onBlur={(e) => {
              if (!e.currentTarget.contains(e.relatedTarget)) {
                setIsPaused(false);
              }
            }}
          >

            {/* SLIDER VIEWPORT */}
            <div className="overflow-hidden">

              <div
                className="flex transition-transform duration-700 ease-in-out"
                style={{
                  transform: `translateX(-${currentIndex * (100 / visibleCount)}%)`,
                }}
              >

                {visibleTestimonials.map((item) => (
                  <div
                    key={item.id}
                    className="shrink-0 px-2"
                    style={{
                      width: `${100 / visibleCount}%`,
                    }}
                  >

                    {/* TESTIMONIAL CARD */}
                    <article className="h-full min-h-[310px] rounded-lg bg-[#FFFFFF]/50 border border-[#DFCCA6] p-6 sm:p-7 flex flex-col justify-between gap-5 transition-colors hover:border-[#B5832C]">

                      <div className="space-y-5">

                        <div className="flex items-center justify-between gap-2">

                          <div
                            className="flex items-center gap-1 text-[#B5832C]"
                            aria-label={`${item.rating} out of 5 stars`}
                          >
                            {Array.from({
                              length: item.rating,
                            }).map((_, starIdx) => (
                              <Star
                                key={starIdx}
                                className="w-3.5 h-3.5 fill-current"
                              />
                            ))}
                          </div>

                          <Quote className="w-5 h-5 text-[#4A0D1B]/70" />

                        </div>

                        <blockquote className="text-xs sm:text-sm text-[#241214] leading-relaxed">
                          &ldquo;{item.quote}&rdquo;
                        </blockquote>

                      </div>


                      {/* CUSTOMER DETAILS */}
                      <div className="pt-4 border-t border-[#F7E8C6] space-y-1.5">

                        <p className="font-serif text-base font-medium text-[#4A0D1B]">
                          {item.patronName}
                        </p>

                        <p className="text-[11px] text-[#5E4346]">
                          {item.location}
                          <span className="mx-1.5">·</span>
                          {item.occasion}
                        </p>

                        <p className="text-[11px] font-medium text-[#7D5718]">
                          {item.garmentPurchased}
                        </p>

                      </div>

                    </article>

                  </div>
                ))}

              </div>
            </div>


            {/* CAROUSEL CONTROLS */}
            <div className="flex items-center justify-between gap-4">

              {/* PAGINATION */}
              <div className="flex items-center gap-2">

                {Array.from({
                  length: maxIndex + 1,
                }).map((_, index) => (
                  <button
                    key={index}
                    type="button"
                    onClick={() => setCurrentIndex(index)}
                    aria-label={`Go to testimonial slide ${index + 1}`}
                    aria-current={currentIndex === index ? 'true' : undefined}
                    className={`h-1.5 rounded-full transition-all duration-300 ${
                      currentIndex === index
                        ? 'w-9 bg-[#4A0D1B]'
                        : 'w-3 bg-[#B5832C]/40 hover:bg-[#B5832C]'
                    }`}
                  />
                ))}

              </div>


              {/* PREVIOUS / NEXT */}
              <div className="flex items-center gap-2">

                <button
                  type="button"
                  onClick={prevSlide}
                  aria-label="Previous testimonials"
                  className="w-10 h-10 flex items-center justify-center rounded-full border border-[#DFCCA6] text-[#4A0D1B] hover:bg-[#4A0D1B] hover:text-[#FDF3DC] transition-colors"
                >
                  <ChevronLeft className="w-4 h-4 cursor-pointer" />
                </button>

                <button
                  type="button"
                  onClick={nextSlide}
                  aria-label="Next testimonials"
                  className="w-10 h-10 flex items-center justify-center rounded-full border border-[#DFCCA6] text-[#4A0D1B] hover:bg-[#4A0D1B] hover:text-[#FDF3DC] transition-colors"
                >
                  <ChevronRight className="w-4 h-4 cursor-pointer" />
                </button>

              </div>

            </div>

          </div>
        ) : (
          <p className="text-center py-12 text-sm text-[#5E4346]">
            No testimonials available in this category.
          </p>
        )}

      </div>
    </section>
  );
};
