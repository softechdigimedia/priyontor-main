import React, { useState } from 'react';
import { Heart, LogIn, LogOut, Menu, Facebook, Instagram , User, X } from 'lucide-react';
import { AuthUser, PageRoute } from '../types/archive';
import { supabase } from '../integrations/supabase/client';
import { useEffect } from 'react';
import { ShieldCheck } from 'lucide-react';


interface HeaderProps {
  currentPage: PageRoute;
  onNavigate: (page: PageRoute, sectionId?: string) => void;
  wishlistCount: number;
  bagCount: number;
  authUser: AuthUser | null;
  onOpenWishlist: () => void;
  onOpenBag: () => void;
  onOpenAccount: () => void;
  onOpenLogin: () => void;
  onOpenSignup: () => void;
  onLogout: () => void;
  onOpenPolicies: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  currentPage,
  onNavigate,
  wishlistCount,
  bagCount,
  authUser,
  onOpenWishlist,
  onOpenBag,
  onOpenAccount,
  onOpenLogin,
  onOpenSignup,
  onLogout,
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navItems: {
    id: string;
    label: string;
    active: boolean;
    action: () => void;
  }[] = [
    {
      id: 'home',
      label: 'HOME',
      active: currentPage === 'home',
      action: () => onNavigate('home'),
    },
    {
      id: 'collections',
      label: 'SHOP COLLECTIONS',
      active: currentPage === 'collections' || currentPage === 'pdp',
      action: () => onNavigate('collections'),
    },
    // {
    //   id: 'discover',
    //   label: 'STATE SAREES MAP',
    //   active: currentPage === 'discover',
    //   action: () => onNavigate('discover'),
    // },
  {
  id: 'about',
  label: 'ABOUT US',
  active: currentPage === 'about',
  action: () => onNavigate('about'),
},
    // {
    //   id: 'policies',
    //   label: 'SIZE & POLICIES',
    //   active: false,
    //   action: () => onOpenPolicies(),
    // },
    {
      id: 'contact',
      label: 'CONTACT US',
      active: false,
      action: () => onNavigate('home', 'contact-store'),
    },
  ];

  const [isAdmin, setIsAdmin] = useState(false);

useEffect(() => {
  let active = true;

  const checkAdminRole = async () => {
    if (!authUser?.id) {
      setIsAdmin(false);
      return;
    }

    const { data, error } = await supabase
      .from('user_roles')
      .select('role')
      .eq('user_id', authUser.id);

    if (!active) return;

    setIsAdmin(
      !error &&
      (data || []).some((item) =>
        ['admin', 'manager'].includes(item.role)
      )
    );
  };

  checkAdminRole();

  return () => {
    active = false;
  };
}, [authUser?.id]);

