import React from 'react';

export const SvcnLogo: React.FC<{ className?: string }> = ({ className = 'w-16 h-16' }) => (
  <img
    src="/svcn-logo.png"
    alt="Sree Venkateswara Group of Institutions - SVCN Logo"
    className={`object-contain select-none ${className}`}
  />
);
