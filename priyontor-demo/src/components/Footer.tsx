
import React, { useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
} from 'lucide-react';

import { BRAND_INFO, PolicyEntry } from '../data/priyontorInfo';
import { PageRoute, ProductCategoryId } from '../types/archive';
import { BenarasGhatMotif, LotusMotif } from './HeritageMotifs';

interface FooterProps {
  onNavigate: (page: PageRoute, sectionId?: string) => void;
  onFilterCategory: (cat: 'all' | ProductCategoryId) => void;
  onOpenPolicyTab: (tab: PolicyEntry['id'] | 'size-chart') => void;
  onOpenContact: () => void;
}

// Social media brand icons using inline SVG
const SocialIcon: React.FC<{ platform: string }> = ({ platform }) => {
  const name = platform.toLowerCase();

  if (name.includes('instagram')) {
    return (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="w-[17px] h-[17px]"
        aria-hidden="true"
      >
        <rect x="3" y="3" width="18" height="18" rx="5" />
        <circle cx="12" cy="12" r="4" />
        <circle cx="17.5" cy="6.5" r="0.8" fill="currentColor" stroke="none" />
      </svg>
    );
  }

  if (name.includes('facebook')) {
    return (
      <svg
        viewBox="0 0 24 24"
        fill="currentColor"
        className="w-[17px] h-[17px]"
        aria-hidden="true"
      >
        <path d="M13.5 21v-8.2h2.8l.4-3.2h-3.2V7.5c0-.9.3-1.6 1.6-1.6h1.7V3.1c-.8-.1-1.7-.2-2.6-.2-2.7 0-4.5 1.6-4.5 4.6v2.1H7v3.2h2.7V21h3.8z" />
      </svg>
    );
  }

  if (name.includes('pinterest')) {
    return (
      <svg
        viewBox="0 0 24 24"
        fill="currentColor"
        className="w-[17px] h-[17px]"
        aria-hidden="true"
      >
        <path d="M12 2a10 10 0 0 0-3.64 19.32c-.09-.82-.17-2.08.03-2.98l1.27-5.39s-.32-.65-.32-1.61c0-1.51.88-2.64 1.97-2.64.93 0 1.38.7 1.38 1.54 0 .94-.6 2.35-.91 3.65-.26 1.09.55 1.98 1.62 1.98 1.95 0 3.45-2.06 3.45-5.03 0-2.63-1.89-4.47-4.59-4.47-3.13 0-4.97 2.35-4.97 4.78 0 .95.36 1.98.81 2.54.09.11.1.21.07.32l-.3 1.21c-.05.2-.16.24-.37.15-1.37-.64-2.22-2.65-2.22-4.27 0-3.48 2.53-6.67 7.3-6.67 3.83 0 6.81 2.73 6.81 6.38 0 3.81-2.4 6.88-5.74 6.88-1.12 0-2.17-.58-2.53-1.26l-.69 2.62c-.25.96-.92 2.16-1.37 2.89A10 10 0 1 0 12 2z" />
      </svg>
    );
  }

  return null;
};

