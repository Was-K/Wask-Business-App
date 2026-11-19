import React, { useState } from 'react';
import { Package } from 'lucide-react';

interface ProductThumbnailProps {
  src?: string | null;
  alt: string;
  sizeClass?: string;
}

export const ProductThumbnail: React.FC<ProductThumbnailProps> = ({
  src,
  alt,
  sizeClass = 'w-12 h-12',
}) => {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const showImage = Boolean(src && src.trim().length > 0 && failedSrc !== src);

  return (
    <div
      className={`${sizeClass} rounded-lg bg-slate-100 border border-slate-200 flex items-center justify-center overflow-hidden flex-shrink-0`}
    >
      {showImage ? (
        <img
          src={src!}
          alt={alt}
          loading="lazy"
          onError={() => setFailedSrc(src ?? null)}
          className="w-full h-full object-contain p-0.5"
        />
      ) : (
        <Package className="w-5 h-5 text-slate-400" aria-hidden="true" />
      )}
    </div>
  );
};
