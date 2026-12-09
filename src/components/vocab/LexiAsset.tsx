import type { CSSProperties } from 'react';
import { RENDERED_ICONS } from '@/lib/vocab/render-assets';

const ASSET_ROOT = '/lexicore-assets';

type LexiIconProps = {
  path: string;
  size?: number | string;
  color?: string;
  className?: string;
  label?: string;
  style?: CSSProperties;
};

/**
 * Renders a monochrome SVG as a mask so SVG `currentColor` assets inherit the
 * live UI state even though they are served from /public.
 */
export function LexiIcon({
  path,
  size = 24,
  color = 'currentColor',
  className,
  label,
  style,
}: LexiIconProps) {
  const url = `${ASSET_ROOT}/${path}`;

  return (
    <span
      className={className}
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      data-lx-decor=""
      style={{
        display: 'inline-block',
        width: size,
        height: size,
        flex: '0 0 auto',
        backgroundColor: color,
        WebkitMaskImage: `url("${url}")`,
        maskImage: `url("${url}")`,
        WebkitMaskRepeat: 'no-repeat',
        maskRepeat: 'no-repeat',
        WebkitMaskPosition: 'center',
        maskPosition: 'center',
        WebkitMaskSize: 'contain',
        maskSize: 'contain',
        ...style,
      }}
    />
  );
}

type LexiArtworkProps = {
  path: string;
  alt?: string;
  className?: string;
  width?: number | string;
  height?: number | string;
  loading?: 'eager' | 'lazy';
  style?: CSSProperties;
};

type LexiRenderProps = {
  /** Path under /lexicore-assets/3d without extension or density, e.g. 'cover/word-hunt'. */
  name: string;
  /** Intrinsic CSS size of the render (its 1x pixel size). */
  size: number;
  alt?: string;
  className?: string;
  width?: number | string;
  height?: number | string;
  loading?: 'eager' | 'lazy';
  style?: CSSProperties;
};

/**
 * Pre-rendered 3D object: AVIF 3x with WebP 1x/2x/3x fallback, no runtime 3D.
 * width/height attributes are the intrinsic size so the layout never shifts;
 * CSS width/height (props) can scale it. Decorative unless `alt` is given.
 */
export function LexiRender({
  name,
  size,
  alt = '',
  className,
  width,
  height,
  loading = 'lazy',
  style,
}: LexiRenderProps) {
  const base = `${ASSET_ROOT}/3d/${name}`;
  return (
    <picture>
      <source type="image/avif" srcSet={`${base}@3x.avif 3x`} />
      <source type="image/webp" srcSet={`${base}@1x.webp 1x, ${base}@2x.webp 2x, ${base}@3x.webp 3x`} />
      <img
        src={`${base}@2x.webp`}
        alt={alt}
        aria-hidden={alt ? undefined : true}
        className={className}
        data-lx-decor=""
        width={size}
        height={size}
        loading={loading}
        decoding="async"
        draggable={false}
        style={{
          display: 'block',
          width: width ?? size,
          height: height ?? size,
          objectFit: 'contain',
          userSelect: 'none',
          pointerEvents: 'none',
          ...style,
        }}
      />
    </picture>
  );
}

type LexiBadgeProps = {
  badgeId: string;
  /** Matte, desaturated twin for badges the user has not earned. */
  locked?: boolean;
  size?: number;
  alt?: string;
  loading?: 'eager' | 'lazy';
  style?: CSSProperties;
};

/**
 * Locked twins read as "not yet earned" at every tier: darker, flatter, no metal
 * highlights. The render is already matte graphite; this filter pulls silver's
 * light rim down so it cannot be mistaken for the earned silver medallion.
 */
export const LOCKED_BADGE_FILTER = 'grayscale(1) brightness(0.52) contrast(0.72)';

/** Medallion for one of the 27 badges (3D-1). Rendered at 96 px intrinsic. */
export function LexiBadge({ badgeId, locked = false, size = 64, alt = '', loading = 'lazy', style }: LexiBadgeProps) {
  return (
    <LexiRender
      name={`badge/${badgeId}${locked ? '-locked' : ''}`}
      size={96}
      width={size}
      height={size}
      alt={alt}
      loading={loading}
      style={locked ? { filter: LOCKED_BADGE_FILTER, opacity: 0.9, ...style } : style}
    />
  );
}

/** Responsive transparent artwork. Dynamic text and controls stay outside. */
export function LexiArtwork({
  path,
  alt = '',
  className,
  width = '100%',
  height = 'auto',
  loading = 'lazy',
  style,
}: LexiArtworkProps) {
  const rendered = RENDERED_ICONS[path];
  if (rendered) {
    return (
      <LexiRender
        name={path.replace(/\.svg$/, '')}
        size={rendered}
        alt={alt}
        className={className}
        width={width === '100%' ? undefined : width}
        height={height === 'auto' ? undefined : height}
        loading={loading}
        style={style}
      />
    );
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={`${ASSET_ROOT}/${path}`}
      alt={alt}
      aria-hidden={alt ? undefined : true}
      className={className}
      data-lx-decor=""
      loading={loading}
      decoding="async"
      draggable={false}
      style={{
        display: 'block',
        width,
        height,
        objectFit: 'contain',
        userSelect: 'none',
        pointerEvents: 'none',
        ...style,
      }}
    />
  );
}
