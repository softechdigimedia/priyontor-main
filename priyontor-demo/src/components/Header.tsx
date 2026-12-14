
import React, { useEffect, useState } from 'react';
import {
  Heart,
  LogIn,
  LogOut,
  Menu,
  Facebook,
  Instagram,
  User,
  X,
  ShieldCheck,
  ChevronDown,
  ChevronRight,
} from 'lucide-react';
import { AuthUser, PageRoute } from '../types/archive';
import { supabase } from '../integrations/supabase/client';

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

const LOGO_SRC =
  '/assets/aistudio/Priyontor_Heritage_Gold_Logo_e65bd3b8.png';

const BAG_ICON_SRC = '/Organic Leaf Shopping Bag Logo.png';

const WOMEN_CATEGORIES = [
  { label: 'SAREES', value: 'sarees' },
  { label: 'CO-ORD SETS', value: 'co-ord-sets' },
  { label: 'KURTA SETS', value: 'kurta-sets' },
];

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
  const [isAdmin, setIsAdmin] = useState(false);
  const [activeWardrobeMenu, setActiveWardrobeMenu] =
    useState<string | null>(null);

  // WARDROBE NAVIGATION
  const navigateToWardrobe = (category: string) => {
    setActiveWardrobeMenu(null);
    setMobileMenuOpen(false);
    onNavigate('collections', category);
  };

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
    {
      id: 'about',
      label: 'ABOUT US',
      active: currentPage === 'about',
      action: () => onNavigate('about'),
    },
    {
      id: 'contact',
      label: 'CONTACT US',
      active: false,
      action: () => onNavigate('home', 'contact-store'),
    },
  ];

  // ADMIN ROLE CHECK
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

  // CLOSE DROPDOWN ON ESCAPE
  useEffect(() => {
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setActiveWardrobeMenu(null);
        setMobileMenuOpen(false);
      }
    };

    window.addEventListener('keydown', handleEscape);

    return () => {
      window.removeEventListener('keydown', handleEscape);
    };
  }, []);

  const goHome = (e: React.MouseEvent) => {
    e.preventDefault();
    onNavigate('home');
    setMobileMenuOpen(false);
    setActiveWardrobeMenu(null);
  };

  // DESKTOP WARDROBE ITEM
  const wardrobeButtonClass =
    'flex flex-col items-center justify-center gap-1 px-5 py-3 text-[#4A0D1B] hover:text-[#9B6A22] transition-colors cursor-pointer';

  return (
    <>
      <div className="site-header-shell">
        {/* ANNOUNCEMENT STRIP */}


<div className="relative bg-[#4A0D1B] text-[#FDF3DC] px-3 sm:px-4 py-2.5 border-b border-[#B5832C]/60">

  {/* SOCIAL ICONS — LEFT SIDE */}
  <div className="absolute left-3 sm:left-20 top-1/2 -translate-y-1/2 flex items-center gap-2 sm:gap-3 z-10">
    <a
      href="https://www.facebook.com/priyontor"
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Facebook"
      className="text-[#FDF3DC] hover:text-[#B5832C] transition-colors"
    >
      <Facebook size={15} strokeWidth={1.8} />
    </a>

    <a
      href="https://www.instagram.com/priyontor_2026/"
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Instagram"
      className="text-[#FDF3DC] hover:text-[#B5832C] transition-colors"
    >
      <Instagram size={15} strokeWidth={1.8} />
    </a>
  </div>

  {/* PROMOTIONAL TEXT */}
  <div className="mx-auto w-full max-w-4xl text-center pl-[65px] sm:pl-13 sm:px-20 space-y-1">

    <p className="text-[8px] sm:text-[11px] font-semibold tracking-[0.08em] sm:tracking-[0.18em] uppercase leading-relaxed whitespace-normal">
      REDEFINING INDIAN HERITAGE &amp; CULTURE TO THE WORLD
      <span className="hidden sm:inline">&nbsp;✦&nbsp;</span>
      <span className="sm:hidden"> </span>
      Through Fashion
    </p>

    <p className="text-[8px] sm:text-[11px] font-semibold tracking-[0.08em] sm:tracking-[0.18em] uppercase leading-relaxed whitespace-normal">
      USE CODE PRIYO5 FOR 5% OFF ON 1ST ORDER
    </p>

  </div>
</div>
</div>


      {/* MAIN STICKY NAVIGATION */}
      <header className="sticky top-0 z-40 bg-[#F7E8C6] border-t-2 border-b-2 border-[#B5832C] shadow-[0_8px_24px_rgba(47,7,16,0.28)] dark-surface font-semibold text-[12px] xl:text-[13px] tracking-[0.14em] uppercase">

        {/* MAIN NAVBAR CONTENT */}
        <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 h-24 flex items-center justify-between gap-4">

          {/* MOBILE LEFT CONTROLS */}
          <div className="flex items-center gap-2.5 lg:hidden">
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen((prev) => !prev);
                setActiveWardrobeMenu(null);
              }}
              aria-expanded={mobileMenuOpen}
              aria-controls="mobile-navigation-drawer"
              aria-label={
                mobileMenuOpen
                  ? 'Close navigation menu'
                  : 'Open navigation menu'
              }
              className="min-w-[44px] min-h-[44px] flex items-center justify-center text-[#4A0D1B] hover:text-[#E5C37A]"
            >
              {mobileMenuOpen ? (
                <X className="w-5 h-5" />
              ) : (
                <Menu className="w-5 h-5" />
              )}
            </button>

            <a
              href="#top"
              onClick={goHome}
              aria-label="PRIYONTOR Home"
              className="inline-flex items-center justify-center group"
            >
              <img
                src={LOGO_SRC}
                alt="PRIYONTOR — Heritage Indian Fashion"
                className="w-40 sm:h-24 lg:h-28 object-contain transition-transform duration-200 group-hover:scale-[1.02]"
              />
            </a>
          </div>

          {/* DESKTOP LOGO */}
          <a
            href="#top"
            onClick={goHome}
            aria-label="PRIYONTOR Home"
            className="hidden lg:inline-flex shrink-0 items-center group"
          >
            <img
              src={LOGO_SRC}
              alt="PRIYONTOR — Heritage Indian Fashion"
              className="w-40 sm:h-24 lg:h-28 object-contain transition-transform duration-200 group-hover:scale-[1.02]"
            />
          </a>

          {/* DESKTOP PRIMARY NAVIGATION */}
          <nav
            aria-label="Primary Navigation"
            className="hidden lg:flex flex-1 min-w-0 items-center justify-center gap-1 xl:gap-3  ml-38"
          >
            {navItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={item.action}
                aria-current={item.active ? 'page' : undefined}
                className={`rounded-xl cursor-pointer relative px-3 xl:px-4 h-12 inline-flex items-center text-[13px] xl:text-[15px] 2xl:text-[17px] font-semibold tracking-[0.12em] xl:tracking-[0.15em] uppercase whitespace-nowrap shrink-0 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E5C37A]  ${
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
          </nav>

          {/* DESKTOP ACTIONS */}
          <div className="hidden lg:flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onOpenWishlist}
              aria-label={`Saved items (${wishlistCount})`}
              title="Wishlist - Saved Items"
              className="cursor-pointer relative w-10 h-10 flex items-center justify-center"
            >
              <Heart
                size={22}
                strokeWidth={2}
                className="text-[#4A0D1B]"
              />

              {wishlistCount > 0 && (
                <span className="absolute top-0.5 right-0.5 w-4 h-4 rounded-full bg-[#D87277] text-[8px] font-bold flex items-center justify-center">
                  {wishlistCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={onOpenBag}
              aria-label={`Shopping bag (${bagCount})`}
              title="Shopping Bag"
              className="cursor-pointer relative w-10 h-10 flex items-center justify-center"
            >
              <img
                src={BAG_ICON_SRC}
                alt=""
                className="w-7 h-7 object-contain"
              />

              {bagCount > 0 && (
                <span className="absolute top-0.5 right-0.5 w-4 h-4 rounded-full bg-[#4A0D1B] text-[#FDF3DC] text-[8px] font-bold flex items-center justify-center">
                  {bagCount}
                </span>
              )}
            </button>

            <span
              aria-hidden="true"
              className="w-px h-8 bg-[#B5832C]/50 mx-1"
            />

            {authUser ? (
              <div className="flex items-center gap-1.5">
                {isAdmin && (
                  <button
                    type="button"
                    onClick={() => window.location.assign('/admin')}
                    aria-label="Admin portal"
                    title="Admin Portal"
                    className="inline-flex items-center justify-center gap-2 h-10 px-2.5 2xl:px-3.5 border border-[#B5832C] bg-[#4A0D1B] text-[#FDF3DC] hover:bg-[#2F0710] text-[10px] font-semibold tracking-wider uppercase whitespace-nowrap rounded-lg transition-colors cursor-pointer"
                  >
                    <ShieldCheck size={16} aria-hidden="true" />
                    <span className="hidden 2xl:inline">
                      Admin Portal
                    </span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={onOpenAccount}
                  aria-label={`Open ${authUser.name} account`}
                  title={authUser.name}
                  className="inline-flex items-center gap-1.5 h-10 px-2.5 xl:px-3 rounded-full border border-[#B5832C] bg-white/90 text-[#4A0D1B] hover:bg-[#F7E8C6] text-[10px] font-semibold tracking-[0.1em] uppercase transition-colors cursor-pointer"
                >
                  <User
                    className="w-3.5 h-3.5 text-[#7D5718]"
                    aria-hidden="true"
                  />

                  <span className="hidden xl:inline max-w-[90px] truncate">
                    {authUser.name.split(' ')[0]}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={onLogout}
                  aria-label="Log out of your account"
                  title="Log out"
                  className="rounded-lg inline-flex items-center justify-center gap-1.5 h-10 px-2.5 border border-[#DFCCA6] bg-white/70 hover:border-[#4A0D1B] text-[#4A0D1B] text-[10px] font-semibold tracking-[0.1em] uppercase transition-colors whitespace-nowrap cursor-pointer"
                >
                  <LogOut
                    className="w-3.5 h-3.5"
                    aria-hidden="true"
                  />

                  <span className="hidden 2xl:inline">Log out</span>
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={onOpenLogin}
                  className="rounded-lg inline-flex items-center gap-1.5 h-10 px-3 border border-[#DFCCA6] bg-white/80 hover:border-[#4A0D1B] text-[#4A0D1B] text-[10px] font-semibold tracking-[0.12em] uppercase transition-colors whitespace-nowrap cursor-pointer"
                >
                  <LogIn
                    className="w-3.5 h-3.5"
                    aria-hidden="true"
                  />
                  <span>Sign in</span>
                </button>

                <button
                  type="button"
                  onClick={onOpenSignup}
                  className="rounded-lg inline-flex items-center h-10 px-3 border border-[#B5832C] bg-[#F7E8C6] hover:bg-[#EBD8AC] text-[#4A0D1B] text-[10px] font-semibold tracking-[0.12em] uppercase transition-colors whitespace-nowrap cursor-pointer"
                >
                  Sign up
                </button>
              </div>
            )}
          </div>

          {/* MOBILE RIGHT CONTROLS */}
          <div className="flex items-center gap-1 lg:hidden">
            <button
              type="button"
              onClick={authUser ? onOpenAccount : onOpenLogin}
              aria-label={
                authUser
                  ? `Account (${authUser.name})`
                  : 'Sign in or sign up'
              }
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
                src={BAG_ICON_SRC}
                alt=""
                className="w-6 h-6 object-contain"
              />

              {bagCount > 0 && (
                <span className="absolute top-1.5 right-1 w-3.5 h-3.5 rounded-full bg-[#4A0D1B] text-[#FDF3DC] text-[8px] font-bold flex items-center justify-center">
                  {bagCount}
                </span>
              )}
            </button>
          </div>
        </div>

        {/* SECONDARY WARDROBE NAVIGATION - DESKTOP */}
        <div className="hidden lg:block relative bg-[#4A0D1B] border-t border-[#B5832C]/40 border-b border-[#B5832C]/50">
          <nav
            aria-label="Shop by wardrobe"
            className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8"
          >
            <div className="flex items-center justify-center gap-12 xl:gap-20 min-h-[56px]">

              {/* WOMEN'S - HER WARDROBE */}
              <div
                className="relative"
                onMouseEnter={() => setActiveWardrobeMenu('women')}
                onMouseLeave={() => setActiveWardrobeMenu(null)}
                onBlur={(event) => {
                  if (
                    !event.currentTarget.contains(
                      event.relatedTarget as Node
                    )
                  ) {
                    setActiveWardrobeMenu(null);
                  }
                }}
              >
                <button
                  type="button"
                  onClick={() =>
                    setActiveWardrobeMenu((current) =>
                      current === 'women' ? null : 'women'
                    )
                  }
                  aria-expanded={activeWardrobeMenu === 'women'}
                  aria-haspopup="true"
                  className={wardrobeButtonClass}
                >
                  <span className="text-[11px] text-white font-bold tracking-[0.18em]">
                    WOMEN'S
                  </span>

                  <span className="flex items-center gap-1 text-[9px] tracking-[0.16em] text-[#8B682D]">
                    HER WARDROBE
                    <ChevronDown
                      className={`w-3 h-3 transition-transform ${
                        activeWardrobeMenu === 'women'
                          ? 'rotate-180'
                          : ''
                      }`}
                    />
                  </span>
                </button>

                {/* WOMEN'S DROPDOWN */}
                {activeWardrobeMenu === 'women' && (
                  <div className="absolute top-full left-1/2 -translate-x-1/2 w-60 bg-[#FDF3DC] border border-[#B5832C]/60 shadow-[0_12px_30px_rgba(47,7,16,0.18)] z-50 py-2 normal-case">
                    <div className="px-5 py-3 border-b border-[#B5832C]/30">
                      <p className="font-serif text-lg tracking-wide text-[#4A0D1B]">
                        Her Wardrobe
                      </p>
                      <p className="text-[9px] tracking-[0.16em] text-[#9B752D] uppercase mt-1">
                        Explore the Collection
                      </p>
                    </div>

                    {WOMEN_CATEGORIES.map((item) => (
                      <button
                        key={item.value}
                        type="button"
                        onClick={() =>
                          navigateToWardrobe(item.value)
                        }
                        className="group w-full flex items-center justify-between text-left px-5 py-3.5 text-[11px] tracking-[0.16em] font-semibold text-[#4A0D1B] hover:bg-[#4A0D1B] hover:text-[#FDF3DC] transition-colors"
                      >
                        <span>{item.label}</span>

                        <ChevronRight className="w-3.5 h-3.5 text-[#B5832C] group-hover:text-[#E5C37A] transition-colors" />
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* MEN'S - HIS WARDROBE */}
              <button
                type="button"
                onClick={() => navigateToWardrobe('men')}
                className={wardrobeButtonClass}
              >
                <span className="text-[11px] text-white font-bold tracking-[0.18em]">
                  MEN'S
                </span>

                <span className="text-[9px] tracking-[0.16em] text-[#8B682D]">
                  HIS WARDROBE
                </span>
              </button>

              {/* KIDS - LITTLE WARDROBE */}
              <button
                type="button"
                onClick={() => navigateToWardrobe('kids')}
                className={wardrobeButtonClass}
              >
                <span className="text-[11px] text-white font-bold tracking-[0.18em]">
                  KID'S
                </span>

                <span className="text-[9px] tracking-[0.16em] text-[#8B682D]">
                  LITTLE WARDROBE
                </span>
              </button>

              {/* BLOUSE - BLOUSE STUDIO */}
              <button
                type="button"
                onClick={() => navigateToWardrobe('blouses')}
                className={wardrobeButtonClass}
              >
                <span className="text-[11px] text-white font-bold tracking-[0.18em]">
                  BLOUSE
                </span>

                <span className="text-[9px] tracking-[0.16em] text-[#8B682D]">
                  BLOUSE STUDIO
                </span>
              </button>

            </div>
          </nav>
        </div>

        {/* MOBILE SLIDE-DOWN MENU */}
        {mobileMenuOpen && (
          <div
            id="mobile-navigation-drawer"
            className="lg:hidden bg-[#2F0710] border-t border-[#B5832C]/50 px-4 py-4 space-y-2 shadow-xl"
          >
            {/* PRIMARY MOBILE NAVIGATION */}
            <nav
              aria-label="Mobile Navigation"
              className="flex flex-col"
            >
              {navItems.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    item.action();
                    setMobileMenuOpen(false);
                    setActiveWardrobeMenu(null);
                  }}
                  className={`text-left py-3.5 px-3 border-b border-[#4A0D1B] text-xs font-semibold tracking-[0.16em] uppercase min-h-[44px] flex items-center justify-between ${
                    item.active
                      ? 'text-[#E5C37A] bg-[#4A0D1B]/60'
                      : 'text-[#FDF3DC]'
                  }`}
                >
                  <span>{item.label}</span>

                  {item.active && (
                    <span className="text-[9px] text-[#E5C37A]">
                      ✦ ACTIVE
                    </span>
                  )}
                </button>
              ))}
            </nav>

            {/* MOBILE WARDROBE NAVIGATION */}
            <div className="border-t border-[#B5832C]/50 pt-4 mt-3">
              <p className="text-[9px] tracking-[0.2em] text-[#E5C37A] px-3 mb-3">
                SHOP BY WARDROBE
              </p>

              <div className="space-y-1">

                {/* WOMEN'S MOBILE DROPDOWN */}
                <div>
                  <button
                    type="button"
                    onClick={() =>
                      setActiveWardrobeMenu((current) =>
                        current === 'women' ? null : 'women'
                      )
                    }
                    aria-expanded={activeWardrobeMenu === 'women'}
                    className="w-full flex items-center justify-between px-3 py-3 text-[#FDF3DC] text-xs tracking-[0.14em] hover:bg-[#4A0D1B] transition-colors"
                  >
                    <span>WOMEN'S — HER WARDROBE</span>

                    <ChevronDown
                      className={`w-4 h-4 text-[#E5C37A] transition-transform ${
                        activeWardrobeMenu === 'women'
                          ? 'rotate-180'
                          : ''
                      }`}
                    />
                  </button>

                  {activeWardrobeMenu === 'women' && (
                    <div className="ml-4 border-l border-[#B5832C]/50 bg-[#4A0D1B]/30">
                      {WOMEN_CATEGORIES.map((item) => (
                        <button
                          key={item.value}
                          type="button"
                          onClick={() =>
                            navigateToWardrobe(item.value)
                          }
                          className="block w-full text-left px-5 py-3 text-[10px] tracking-[0.16em] text-[#E5C37A] hover:text-white hover:bg-[#4A0D1B] transition-colors"
                        >
                          {item.label}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {/* MEN'S */}
                <button
                  type="button"
                  onClick={() => navigateToWardrobe('men')}
                  className="block w-full text-left px-3 py-3 text-[#FDF3DC] text-xs tracking-[0.14em] hover:bg-[#4A0D1B] transition-colors"
                >
                  MEN'S — HIS WARDROBE
                </button>

                {/* KIDS */}
                <button
                  type="button"
                  onClick={() => navigateToWardrobe('kids')}
                  className="block w-full text-left px-3 py-3 text-[#FDF3DC] text-xs tracking-[0.14em] hover:bg-[#4A0D1B] transition-colors"
                >
                  KID'S — LITTLE WARDROBE
                </button>

                {/* BLOUSE */}
                <button
                  type="button"
                  onClick={() => navigateToWardrobe('blouses')}
                  className="block w-full text-left px-3 py-3 text-[#FDF3DC] text-xs tracking-[0.14em] hover:bg-[#4A0D1B] transition-colors"
                >
                  BLOUSE — BLOUSE STUDIO
                </button>
              </div>
            </div>

            {/* MOBILE ACCOUNT / AUTH ROW */}
            <div className="pt-3 pb-1 border-t border-[#B5832C]/40 mt-3">
              {authUser ? (
                <div className="flex flex-wrap items-center justify-between gap-2 py-2">

                  {isAdmin && (
                    <button
                      type="button"
                      onClick={() => {
                        window.location.assign('/admin');
                        setMobileMenuOpen(false);
                      }}
                      className="w-full flex items-center gap-2 px-3 py-3 mt-2 border border-[#B5832C] bg-[#4A0D1B] text-[#FDF3DC] text-xs font-semibold tracking-widest"
                    >
                      <ShieldCheck
                        size={16}
                        aria-hidden="true"
                      />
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

                    <span className="font-semibold">
                      {authUser.name}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      onLogout();
                      setMobileMenuOpen(false);
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-2 border border-[#B5832C] text-[#E5C37A] text-[10px] font-semibold tracking-[0.14em] uppercase min-h-[40px]"
                  >
                    <LogOut
                      className="w-3.5 h-3.5"
                      aria-hidden="true"
                    />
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
