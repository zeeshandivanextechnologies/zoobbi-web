import React, { useState, useEffect } from 'react';
import { Utensils } from 'lucide-react';
import {
  getDynamicImageUrl,
  DEFAULT_HERO_IMAGE,
  DEFAULT_LOGO_IMAGE,
  isPlaceholderFoodImage,
} from '../utils/imageUtils';

interface ImageWithFallbackProps extends Omit<React.ImgHTMLAttributes<HTMLImageElement>, 'src'> {
  src?: string | null;
  fallbackType?: 'food' | 'hero' | 'logo' | 'avatar';
  category?: string;
  itemName?: string;
  iconClassName?: string;
}

export const ImageWithFallback: React.FC<ImageWithFallbackProps> = ({
  src,
  fallbackType = 'food',
  category,
  itemName,
  iconClassName,
  alt = '',
  className = '',
  ...props
}) => {
  const getDefaultFallback = (): string => {
    if (fallbackType === 'hero') return DEFAULT_HERO_IMAGE;
    if (fallbackType === 'logo') return DEFAULT_LOGO_IMAGE;
    return '';
  };

  const defaultFallback = getDefaultFallback();
  const [hasError, setHasError] = useState<boolean>(false);
  const [imgSrc, setImgSrc] = useState<string>(() => getDynamicImageUrl(src, defaultFallback));

  useEffect(() => {
    setHasError(false);
    setImgSrc(getDynamicImageUrl(src, defaultFallback));
  }, [src, defaultFallback]);

  const handleError = () => {
    if (!hasError) {
      setHasError(true);
      if (fallbackType !== 'food' && defaultFallback) {
        setImgSrc(defaultFallback);
      }
    }
  };

  const isFood = fallbackType === 'food';
  const isMissingOrPlaceholder = !src || typeof src !== 'string' || !src.trim() || isPlaceholderFoodImage(src);

  // If it's a food item and has error, is missing, or is a placeholder image: render food icon
  if (isFood && (hasError || isMissingOrPlaceholder || !imgSrc)) {
    return (
      <div
        className={`flex items-center justify-center bg-[#f4f6f8] text-[#8fa2a4] select-none overflow-hidden ${className}`}
        role="img"
        aria-label={alt || itemName || 'Food item'}
        style={props.style}
        onClick={props.onClick as any}
        id={props.id}
        title={props.title || alt || itemName}
      >
        <div className="flex items-center justify-center w-8 h-8 sm:w-9 sm:h-9 max-w-[70%] max-h-[70%] rounded-xl bg-white/80 shadow-3xs text-[#8fa2a4]">
          <Utensils className={iconClassName || "w-4 h-4 sm:w-5 sm:h-5 max-w-[65%] max-h-[65%] stroke-[1.8]"} />
        </div>
      </div>
    );
  }

  return (
    <img
      src={imgSrc || defaultFallback}
      alt={alt || itemName || ''}
      className={className}
      onError={handleError}
      referrerPolicy="no-referrer"
      {...props}
    />
  );
};

