import React from 'react';
import type { ReliabilityTierId } from '../utils/tiers';

interface TierIconProps {
  tierId: ReliabilityTierId;
  className?: string;
}

/**
 * Emblemas vectoriales propios y ANIMADOS para cada rango de PachangAPP:
 * spark (Chispa) -> ember (Brasa) -> fire (Fuego) -> purple_fire -> blue_fire -> cosmic -> lightning
 */
export const TierIcon: React.FC<TierIconProps> = ({ tierId, className = 'w-3.5 h-3.5' }) => {
  if (tierId === 'lightning') {
    return (
      <svg viewBox="0 0 24 24" className={`${className} shrink-0 animate-icon-bolt`} fill="none" xmlns="http://www.w3.org/2000/svg">
        <path d="M4 9.5L6.8 11L4.6 12.6" stroke="#38bdf8" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M20 11.2L17.2 12.7L19.4 14.3" stroke="#38bdf8" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
        <path
          d="M13.6 2.5L6.2 13.1H11.4L9.8 21.5L17.8 10.6H12.5L13.6 2.5Z"
          fill="#fde047"
          stroke="#ffffff"
          strokeWidth="1.15"
          strokeLinejoin="round"
        />
        <path d="M12.6 5.2L8.6 11.8H11.8L12.6 5.2Z" fill="#ffffff" opacity="0.88" />
      </svg>
    );
  }

  if (tierId === 'cosmic') {
    return (
      <svg viewBox="0 0 24 24" className={`${className} shrink-0 animate-icon-cosmic`} fill="none" xmlns="http://www.w3.org/2000/svg">
        <ellipse
          cx="12"
          cy="12.5"
          rx="10"
          ry="3.6"
          transform="rotate(-24 12 12.5)"
          stroke="#38bdf8"
          strokeWidth="1.6"
        />
        <circle cx="12" cy="12" r="5.2" fill="#c084fc" stroke="#f5d0fe" strokeWidth="1" />
        <circle cx="10.4" cy="10.4" r="1.6" fill="#ffffff" opacity="0.65" />
        <path d="M18.8 3.5L19.3 5L20.8 5.5L19.3 6L18.8 7.5L18.3 6L16.8 5.5L18.3 5Z" fill="#ffffff" />
      </svg>
    );
  }

  if (tierId === 'blue_fire') {
    return (
      <svg viewBox="0 0 24 24" className={`${className} shrink-0 animate-flame-flicker`} fill="none" xmlns="http://www.w3.org/2000/svg">
        <path
          d="M12.4 2.4C12.4 2.4 17.6 6.8 17.6 12.4C17.6 16.5 15.1 20.6 12 20.6C8.6 20.6 6.4 17.7 6.4 13.7C6.4 10.7 8 8.3 9.2 7.1C9.1 8.8 10 9.8 10.6 10.2C10.3 7.5 11.2 4.6 12.4 2.4Z"
          fill="#0ea5e9"
          stroke="#bae6fd"
          strokeWidth="1.15"
          strokeLinejoin="round"
        />
        <path
          d="M12.2 10.5C12.2 10.5 14.8 12.8 14.8 15.5C14.8 17.5 13.5 19.2 12 19.2C10.4 19.2 9.4 17.8 9.4 16C9.4 14.1 10.8 12.3 12.2 10.5Z"
          fill="#e0f2fe"
        />
      </svg>
    );
  }

  if (tierId === 'purple_fire') {
    return (
      <svg viewBox="0 0 24 24" className={`${className} shrink-0 animate-flame-flicker`} fill="none" xmlns="http://www.w3.org/2000/svg">
        <path
          d="M12.3 2.4C12.3 2.4 17.7 6.7 17.7 12.4C17.7 16.5 15.2 20.6 12 20.6C8.6 20.6 6.3 17.7 6.3 13.7C6.3 10.7 8 8.2 9.2 7.1C9.1 8.8 10 9.8 10.6 10.2C10.3 7.4 11.2 4.6 12.3 2.4Z"
          fill="#9333ea"
          stroke="#e879f9"
          strokeWidth="1.15"
          strokeLinejoin="round"
        />
        <path
          d="M12.1 10.6C12.1 10.6 14.7 12.8 14.7 15.5C14.7 17.5 13.4 19.2 12 19.2C10.4 19.2 9.4 17.8 9.4 16C9.4 14.1 10.7 12.3 12.1 10.6Z"
          fill="#f5d0fe"
        />
      </svg>
    );
  }

  if (tierId === 'ember') {
    return (
      <svg viewBox="0 0 24 24" className={`${className} shrink-0 animate-flame-flicker`} fill="none" xmlns="http://www.w3.org/2000/svg">
        <path
          d="M12 5.2C12 5.2 16.8 9.2 16.8 14C16.8 17.6 14.7 20.4 12 20.4C9.2 20.4 7.2 17.8 7.2 14.4C7.2 11.8 8.6 9.6 9.8 8.6C9.8 10 10.6 10.9 11.1 11.2C10.8 9 11.3 6.8 12 5.2Z"
          fill="#f97316"
          stroke="#fed7aa"
          strokeWidth="1.15"
          strokeLinejoin="round"
        />
        <circle cx="12" cy="15.8" r="2.3" fill="#fef08a" />
      </svg>
    );
  }

  if (tierId === 'spark') {
    return (
      <svg viewBox="0 0 24 24" className={`${className} shrink-0 animate-icon-spark`} fill="none" xmlns="http://www.w3.org/2000/svg">
        <path
          d="M12 3.2L14.1 9.9L20.8 12L14.1 14.1L12 20.8L9.9 14.1L3.2 12L9.9 9.9L12 3.2Z"
          fill="#fbbf24"
          stroke="#fef3c7"
          strokeWidth="1.1"
          strokeLinejoin="round"
        />
        <circle cx="12" cy="12" r="2" fill="#ffffff" />
      </svg>
    );
  }

  // fire: llama fucsia-cálida viva
  return (
    <svg viewBox="0 0 24 24" className={`${className} shrink-0 animate-flame-flicker`} fill="none" xmlns="http://www.w3.org/2000/svg">
      <path
        d="M12.2 2.6C12.2 2.6 17.5 6.9 17.5 12.5C17.5 16.6 15.1 20.6 12 20.6C8.7 20.6 6.5 17.8 6.5 13.8C6.5 10.9 8.1 8.4 9.3 7.3C9.2 9 10.1 9.9 10.7 10.3C10.4 7.6 11.2 4.8 12.2 2.6Z"
        fill="#d946ef"
        stroke="#f5d0fe"
        strokeWidth="1.15"
        strokeLinejoin="round"
      />
      <path
        d="M12.1 11C12.1 11 14.5 13 14.5 15.6C14.5 17.5 13.4 19.1 12 19.1C10.5 19.1 9.6 17.8 9.6 16.1C9.6 14.3 10.8 12.6 12.1 11Z"
        fill="#fde68a"
      />
    </svg>
  );
};