  return (
    <>

<div className="site-header-shell">
  {/* Deep Wine Announcement Strip */}
  <div className="relative bg-[#4A0D1B] text-[#FDF3DC] px-4 py-2 border-b border-[#B5832C]/60">

    {/* Announcement Text */}
    <div className="text-center">
      <p className="text-[10px] sm:text-[11px] font-semibold tracking-[0.18em] uppercase truncate">
        REDEFINING INDIAN HERITAGE &amp; CULTURE TO THE WORLD
        &nbsp;✦&nbsp; Through Fashion
      </p>
      <p className="text-[10px] sm:text-[11px] font-semibold tracking-[0.18em] uppercase truncate">
        USE CODE PRIYO5 FOR 5% OFF ON 1ST ORDER
      </p>
    </div>

    {/* Social Links */}
    <div className="flex items-center justify-center gap-4 mt-2 sm:mt-0 sm:absolute sm:right-6 sm:top-1/2 sm:-translate-y-1/2">
      <a
        href="https://www.facebook.com/YOUR_PAGE"
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Facebook"
        className="text-[#FDF3DC] hover:text-[#B5832C] transition-colors duration-300"
      >
        <Facebook size={16} strokeWidth={1.8} />
      </a>

      <a
        href="https://www.instagram.com/YOUR_PAGE"
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Instagram"
        className="text-[#FDF3DC] hover:text-[#B5832C] transition-colors duration-300"
      >
        <Instagram size={16} strokeWidth={1.8} />
      </a>
    </div>

  </div>

  {/* Centered Logo Crest Row (Desktop & Tablet) */}

</div>


      {/* Sticky Prominent Deep Wine & Antique Gold Navigation Bar */}
      <header className="sticky top-0 z-40  text-[#FDF3DC] bg-[#F7E8C6] border-t-2 border-b-2 border-[#B5832C] shadow-[0_8px_24px_rgba(47,7,16,0.28)] dark-surface font-semibold  text-[12px] xl:text-[13px] tracking-[0.14em] uppercase">
        <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 h-24 sm:h-26 flex items-center justify-between gap-4">
          {/* Mobile Controls Left */}
          <div className="flex items-center gap-2.5 lg:hidden">
            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-expanded={mobileMenuOpen}
              aria-controls="mobile-navigation-drawer"
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              className="min-w-[44px] min-h-[44px] flex items-center justify-center text-[#4A0D1B] hover:text-[#E5C37A]"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
             <a
              href="#top"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('home');
                setMobileMenuOpen(false);
              }}
              aria-label="PRIYONTOR Home"
              className="inline-flex items-center justify-center group"
            >
              <img
                src="/assets/aistudio/Priyontor_Heritage_Gold_Logo_e65bd3b8.png"
                alt="PRIYONTOR — Heritage Indian Fashion"
                className="w-40 sm:h-24 lg:h-28 object-contain transition-transform duration-200 group-hover:scale-[1.02]"
              />
            </a>
          </div>

          {/* Left Lotus Frame Accent (Desktop) */}
          <div className="hidden xl:flex items-center shrink-0" aria-hidden="true">
                      <div className="flex-1 md:flex-none flex justify-center ">
            <a
              href="#top"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('home');
                setMobileMenuOpen(false);
              }}
              aria-label="PRIYONTOR Home"
              className="inline-flex items-center justify-center group"
            >
              <img
                src="/assets/aistudio/Priyontor_Heritage_Gold_Logo_e65bd3b8.png"
                alt="PRIYONTOR — Heritage Indian Fashion"
                className="w-40 sm:h-24 lg:h-28 object-contain transition-transform duration-200 group-hover:scale-[1.02]"
              />
            </a>
          </div>
          </div>

          {/* Desktop Centered Prominent Nav Links */}
          <nav
            aria-label="Primary Navigation"
            className="hidden lg:flex flex-1 items-center justify-center gap-2 xl:gap-5 "
          >
            {navItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={item.action}
                aria-current={item.active ? 'page' : undefined}
                className={`rounded-xl cursor-pointer relative px-3.5 xl:px-4 h-14 sm:h-16 inline-flex items-center text-[20px] font-semibold tracking-[0.17em] uppercase whitespace-nowrap shrink-0 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E5C37A] ${
                  item.active
                    ? 'text-[#E5C37A] bg-[#5C1223]'
                    : 'text-[#4A0D1B] hover:text-[#E5C37A] hover:bg-[#5C1223]'
                }`}
              >
                <span>{item.label}</span>
                {item.active && (
                  <span
                    aria-hidden="true"
                    className="absolute bottom-0 left-0 right-0 h-[3px] bg-[#E5C37A]"
                  />
                )}
              </button>



            ))}
            <div className="flex items-center gap-2.5 ml-50 ">
               <button
              type="button"
              onClick={onOpenWishlist}
              aria-label={`Saved items (${wishlistCount})`}
              className="cursor-pointer relative min-w-[42px] min-h-[42px] flex items-center justify-center text-[#FDF3DC]"
              title="Wishlist - Saved Items"
            >
           <Heart
  size={23}
  strokeWidth={2}
  className="text-[#4A0D1B]"