export const Footer: React.FC<FooterProps> = ({
  onNavigate,
  onFilterCategory,
  onOpenPolicyTab,
  onOpenContact,
}) => {
  const [email, setEmail] = useState('');
  const [joined, setJoined] = useState(false);

  const handleJoin = (e: React.FormEvent) => {
    e.preventDefault();

    if (!email.trim() || !email.includes('@')) return;

    setJoined(true);
    setEmail('');
  };

  return (
    <footer className="bg-transparent text-[#4A0D1B] border-t-2 border-[#B5832C] dark-surface">

      <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-6">

        {/* Top Benaras Ghat & Lotus Crest Strip */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pb-5 mb-5 border-b border-[#B5832C]/35">

          <div className="flex items-center gap-3">
            <LotusMotif
              className="w-8 h-6"
              color="#4A0D1B"
              accentColor="#D87277"
            />

            <p className="font-serif italic text-sm sm:text-base text-[#4A0D1B]">
              &ldquo;{BRAND_INFO.tagline}&rdquo;
            </p>
          </div>
  <div className="lg:col-start-5 lg:col-span-8 flex justify-center lg:justify-center items-center ">

            <div className="flex flex-wrap justify-center items-center gap-4 sm:gap-7">

              <span className="text-[12px] font-semibold tracking-[0.2em] uppercase text-[#4A0D1B]">
                FOLLOW:
              </span>

              {BRAND_INFO.socialPlatforms.map((platform) => (
                <button
                  key={platform}
                  type="button"
                  onClick={onOpenContact}
                  aria-label={`Visit ${platform}`}
                  className="group flex items-center gap-2.5 px-3 py-2 rounded-md text-[#4A0D1B] border border-transparent hover:border-[#B5832C]/50 hover:bg-[#B5832C]/10 hover:text-[#9B681B] transition-all duration-300 cursor-pointer"
                >

                  <span className="transition-transform duration-300 group-hover:scale-110">
                    <SocialIcon platform={platform} />
                  </span>

                  <span className="text-[13px] tracking-[0.14em] uppercase font-medium">
                    {platform}
                  </span>

                </button>
              ))}

            </div>
            
          </div>
          <BenarasGhatMotif
            className="w-32 h-9"
            color="#4A0D1B"
            accentColor="#D87277"
          />

        </div>

        {/* Main Footer Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-10 lg:gap-8">

          {/* Brand, Addresses & GST Column */}
          <div className="lg:col-span-4 space-y-4">

            <div className="inline-block px-5 py-1">
              <img
                src="/assets/loadsrceen.png"
                alt="PRIYONTOR Logo"
                className="h-32 w-52 object-contain [mask-image:radial-gradient(ellipse_at_center,black_82%,transparent_100%)]"
              />
              
            </div>
            
{/* 
            <div className="space-y-2 text-[11px] text-[#4A0D1B]">

              <p className="flex items-start gap-2">
                <MapPin className="w-3.5 h-3.5 text-[#4A0D1B] shrink-0 mt-0.5" aria-hidden="true" />

                <span>
                  <strong className="text-[#4A0D1B]">Store Address:</strong>{' '}
                  {BRAND_INFO.storeAddress}
                </span>
              </p>

              <p className="flex items-start gap-2">
                <MapPin className="w-3.5 h-3.5 text-[#4A0D1B] shrink-0 mt-0.5" aria-hidden="true" />

                <span>
                  <strong className="text-[#4A0D1B]">Registered Address:</strong>{' '}
                  {BRAND_INFO.registeredAddress}
                </span>
              </p>

              <p className="text-[10px] font-mono text-[#4A0D1B] pt-1">
                GST NO: {BRAND_INFO.gstNumber} · PAYMENT: UPI &amp; CARD ONLY
              </p>

            </div> */}
          </div>

          {/* Collections */}
          <div className="lg:col-span-2">

            <h3 className="text-[10px] font-semibold tracking-[0.2em] uppercase text-[#4A0D1B] mb-4">
              COLLECTIONS
            </h3>

            <ul className="space-y-2.5 text-xs text-[#4A0D1B]">

              <li>
                <button
                  type="button"
                  onClick={() => onFilterCategory('sarees')}
                  className="hover:text-[#B5832C] transition-colors text-left cursor-pointer"
                >
                  State-Wise Heritage Sarees
                </button>
              </li>

              <li>
                <button
                  type="button"
                  onClick={() => onFilterCategory('designer-sarees')}
                  className="hover:text-[#B5832C] transition-colors text-left cursor-pointer"
                >
                  Designer Sarees for Women
                </button>
              </li>

              <li>
                <button
                  type="button"
                  onClick={() => onFilterCategory('womens-sets')}
                  className="hover:text-[#B5832C] transition-colors text-left cursor-pointer"
                >
                  Women&apos;s Co-Ord &amp; Kurta Sets
                </button>
              </li>

              <li>
                <button
                  type="button"
                  onClick={() => onFilterCategory('blouses')}
                  className="hover:text-[#B5832C] transition-colors text-left cursor-pointer"
                >
                  Blouses for Women
                </button>
              </li>

              <li>
                <button
                  type="button"
                  onClick={() => onFilterCategory('mens-punjabi')}
                  className="hover:text-[#B5832C] transition-colors text-left cursor-pointer"
                >
                  Mens&apos; Ethnic Punjabi
                </button>
              </li>

              <li>
                <button
                  type="button"
                  onClick={() => onFilterCategory('kids-wear')}
                  className="hover:text-[#B5832C] transition-colors text-left cursor-pointer"
                >
                  Kids&apos; Ethnic Wear
                </button>
              </li>

            </ul>
          </div>

          {/* Policies & Size Guide */}
          <div className="lg:col-span-3">

            <h3 className="text-[10px] font-semibold tracking-[0.2em] uppercase text-[#4A0D1B] mb-4">
              POLICIES, CARE &amp; SIZE CHART
            </h3>

            <ul className="space-y-2.5 text-xs text-[#4A0D1B]">

              <li>
                <button
                  type="button"
                  onClick={() => onOpenPolicyTab('shipping')}
                  className="hover:text-[#B5832C] transition-colors text-left cursor-pointer"
                >
                  Shipping Policy (India &amp; Worldwide)
                </button>
              </li>

              <li>
                <button
                  type="button"
                  onClick={() => onOpenPolicyTab('returns')}
                  className="hover:text-[#B5832C] transition-colors text-left cursor-pointer"
                >
                  Return &amp; Exchange Policy
                </button>
              </li>

              <li>
                <button
                  type="button"
                  onClick={() => onOpenPolicyTab('refund')}
                  className="hover:text-[#B5832C] transition-colors text-left cursor-pointer"
                >
                  Refund Policy
                </button>
              </li>

              <li>
                <button
                  type="button"
                  onClick={() => onOpenPolicyTab('cancellation')}
                  className="hover:text-[#B5832C] transition-colors text-left cursor-pointer"
                >
                  Cancellation Policy
                </button>
              </li>

              {/* <li>
                <button
                  type="button"
                  onClick={() => onOpenPolicyTab('size-chart')}
                  className="hover:text-[#B5832C] transition-colors text-left cursor-pointer"
                >
                  Garment Size Chart (38–44 &amp; Kids)
                </button>
              </li> */}

              <li>
                <button
                  type="button"
                  onClick={() => onOpenPolicyTab('care')}
                  className="hover:text-[#B5832C] transition-colors text-left cursor-pointer"
                >
                  Washing &amp; Care Instructions
                </button>
              </li>

              <li>
                <button
                  type="button"
                  onClick={() => onOpenPolicyTab('privacy')}
                  className="hover:text-[#B5832C] transition-colors text-left cursor-pointer"
                >
                  Privacy Policy &amp; Terms
                </button>
              </li>

            </ul>
          </div>

          {/* Customer Support & Newsletter */}
          <div className="lg:col-span-3 space-y-4">

            <h3 className="text-[10px] font-semibold tracking-[0.2em] uppercase text-[#4A0D1B]">
              CUSTOMER SUPPORT &amp; WHATSAPP
            </h3>

            <div className="space-y-2 text-xs text-[#4A0D1B]">

              <p className="flex items-start gap-2">
                <Phone className="w-3.5 h-3.5 text-[#4A0D1B] shrink-0 mt-0.5" aria-hidden="true" />

                <span>
                  Support: {BRAND_INFO.supportNumbers.join(' / ')}
                </span>
              </p>

              <p className="flex items-start gap-2">
                <MessageCircle className="w-3.5 h-3.5 text-[#4A0D1B] shrink-0 mt-0.5" aria-hidden="true" />

                <span>
                  WhatsApp Enquiries: {BRAND_INFO.whatsappNumbers.join(' / ')}
                </span>
              </p>

              <p className="flex items-start gap-2">
                <Mail className="w-3.5 h-3.5 text-[#4A0D1B] shrink-0 mt-0.5" aria-hidden="true" />

                <span className="break-all">
                  {BRAND_INFO.emails.join(' / ')}
                </span>
              </p>

            </div>
            <div className="space-y-2 text-[11px] text-[#4A0D1B]">

              <p className="flex items-start gap-2">
                <MapPin className="w-3.5 h-3.5 text-[#4A0D1B] shrink-0 mt-0.5" aria-hidden="true" />

                <span>
                  <strong className="text-[#4A0D1B]">Store Address:</strong>{' '}
                  {BRAND_INFO.storeAddress}
                </span>
              </p>

              <p className="flex items-start gap-2">
                <MapPin className="w-3.5 h-3.5 text-[#4A0D1B] shrink-0 mt-0.5" aria-hidden="true" />

                <span>
                  <strong className="text-[#4A0D1B]">Registered Address:</strong>{' '}
                  {BRAND_INFO.registeredAddress}
                </span>
              </p>

       

            </div> 
            {/* Newsletter Subscription */}
            {/* <form onSubmit={handleJoin} className="flex gap-2 pt-1">

              <label htmlFor="footer-newsletter" className="sr-only">
                Email address for Priyontor updates
              </label>

              <input
                id="footer-newsletter"
                type="email"
                required
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  setJoined(false);
                }}
                placeholder="Your email for festive updates"
                className="flex-1 min-w-0 bg-[#4A0D1B] border border-[#B5832C]/60 px-3 py-2.5 text-xs text-[#FDF3DC] placeholder:text-[#DFCCA6]/70 min-h-[42px] font-semibold focus:outline-none focus:ring-2 focus:ring-[#D4A44B] focus:border-[#D4A44B] transition-colors rounded-lg"
              />

              <button
                type="submit"
                aria-label="Subscribe to newsletter"
                className="bg-[#B5832C] hover:bg-[#D4A44B] text-[#2F0710] px-4 flex items-center justify-center transition-colors min-h-[42px] rounded-lg cursor-pointer"
              >
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>

            </form> */}

            {joined && (
              <p
                role="status"
                className="text-[11px] text-[#B5832C] flex items-center gap-1.5"
              >
                <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Subscribed to Priyontor updates.</span>
              </p>
            )}

          </div>

          {/* Social Media - Moved to Orange Marked Area */}
        

        </div>
      </div>

      {/* Bottom Legal Bar */}
      <div className="border-t border-[#4A0D1B] bg-[#23050C]">

        <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 py-4 flex flex-col sm:flex-row items-center justify-between gap-3 text-[10px] tracking-[0.14em] uppercase text-[#DFCCA6]">


    <p className="text-[10px] tracking-[0.14em] uppercase text-[#DFCCA6] text-center mt-5 mb-5">

            <a
              href="https://crea8ors.com"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-[#E5C37A]"
            >
              Designed and Developed by Crea8ors.
            </a>

          </p>

          <p>
            © 2026 PRIYONTOR Rooted in Kolkata, India.
          </p>

      
          <div className="flex flex-wrap items-center gap-5">

            <button
              type="button"
              onClick={() => onOpenPolicyTab('terms')}
              className="hover:text-[#E5C37A]"
            >
              TERMS &amp; CONDITIONS
            </button>

            <button
              type="button"
              onClick={() => onOpenPolicyTab('privacy')}
              className="hover:text-[#E5C37A]"
            >
              PRIVACY POLICY
            </button>
  <p className="  text-[#DFCCA6]">
                GST NO: {BRAND_INFO.gstNumber} · PAYMENT: UPI &amp; CARD ONLY
              </p>
          </div>

        </div>
      </div>

    </footer>
  );
};
