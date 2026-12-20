import React from 'react';
import { Link } from 'react-router-dom';
import BrandLogo from '../ui/BrandLogo';

export default function Footer() {
  return (
    <footer className="border-t border-brand-border bg-brand-surface text-brand-muted">
      <div className="mx-auto grid max-w-7xl grid-cols-1 gap-8 px-4 py-12 sm:grid-cols-2 lg:grid-cols-4 sm:px-6 lg:px-8">
        <div className="space-y-3">
          <BrandLogo className="h-9 w-auto" />
          <p className="text-xs leading-relaxed">
            Practical, beginner-friendly programming courses in downloadable PDF format—built to help you learn at your own pace.
          </p>
        </div>

        <div>
          <h3 className="mb-3 text-sm font-semibold text-brand-text">Quick Links</h3>
          <ul className="space-y-2 text-xs">
            <li><Link to="/" className="hover:text-brand-gold">Home</Link></li>
            <li><Link to="/courses" className="hover:text-brand-gold">Explore Courses</Link></li>
            <li><Link to="/about" className="hover:text-brand-gold">About Us</Link></li>
            <li><Link to="/contact" className="hover:text-brand-gold">Contact</Link></li>
            <li><Link to="/faq" className="hover:text-brand-gold">FAQ</Link></li>
          </ul>
        </div>

        <div>
          <h3 className="mb-3 text-sm font-semibold text-brand-text">Categories</h3>
          <ul className="space-y-2 text-xs">
            <li><Link to="/courses?category=html" className="hover:text-brand-gold">HTML</Link></li>
            <li><Link to="/courses?category=css" className="hover:text-brand-gold">CSS</Link></li>
            <li><Link to="/courses?category=javascript" className="hover:text-brand-gold">JavaScript</Link></li>
            <li><Link to="/courses?category=reactjs" className="hover:text-brand-gold">React.js</Link></li>
            <li><Link to="/courses?category=nodejs" className="hover:text-brand-gold">Node.js</Link></li>
          </ul>
        </div>

        <div>
          <h3 className="mb-3 text-sm font-semibold text-brand-text">Legal &amp; Policies</h3>
          <ul className="space-y-2 text-xs">
            <li><Link to="/privacy-policy" className="hover:text-brand-gold">Privacy Policy</Link></li>
            <li><Link to="/terms-and-conditions" className="hover:text-brand-gold">Terms &amp; Conditions</Link></li>
            <li><Link to="/refund-policy" className="hover:text-brand-gold">Refund Policy</Link></li>
            <li><Link to="/digital-delivery-policy" className="hover:text-brand-gold">Digital Product Policy</Link></li>
          </ul>
        </div>
      </div>

      <div className="border-t border-brand-border py-4 text-center text-xs">
        &copy; {new Date().getFullYear()} Softoria Technologies. All rights reserved.
      </div>
    </footer>
  );
}
