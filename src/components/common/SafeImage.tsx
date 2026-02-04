import { useState, useCallback, ImgHTMLAttributes } from 'react';
import { cn } from '@/lib/utils';

interface SafeImageProps extends ImgHTMLAttributes<HTMLImageElement> {
  fallbackSrc?: string;
  fallbackElement?: React.ReactNode;
}

/**
 * SafeImage component with proper error handling and fallbacks
 * Handles CORS issues and provides graceful degradation
 */
const SafeImage = ({
  src,
  alt,
  className,
  fallbackSrc = '/placeholder.svg',
  fallbackElement,
  onError,
  onLoad,
  ...props
}: SafeImageProps) => {
  const [hasError, setHasError] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  const handleError = useCallback((e: React.SyntheticEvent<HTMLImageElement, Event>) => {
    setHasError(true);
    setIsLoading(false);
    
    // Try fallback source
    const target = e.currentTarget;
    if (target.src !== fallbackSrc && fallbackSrc) {
      target.src = fallbackSrc;
    }
    
    onError?.(e);
  }, [fallbackSrc, onError]);

  const handleLoad = useCallback((e: React.SyntheticEvent<HTMLImageElement, Event>) => {
    setIsLoading(false);
    setHasError(false);
    onLoad?.(e);
  }, [onLoad]);

  // Check if URL is external (requires CORS handling)
  const isExternalUrl = src?.startsWith('http') && !src.includes(window.location.hostname);
  
  // For data URLs or blob URLs, don't set crossOrigin
  const isDataOrBlob = src?.startsWith('data:') || src?.startsWith('blob:');

  if (hasError && fallbackElement) {
    return <>{fallbackElement}</>;
  }

  return (
    <div className={cn("relative overflow-hidden", isLoading && "animate-pulse bg-muted")}>
      <img
        src={src || fallbackSrc}
        alt={alt || 'Image'}
        className={cn(
          className,
          isLoading && "opacity-0",
          !isLoading && "opacity-100 transition-opacity duration-300"
        )}
        crossOrigin={isExternalUrl && !isDataOrBlob ? "anonymous" : undefined}
        onError={handleError}
        onLoad={handleLoad}
        loading="lazy"
        {...props}
      />
    </div>
  );
};

export default SafeImage;
