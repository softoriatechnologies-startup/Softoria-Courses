import React, { useState, useEffect } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { Menu, X, Search, ShoppingCart, User, ChevronDown, LayoutDashboard, LogOut, Shield } from 'lucide-react';
import BrandLogo from '../ui/BrandLogo';
import Button from '../ui/Button';
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
} from '../ui/dropdown-menu';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';

export default function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const { user, logout } = useAuth();
  const { itemCount } = useCart();
  const navigate = useNavigate();
  const location = useLocation();
  const isExploreCoursesActive = location.pathname.startsWith('/courses');

  useEffect(() => {
    const onScroll = () => setIsScrolled(window.scrollY > 15);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname, location.search]);

  const handleSearch = (e) => {
    e.preventDefault();
    const q = searchQuery.trim();
    navigate(q ? `/courses?search=${encodeURIComponent(q)}` : '/courses');
    setMobileOpen(false);
  };

  const linkStyle = (active) =>
    `px-3.5 py-1.5 rounded-full text-sm font-medium whitespace-nowrap transition-all duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold ${
      active
        ? 'bg-brand-gold text-brand-bg font-semibold shadow-xs'
        : 'text-brand-text hover:text-brand-gold hover:bg-brand-bg/60'
    }`;

  const navLinkClass = ({ isActive }) => linkStyle(isActive);

  return (
    <header className="fixed top-3 sm:top-4 left-0 right-0 z-40 px-3 sm:px-6 pointer-events-none">
      <div
        className={`pointer-events-auto mx-auto flex max-w-7xl items-center justify-between gap-3 rounded-2xl lg:rounded-full border px-4 sm:px-6 transition-all duration-300 ${
          isScrolled
            ? 'border-brand-border bg-brand-surface/95 py-2 shadow-xl shadow-black/40 backdrop-blur-xl'
            : 'border-brand-border/80 bg-brand-surface/85 py-2.5 shadow-lg shadow-black/30 backdrop-blur-lg'
        }`}
      >
        <Link to="/" aria-label="Softoria Courses Home" className="shrink-0 rounded-full focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold">
          <BrandLogo className="h-9 w-9 sm:h-10 sm:w-10" />
        </Link>

        <nav
          className="hidden items-center gap-1 rounded-full border border-brand-border/70 bg-brand-bg/70 p-1 lg:flex shrink-0"
          aria-label="Main Navigation"
        >
          <NavLink to="/" end className={navLinkClass}>Home</NavLink>
          <Link to="/courses" className={linkStyle(isExploreCoursesActive)}>Explore Courses</Link>
          <NavLink to="/about" className={navLinkClass}>About</NavLink>
          <NavLink to="/faq" className={navLinkClass}>FAQ</NavLink>
          <NavLink to="/contact" className={navLinkClass}>Contact</NavLink>
        </nav>

        <div className="hidden items-center gap-2.5 md:flex shrink-0">
          <form onSubmit={handleSearch} className="relative">
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search courses..."
              aria-label="Search courses"
              className="w-44 xl:w-52 rounded-full border border-brand-border bg-brand-bg/90 py-1.5 pl-3.5 pr-8 text-xs text-brand-text placeholder:text-brand-muted focus:border-brand-gold focus:outline-none transition-colors"
            />
            <button
              type="submit"
              aria-label="Submit search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-brand-muted hover:text-brand-gold transition-colors"
            >
              <Search className="h-3.5 w-3.5" />
            </button>
          </form>

          <Link
            to="/cart"
            aria-label="Shopping Cart"
            className="relative rounded-full border border-brand-border bg-brand-bg/90 p-2 text-brand-text hover:border-brand-gold hover:text-brand-gold transition-colors"
          >
            <ShoppingCart className="h-4 w-4" />
            {itemCount > 0 && (
              <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-brand-gold px-1 text-[10px] font-bold text-brand-bg">
                {itemCount}
              </span>
            )}
          </Link>

          {user ? (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="primary" size="sm" className="gap-1.5">
                  <User className="h-3.5 w-3.5" />
                  <span className="max-w-[110px] truncate">{user.name || (user.role === 'admin' ? 'Admin' : 'Account')}</span>
                  <ChevronDown className="h-3.5 w-3.5 opacity-80" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <div className="px-3 py-2">
                  <p className="truncate text-sm font-semibold text-brand-text">{user.name}</p>
                  <p className="truncate text-xs text-brand-muted">{user.email}</p>
                </div>
                <DropdownMenuSeparator />
                {user.role === 'admin' ? (
                  <DropdownMenuItem onSelect={() => navigate('/admin/dashboard')}>
                    <Shield className="h-4 w-4 text-brand-gold" />
                    Admin Panel
                  </DropdownMenuItem>
                ) : (
                  <DropdownMenuItem onSelect={() => navigate('/dashboard')}>
                    <LayoutDashboard className="h-4 w-4 text-brand-gold" />
                    Dashboard
                  </DropdownMenuItem>
                )}
                <DropdownMenuItem onSelect={() => navigate('/cart')}>
                  <ShoppingCart className="h-4 w-4 text-brand-gold" />
                  Shopping Cart
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onSelect={async () => {
                    await logout();
                    navigate('/');
                  }}
                  className="text-red-400 focus:bg-red-500/10 focus:text-red-400"
                >
                  <LogOut className="h-4 w-4" />
                  Logout
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : (
            <div className="flex items-center gap-2">
              <Link to="/login">
                <Button variant="ghost" size="sm">
                  Login
                </Button>
              </Link>
              <Link to="/register">
                <Button variant="primary" size="sm">
                  Register
                </Button>
              </Link>
            </div>
          )}
        </div>

        <div className="flex items-center gap-2 lg:hidden shrink-0">
          <Link
            to="/cart"
            aria-label="Shopping Cart"
            className="relative rounded-full border border-brand-border bg-brand-bg/90 p-2 text-brand-text hover:border-brand-gold md:hidden"
          >
            <ShoppingCart className="h-4 w-4" />
            {itemCount > 0 && (
              <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-brand-gold px-1 text-[10px] font-bold text-brand-bg">
                {itemCount}
              </span>
            )}
          </Link>
          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label="Toggle Menu"
            aria-expanded={mobileOpen}
            className="rounded-full border border-brand-border bg-brand-bg/90 p-2 text-brand-text hover:border-brand-gold transition-colors"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="pointer-events-auto mx-auto mt-2 max-w-7xl rounded-2xl border border-brand-border bg-brand-surface/95 p-4 shadow-2xl backdrop-blur-xl lg:hidden animate-fade-up">
          <form onSubmit={handleSearch} className="mb-4 flex gap-2">
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search courses..."
              aria-label="Search courses"
              className="w-full rounded-full border border-brand-border bg-brand-bg px-4 py-2 text-sm text-brand-text placeholder:text-brand-muted focus:border-brand-gold focus:outline-none"
            />
            <Button type="submit" size="icon" aria-label="Submit search">
              <Search className="h-4 w-4" />
            </Button>
          </form>
          <div className="flex flex-col gap-1.5">
            <NavLink to="/" end onClick={() => setMobileOpen(false)} className={navLinkClass}>Home</NavLink>
            <Link to="/courses" onClick={() => setMobileOpen(false)} className={linkStyle(isExploreCoursesActive)}>Explore Courses</Link>
            <NavLink to="/about" onClick={() => setMobileOpen(false)} className={navLinkClass}>About</NavLink>
            <NavLink to="/faq" onClick={() => setMobileOpen(false)} className={navLinkClass}>FAQ</NavLink>
            <NavLink to="/contact" onClick={() => setMobileOpen(false)} className={navLinkClass}>Contact</NavLink>
          </div>
          {!user && (
            <div className="mt-4 grid grid-cols-2 gap-2.5 border-t border-brand-border pt-4 md:hidden">
              <Link to="/login" onClick={() => setMobileOpen(false)}>
                <Button variant="secondary" size="sm" className="w-full">Login</Button>
              </Link>
              <Link to="/register" onClick={() => setMobileOpen(false)}>
                <Button variant="primary" size="sm" className="w-full">Register</Button>
              </Link>
            </div>
          )}
          {user && (
            <div className="mt-4 flex items-center justify-between gap-2 border-t border-brand-border pt-4 md:hidden">
              <Link
                to={user.role === 'admin' ? '/admin/dashboard' : '/dashboard'}
                onClick={() => setMobileOpen(false)}
                className="flex-1"
              >
                <Button variant="primary" size="sm" className="w-full">
                  {user.role === 'admin' ? 'Admin Panel' : 'Dashboard'}
                </Button>
              </Link>
              <Button
                variant="secondary"
                size="sm"
                onClick={async () => {
                  await logout();
                  setMobileOpen(false);
                  navigate('/');
                }}
              >
                Logout
              </Button>
            </div>
          )}
        </div>
      )}
    </header>
  );
}
