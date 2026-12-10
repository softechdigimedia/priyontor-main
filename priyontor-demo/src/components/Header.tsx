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

const LOGO_SRC = '/assets/aistudio/Priyontor_Heritage_Gold_Logo_e65bd3b8.png';
const BAG_ICON_SRC = '/Organic Leaf Shopping Bag Logo.png';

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
          (data || []).some((item) => ['admin', 'manager'].includes(item.role))
      );
    };

    checkAdminRole();

    return () => {
      active = false;
    };
  }, [authUser?.id]);

  const goHome = (e: React.MouseEvent) => {
    e.preventDefault();
    onNavigate('home');
    setMobileMenuOpen(false);
  };

  return (
    <>
      <div className="site-header-shell">
        {/* Deep Wine Announcement Strip */}
        <div className="relative bg-[#4A0D1B] text-[#FDF3DC] px-4 py-2 border-b border-[#B5832C]/60">
          <div className="text-center">
            <p className="text-[10px] sm:text-[11px] font-semibold tracking-[0.18em] uppercase truncate">
              REDEFINING INDIAN HERITAGE &amp; CULTURE TO THE WORLD
              &nbsp;✦&nbsp; Through Fashion
            </p>
            <p className="text-[10px] sm:text-[11px] font-semibold tracking-[0.18em] uppercase truncate">
              USE CODE PRIYO5 FOR 5% OFF ON 1ST ORDER
            </p>
          </div>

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
      </div>

      {/* Sticky Navigation Bar */}
      <header className="sticky top-0 z-40 bg-[#F7E8C6] border-t-2 border-b-2 border-[#B5832C] shadow-[0_8px_24px_rgba(47,7,16,0.28)] dark-surface font-semibold text-[12px] xl:text-[13px] tracking-[0.14em] uppercase">
        <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 h-24 flex items-center justify-between gap-4">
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

          {/* Desktop Logo */}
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

          {/* Desktop Nav Links */}
          <nav
            aria-label="Primary Navigation"
            className="hidden lg:flex flex-1 min-w-0 items-center justify-center gap-1 xl:gap-3"
          >
            {navItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={item.action}
                aria-current={item.active ? 'page' : undefined}
                className={`rounded-xl cursor-pointer relative px-3 xl:px-4 h-12 inline-flex items-center text-[13px] xl:text-[15px] 2xl:text-[17px] font-semibold tracking-[0.12em] xl:tracking-[0.15em] uppercase whitespace-nowrap shrink-0 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E5C37A] ${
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

          {/* Desktop Actions (never shrink, never overlap nav) */}
          <div className="hidden lg:flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onOpenWishlist}
              aria-label={`Saved items (${wishlistCount})`}
              title="Wishlist - Saved Items"
              className="cursor-pointer relative w-10 h-10 flex items-center justify-center"
            >
              <Heart size={22} strokeWidth={2} className="text-[#4A0D1B]" />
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
              <img src={BAG_ICON_SRC} alt="" className="w-7 h-7 object-contain" />
              {bagCount > 0 && (
                <span className="absolute top-0.5 right-0.5 w-4 h-4 rounded-full bg-[#4A0D1B] text-[#FDF3DC] text-[8px] font-bold flex items-center justify-center">
                  {bagCount}
                </span>
              )}
            </button>

            <span aria-hidden="true" className="w-px h-8 bg-[#B5832C]/50 mx-1" />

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
                    <span className="hidden 2xl:inline">Admin Portal</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={onOpenAccount}
                  aria-label={`Open ${authUser.name} account`}
                  title={authUser.name}
                  className="inline-flex items-center gap-1.5 h-10 px-2.5 xl:px-3 rounded-full border border-[#B5832C] bg-white/90 text-[#4A0D1B] hover:bg-[#F7E8C6] text-[10px] font-semibold tracking-[0.1em] uppercase transition-colors cursor-pointer"
                >
                  <User className="w-3.5 h-3.5 text-[#7D5718]" aria-hidden="true" />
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
                  <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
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
                  <LogIn className="w-3.5 h-3.5" aria-hidden="true" />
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

          {/* Mobile Controls Right */}
          <div className="flex items-center gap-1 lg:hidden">
            <button
              type="button"
              onClick={authUser ? onOpenAccount : onOpenLogin}
              aria-label={authUser ? `Account (${authUser.name})` : 'Sign in or sign up'}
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
              <img src={BAG_ICON_SRC} alt="" className="w-6 h-6 object-contain" />
              {bagCount > 0 && (
                <span className="absolute top-1.5 right-1 w-3.5 h-3.5 rounded-full bg-[#4A0D1B] text-[#FDF3DC] text-[8px] font-bold flex items-center justify-center">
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

            {/* Mobile Account / Auth Row */}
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
                      className="w-full flex items-center gap-2 px-3 py-3 mt-2 border border-[#B5832C] bg-[#4A0D1B] text-[#FDF3DC] text-xs font-semibold tracking-widest"
                    >
                      <ShieldCheck size={16} aria-hidden="true" />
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