"use client";

import Image, { type ImageProps } from "next/image";
import { useState } from "react";

type SafeImageProps = Omit<ImageProps, "onError"> & {
  fallbackLabel: string;
  fallbackMonogram?: string;
};

export function SafeImage({
  fallbackLabel,
  fallbackMonogram = "DM",
  className,
  alt,
  ...props
}: SafeImageProps) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div
        className={`safe-image-fallback ${className ?? ""}`}
        role="img"
        aria-label={alt || fallbackLabel}
      >
        <span className="safe-image-monogram" aria-hidden="true">
          {fallbackMonogram}
        </span>
        <span className="safe-image-label">{fallbackLabel}</span>
      </div>
    );
  }

  return (
    <Image
      {...props}
      alt={alt}
      className={className}
      onError={() => setFailed(true)}
    />
  );
}
