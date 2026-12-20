import React from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  Activity,
  BookOpen,
  CreditCard,
  Download,
  FolderTree,
  LayoutDashboard,
  LogOut,
  Mail,
  ShoppingBag,
  Tag,
  Users,
} from 'lucide-react';
import BrandLogo from '../components/ui/BrandLogo';
import { useAuth } from '../context/AuthContext';

const navItems = [
  { to: '/admin/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/admin/courses', label: 'Courses', icon: BookOpen },
  { to: '/admin/categories', label: 'Categories', icon: FolderTree },
  { to: '/admin/customers', label: 'Customers', icon: Users },
  { to: '/admin/orders', label: 'Orders', icon: ShoppingBag },
  { to: '/admin/payments', label: 'Payments', icon: CreditCard },
  { to: '/admin/coupons', label: 'Coupons', icon: Tag },
  { to: '/admin/downloads', label: 'Downloads', icon: Download },
  { to: '/admin/messages', label: 'Contact Messages', icon: Mail },
  { to: '/admin/activity', label: 'Activity Logs', icon: Activity },
];

export default function AdminLayout() {
  const { logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <div className="min-h-screen bg-brand-bg text-brand-text lg:flex">
      <aside className="border-b border-brand-border bg-brand-surface lg:w-64 lg:shrink-0 lg:border-b-0 lg:border-r">
        <div className="flex items-center justify-between border-b border-brand-border px-5 py-4">
          <BrandLogo className="h-8 w-auto" />
          <span className="rounded bg-brand-gold/15 px-2 py-0.5 text-[10px] font-bold uppercase text-brand-gold">
            Admin
          </span>
        </div>

        <nav className="flex flex-wrap gap-1 p-3 lg:flex-col" aria-label="Admin Sidebar">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `flex items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium transition-colors sm:text-sm ${
                    isActive
                      ? 'bg-brand-gold text-brand-bg font-semibold'
                      : 'text-brand-text hover:bg-brand-bg'
                  }`
                }
              >
                <Icon className="h-4 w-4 shrink-0" />
                {item.label}
              </NavLink>
            );
          })}
          <button
            type="button"
            onClick={handleLogout}
            className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium text-red-400 hover:bg-brand-bg sm:text-sm"
          >
            <LogOut className="h-4 w-4 shrink-0" />
            Logout
          </button>
        </nav>
      </aside>

      <main className="flex-1 p-4 sm:p-6 lg:p-8">
        <Outlet />
      </main>
    </div>
  );
}
