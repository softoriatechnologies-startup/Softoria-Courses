import React, { useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { Menu, X, Search, ShoppingCart, User } from 'lucide-react';
import BrandLogo from '../ui/BrandLogo';
import Button from '../ui/Button';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';

export default function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const { user } = useAuth();
  const { itemCount } = useCart();
  const navigate = useNavigate();
  const location = useLocation();
  const isCategoriesView =
    location.pathname === '/courses' &&
    new URLSearchParams(location.search).get('view') === 'categories';
  const isExploreCoursesActive =
    location.pathname.startsWith('/courses') && !isCategoriesView;

  const handleSearch = (e) => {
    e.preventDefault();
    const q = searchQuery.trim();
    navigate(q ? `/courses?search=${encodeURIComponent(q)}` : '/courses');
    setMobileOpen(false);
  };

  const linkStyle = (active) =>
    `text-sm font-medium transition-colors ${
      active ? 'text-brand-gold' : 'text-brand-text hover:text-brand-gold'
    }`;

  const navLinkClass = ({ isActive }) => linkStyle(isActive);

  return (
    <header className="sticky top-0 z-40 border-b border-brand-border bg-brand-bg/95 backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:px-8">
        <Link to="/" aria-label="Softoria Courses Home">
          <BrandLogo className="h-9 w-auto" />
        </Link>

        <nav className="hidden items-center gap-6 lg:flex" aria-label="Main Navigation">
          <NavLink to="/" end className={navLinkClass}>Home</NavLink>
          <Link to="/courses" className={linkStyle(isExploreCoursesActive)}>Explore Courses</Link>
          <Link to="/courses?view=categories" className={linkStyle(isCategoriesView)}>Categories</Link>
          <NavLink to="/about" className={navLinkClass}>About</NavLink>
          <NavLink to="/contact" className={navLinkClass}>Contact</NavLink>
        </nav>

        <div className="hidden items-center gap-3 md:flex">
          <form onSubmit={handleSearch} className="relative">
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search courses..."
              aria-label="Search courses"
              className="w-48 rounded-lg border border-brand-border bg-brand-surface py-1.5 pl-3 pr-8 text-xs text-brand-text placeholder:text-brand-muted focus:border-brand-gold focus:outline-none"
            />
            <button
              type="submit"
              aria-label="Submit search"
              className="absolute right-2 top-1/2 -translate-y-1/2 text-brand-muted hover:text-brand-gold"
            >
              <Search className="h-3.5 w-3.5" />
            </button>
          </form>

          <Link
            to="/cart"
            aria-label="Shopping Cart"
            className="relative rounded-lg border border-brand-border bg-brand-surface p-2 text-brand-text hover:border-brand-gold"
          >
            <ShoppingCart className="h-4 w-4" />
            {itemCount > 0 && (
              <span className="absolute -right-1.5 -top-1.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-brand-gold px-1 text-[10px] font-bold text-brand-bg">
                {itemCount}
              </span>
            )}
          </Link>

          {user ? (
            <Link to={user.role === 'admin' ? '/admin/dashboard' : '/dashboard'}>
              <Button variant="primary" className="px-4 py-1.5 text-xs">
                <User className="h-3.5 w-3.5" /> {user.role === 'admin' ? 'Admin Panel' : 'Dashboard'}
              </Button>
            </Link>
          ) : (
            <div className="flex items-center gap-2">
              <Link to="/login">
                <Button variant="ghost" className="px-3 py-1.5 text-xs">
                  Login
                </Button>
              </Link>
              <Link to="/register">
                <Button variant="primary" className="px-4 py-1.5 text-xs">
                  Register
                </Button>
              </Link>
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={() => setMobileOpen((v) => !v)}
          aria-label="Toggle Menu"
          className="rounded-lg border border-brand-border p-2 text-brand-text lg:hidden"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {mobileOpen && (
        <div className="border-t border-brand-border bg-brand-surface px-4 py-4 lg:hidden">
          <form onSubmit={handleSearch} className="mb-4 flex gap-2">
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search courses..."
              className="w-full rounded-lg border border-brand-border bg-brand-bg px-3 py-2 text-sm text-brand-text"
            />
            <Button type="submit" className="px-3 py-2">
              <Search className="h-4 w-4" />
            </Button>
          </form>
          <div className="flex flex-col gap-3">
            <NavLink to="/" end onClick={() => setMobileOpen(false)} className={navLinkClass}>Home</NavLink>
            <Link to="/courses" onClick={() => setMobileOpen(false)} className={linkStyle(isExploreCoursesActive)}>Explore Courses</Link>
            <NavLink to="/about" onClick={() => setMobileOpen(false)} className={navLinkClass}>About</NavLink>
            <NavLink to="/contact" onClick={() => setMobileOpen(false)} className={navLinkClass}>Contact</NavLink>
            <NavLink to="/faq" onClick={() => setMobileOpen(false)} className={navLinkClass}>FAQ</NavLink>
          </div>
        </div>
      )}
    </header>
  );
}
