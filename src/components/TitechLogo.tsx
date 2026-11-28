import React from 'react';

interface TitechLogoProps {
  variant?: 'light' | 'dark';
  size?: 'sm' | 'md' | 'lg';
}

export const TitechLogo: React.FC<TitechLogoProps> = ({
  variant = 'dark',
  size = 'md',
}) => {
  const heightClass =
    size === 'sm' ? 'h-8' : size === 'lg' ? 'h-12' : 'h-10';

  const img = (
    <img
      src="/assets/aistudio/TOUBA_INNOVATION_TECH_LOGO_7d093fb6.png"
      alt="TiTech — Touba Innovation"
      className={`${heightClass} w-auto object-contain select-none`}
    />
  );

  if (variant === 'light') {
    return (
      <span className="inline-flex items-center shrink-0 bg-white px-3 py-1.5 rounded-xl shadow-sm">
        {img}
      </span>
    );
  }

  return (
    <span className="inline-flex items-center shrink-0">
      {img}
    </span>
  );
};
