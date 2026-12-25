import React from 'react';
import sMarkPng from '../../assets/softoria_s_mark.png';

export default function BrandLogo({ className = 'h-9 w-9 sm:h-10 sm:w-10', showText = true }) {
  return (
    <div className="inline-flex items-center gap-3 shrink-0">
      <div
        className={`overflow-hidden rounded-full border border-brand-gold/60 bg-white shadow-sm shadow-brand-gold/15 shrink-0 ${className}`}
      >
        <img
          src={sMarkPng}
          alt="Softoria Courses Logo"
          className="h-full w-full object-contain"
        />
      </div>
      {showText && (
        <div className="flex flex-col leading-none whitespace-nowrap">
          <span className="font-display text-sm sm:text-base font-bold tracking-wider text-brand-gold">
            SOFTORIA
          </span>
          <span className="text-[10px] font-medium uppercase tracking-[0.22em] text-brand-muted">
            Courses
          </span>
        </div>
      )}
    </div>
  );
}
