import React, { useState } from 'react';
import { Camera } from 'lucide-react';

interface SafeImageProps {
  src?: string | null;
  alt: string;
  className?: string;
  fallbackLabel?: string;
}

export const SafeImage: React.FC<SafeImageProps> = ({
  src,
  alt,
  className = 'w-full h-full object-cover',
  fallbackLabel,
}) => {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className="w-full h-full flex flex-col items-center justify-center bg-[#F3F7FA] text-[#364A5F]/70 p-4 text-center"
        role="img"
        aria-label={alt}
      >
        <Camera className="w-8 h-8 mb-2 text-[#0A91B1]/75" strokeWidth={1.5} />
        <span className="text-xs font-medium text-[#364A5F]/85 line-clamp-2 max-w-[160px]">
          {fallbackLabel || alt}
        </span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
      loading="lazy"
    />
  );
};
