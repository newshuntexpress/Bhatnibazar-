import React, { useEffect, useState } from 'react';
import { getCachedMediaUrl, isMediaRef, resolveMediaUrl } from '../lib/imageCompression';

interface SmartImageProps extends Omit<React.ImgHTMLAttributes<HTMLImageElement>, 'src'> {
  src?: string | null;
  fallback?: React.ReactNode;
  loadingFallback?: React.ReactNode;
}

export function SmartImage({
  src,
  fallback = null,
  loadingFallback = null,
  alt = '',
  className = '',
  ...rest
}: SmartImageProps) {
  const needsLookup = isMediaRef(src);
  const [resolved, setResolved] = useState<string>(() => getCachedMediaUrl(src));
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
    if (!src) {
      setResolved('');
      return;
    }
    if (!isMediaRef(src)) {
      setResolved(src);
      return;
    }

    const cached = getCachedMediaUrl(src);
    if (cached) {
      setResolved(cached);
      return;
    }

    let active = true;
    resolveMediaUrl(src).then((url) => {
      if (!active) return;
      if (url) {
        setResolved(url);
      } else {
        setFailed(true);
      }
    });
    return () => {
      active = false;
    };
  }, [src]);

  if (!src || failed) {
    return <>{fallback}</>;
  }

  if (needsLookup && !resolved) {
    if (loadingFallback) return <>{loadingFallback}</>;
    return <div className={`bg-[#E7EFE9] animate-pulse ${className}`} aria-label={alt} />;
  }

  return (
    <img
      src={resolved}
      alt={alt}
      className={className}
      onError={() => setFailed(true)}
      {...rest}
    />
  );
}