/>
              {wishlistCount > 0 && (
                <span className="absolute top-1.5 right-1 w-3.5 h-3.5 rounded-full bg-[#D87277] text-[8px] font-bold flex items-center justify-center">
                  {wishlistCount}
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={onOpenBag}
              aria-label={`Shopping bag (${bagCount})`}
              title="Shopping Bag"
              className="cursor-pointer relative min-w-[42px] min-h-[42px] flex items-center justify-center text-[#E5C37A]"
            >
<img
  src="Organic Leaf Shopping Bag Logo.png"
  alt=""
  className="w-7 h-7 object-contain"
/>
              {bagCount > 0 && (
                <span className="absolute top-1.5 right-1 w-3.5 h-3.5 rounded-full bg-[#FDF3DC] text-[#4A0D1B] text-[8px] font-bold flex items-center justify-center">
                  {bagCount}
                </span>
              )}
            </button>
  
</div>

          <div className="hidden md:flex items-center justify-end gap-2.5 flex-1 font-semibold text-[10px] tracking-[0.12em] uppercase">
            {authUser ? (
              <div className="flex items-center gap-1.5">
                {isAdmin && (
  <button
    type="button"
    onClick={() => window.location.assign('/admin')}
    className="inline-flex items-center gap-2 px-3 py-2
      border border-[#B5832C] bg-[#4A0D1B]
      text-[#FDF3DC] hover:bg-[#2F0710]
      text-[10px] font-semibold tracking-wider
      uppercase whitespace-nowrap rounded-lg"
  >
    <ShieldCheck size={15} />
    ADMIN PORTAL
  </button>
)}
                <button
                  type="button"
                  onClick={onOpenAccount}
                  aria-label={`Open ${authUser.name} account`}
                  className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full border border-[#B5832C] bg-[#FFFFFF]/90 text-[#4A0D1B] hover:bg-[#F7E8C6] text-[10px] font-semibold tracking-[0.12em] uppercase transition-colors min-h-[38px]"
                >
                  <User className="w-3.5 h-3.5 text-[#7D5718]" aria-hidden="true" />
                  <span className="max-w-[110px] truncate">{authUser.name.split(' ')[0]}</span>
                </button>
                <button
                  type="button"
                  onClick={onLogout}
                  aria-label="Log out of your account"
                  className="rounded-lg inline-flex items-center gap-1.5 px-2.5 py-1.5 border border-[#DFCCA6] bg-[#FFFFFF]/70 hover:border-[#4A0D1B] text-[#4A0D1B] text-[10px] font-semibold tracking-[0.12em] uppercase transition-colors min-h-[38px] whitespace-nowrap cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>LOG OUT</span>
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={onOpenLogin}
                  className="rounded-lg inline-flex items-center gap-1.5 px-3 py-1.5 border border-[#DFCCA6] bg-[#FFFFFF]/80 hover:border-[#4A0D1B] text-[#4A0D1B] text-[10px] font-semibold tracking-[0.12em] uppercase transition-colors min-h-[38px] whitespace-nowrap cursor-pointer"
                >
                  <LogIn className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>SIGN IN</span>
                </button>
                <button
                  type="button"
                  onClick={onOpenSignup}
                  className="rounded-lg inline-flex items-center px-3 py-1.5 border border-[#B5832C] bg-[#F7E8C6] hover:bg-[#EBD8AC] text-[#4A0D1B] text-[10px] font-semibold tracking-[0.12em] uppercase transition-colors min-h-[38px] whitespace-nowrap cursor-pointer"
                >
                  SIGN UP
                </button>
              </div>
            )}
          </div>
          </nav>

     
          {/* Mobile Controls Right */}
          <div className="flex items-center gap-1 lg:hidden">
            <button
              type="button"
              onClick={authUser ? onOpenAccount : onOpenLogin}
              aria-label={authUser ? `Patron account (${authUser.name})` : 'Sign in or sign up'}
              className="min-w-[42px] min-h-[42px] flex items-center justify-center text-[#4A0D1B]"
            >
              <User className="w-4 h-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={onOpenWishlist}
              aria-label={`Saved items (${wishlistCount})`}
              className="relative min-w-[42px] min-h-[42px] flex items-center justify-center text-[#4A0D1B]"
            >
              <Heart className="w-4 h-4" aria-hidden="true" />
              {wishlistCount > 0 && (
                <span className="absolute top-1.5 right-1 w-3.5 h-3.5 rounded-full bg-[#D87277] text-[8px] font-bold flex items-center justify-center">
                  {wishlistCount}
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={onOpenBag}
              aria-label={`Shopping bag (${bagCount})`}
              className="relative min-w-[42px] min-h-[42px] flex items-center justify-center text-[#4A0D1B]"
            >
             <img
  src="Organic Leaf Shopping Bag Logo.png"
  alt=""
  className="w-6 h-6 object-contain z-100"
/>
              {bagCount > 0 && (
                <span className="absolute top-1.5 right-1 w-3.5 h-3.5 rounded-full bg-[#FDF3DC] text-[#4A0D1B] text-[8px] font-bold flex items-center justify-center">
                  {bagCount}
                </span>
              )}
            </button>
          </div>
        </div>

        {/* Mobile Slide-Down Menu Drawer */}
        {mobileMenuOpen && (
          <div
            id="mobile-navigation-drawer"
            className="lg:hidden bg-[#2F0710] border-t border-[#B5832C]/50 px-4 py-4 space-y-2 shadow-xl"
          >
            <nav aria-label="Mobile Navigation" className="flex flex-col">
              {navItems.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    item.action();
                    setMobileMenuOpen(false);
                  }}
                  className={`text-left py-3.5 px-3 border-b border-[#4A0D1B] text-xs font-semibold tracking-[0.16em] uppercase min-h-[44px] flex items-center justify-between ${
                    item.active ? 'text-[#E5C37A] bg-[#4A0D1B]/60' : 'text-[#FDF3DC]'
                  }`}
                >
                  <span>{item.label}</span>
                  {item.active && <span className="text-[9px] text-[#E5C37A]">✦ ACTIVE</span>}
                </button>
              ))}
            </nav>

            {/* Mobile  Account / Auth Row */}
            <div className="pt-2 pb-1">
              {authUser ? (
                <div className="flex flex-wrap items-center justify-between gap-2 py-2">
                  {isAdmin && (
  <button
    type="button"
    onClick={() => {
      window.location.assign('/admin');
      setMobileMenuOpen(false);
    }}
    className="w-full flex items-center gap-2
      px-3 py-3 mt-2
      border border-[#B5832C]
      bg-[#4A0D1B]
      text-[#FDF3DC]
      text-xs font-semibold tracking-widest"
  >
    <ShieldCheck size={16} />
    ADMIN PORTAL
  </button>
)}
                  <button
                    type="button"
                    onClick={() => {
                      onOpenAccount();
                      setMobileMenuOpen(false);
                    }}
                    className="text-left text-xs text-[#FDF3DC]"
                  >
                    <span className="block text-[9px] tracking-[0.14em] uppercase text-[#E5C37A]">
                      SIGNED IN 
                    </span>
                    <span className="font-semibold">{authUser.name}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onLogout();
                      setMobileMenuOpen(false);
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-2 border border-[#B5832C] text-[#E5C37A] text-[10px] font-semibold tracking-[0.14em] uppercase min-h-[40px]"
                  >
                    <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>LOG OUT</span>
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-2 py-2">
                  <button
                    type="button"
                    onClick={() => {
                      onOpenLogin();
                      setMobileMenuOpen(false);
                    }}
                    className="py-2.5 border border-[#B5832C] text-[#FDF3DC] text-[10px] font-semibold tracking-[0.14em] uppercase min-h-[44px]"
                  >
                    SIGN IN
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onOpenSignup();
                      setMobileMenuOpen(false);
                    }}
                    className="py-2.5 bg-[#B5832C] text-[#2F0710] text-[10px] font-bold tracking-[0.14em] uppercase min-h-[44px]"
                  >
                    SIGN UP
                  </button>
                </div>
              )}
            </div>
          </div>
        )}
      </header>
    </>
  );
};
