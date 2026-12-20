import React from 'react';
import logoSvg from '../../assets/softoria_exact_logo.svg';

export default function BrandLogo({ className = 'h-9 w-auto', showText = true }) {
  return (
    <div className="inline-flex items-center gap-3">
      <img
        src={logoSvg}
        alt="Softoria Courses Logo"
        className={`${className} object-contain`}
      />
      {showText && (
        <div className="flex flex-col leading-none">
          <span className="font-display text-base font-bold tracking-wide text-brand-gold">
            SOFTORIA
          </span>
          <span className="text-[10px] font-medium uppercase tracking-widest text-brand-muted">
            Courses
          </span>
        </div>
      )}
    </div>
  );
}
