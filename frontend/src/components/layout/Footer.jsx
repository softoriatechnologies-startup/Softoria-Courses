import React from 'react';
import { Link } from 'react-router-dom';
import BrandLogo from '../ui/BrandLogo';

export default function Footer() {
  const scrollToTop = () => {
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
  };

  return (
    <footer className="border-t border-brand-border bg-brand-surface text-brand-muted">
      <div className="mx-auto grid max-w-7xl grid-cols-2 gap-x-6 gap-y-10 px-4 py-12 lg:grid-cols-4 sm:px-6 lg:px-8">
        <div className="col-span-2 lg:col-span-1 space-y-3">
          <BrandLogo className="h-9 w-9 sm:h-10 sm:w-10" />
          <p className="text-xs leading-relaxed max-w-sm">
            Practical, beginner-friendly programming courses in downloadable PDF format—built to help you learn at your own pace.
          </p>
        </div>

        <div className="col-span-1">
          <h3 className="mb-3 text-sm font-semibold text-brand-text">Quick Links</h3>
          <ul className="space-y-2 text-xs">
            <li><Link to="/" onClick={scrollToTop} className="inline-block py-0.5 hover:text-brand-gold transition-colors">Home</Link></li>
            <li><Link to="/courses" onClick={scrollToTop} className="inline-block py-0.5 hover:text-brand-gold transition-colors">Explore Courses</Link></li>
            <li><Link to="/about" onClick={scrollToTop} className="inline-block py-0.5 hover:text-brand-gold transition-colors">About Us</Link></li>
            <li><Link to="/contact" onClick={scrollToTop} className="inline-block py-0.5 hover:text-brand-gold transition-colors">Contact</Link></li>
            <li><Link to="/faq" onClick={scrollToTop} className="inline-block py-0.5 hover:text-brand-gold transition-colors">FAQ</Link></li>
          </ul>
        </div>

        <div className="col-span-1">
          <h3 className="mb-3 text-sm font-semibold text-brand-text">Categories</h3>
          <ul className="space-y-2 text-xs">
            <li><Link to="/courses?category=html" className="inline-block py-0.5 hover:text-brand-gold transition-colors">HTML</Link></li>
            <li><Link to="/courses?category=css" className="inline-block py-0.5 hover:text-brand-gold transition-colors">CSS</Link></li>
            <li><Link to="/courses?category=javascript" className="inline-block py-0.5 hover:text-brand-gold transition-colors">JavaScript</Link></li>
            <li><Link to="/courses?category=reactjs" className="inline-block py-0.5 hover:text-brand-gold transition-colors">React.js</Link></li>
            <li><Link to="/courses?category=nodejs" className="inline-block py-0.5 hover:text-brand-gold transition-colors">Node.js</Link></li>
          </ul>
        </div>

        <div className="col-span-2 lg:col-span-1">
          <h3 className="mb-3 text-sm font-semibold text-brand-text">Legal &amp; Policies</h3>
          <ul className="grid grid-cols-2 gap-2 text-xs lg:grid-cols-1">
            <li><Link to="/privacy-policy" className="inline-block py-0.5 hover:text-brand-gold transition-colors">Privacy Policy</Link></li>
            <li><Link to="/terms-and-conditions" className="inline-block py-0.5 hover:text-brand-gold transition-colors">Terms &amp; Conditions</Link></li>
            <li><Link to="/refund-policy" className="inline-block py-0.5 hover:text-brand-gold transition-colors">Refund Policy</Link></li>
            <li><Link to="/digital-delivery-policy" className="inline-block py-0.5 hover:text-brand-gold transition-colors">Digital Product Policy</Link></li>
          </ul>
        </div>
      </div>

      <div className="border-t border-brand-border py-4 text-center text-xs">
        &copy; {new Date().getFullYear()} Softoria Technologies. All rights reserved.
      </div>
    </footer>
  );
}
