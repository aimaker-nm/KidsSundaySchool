/**
 * Loads a brand SVG from public/brand/<file> (synced from BRAND_DIR by scripts/sync-brand.ts).
 * If the file is missing or fails to load, renders an inline SVG placeholder so renders never fail on assets.
 */
import React, { useState } from "react";
import { Img, staticFile } from "remotion";

export const BrandAsset: React.FC<{
  file: string;
  fallback: React.ReactNode;
  style?: React.CSSProperties;
  alt?: string;
}> = ({ file, fallback, style, alt }) => {
  const [failed, setFailed] = useState(false);
  if (failed) return <div style={style}>{fallback}</div>;
  return (
    <Img
      src={staticFile(`brand/${file}`)}
      alt={alt ?? file}
      style={style}
      onError={() => setFailed(true)}
      pauseWhenLoading={false}
    />
  );
};
