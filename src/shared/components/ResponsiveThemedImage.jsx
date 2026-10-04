import React from 'react';
import { useResolvedThemeMode } from '../hooks/useResolvedThemeMode';
import { build936Responsive, build1536Responsive, buildBlogResponsive } from '../utils/responsiveWebp';

/**
 * One <img> per render — active theme only (no hidden duplicate download).
 * @param {'936'|'1536'|'blog'} variant
 */
const ResponsiveThemedImage = ({
  variant,
  lightBase,
  darkBase,
  alt,
  lazy = false,
  priority = false,
  className = '',
  objectFit = 'cover',
}) => {
  const mode = useResolvedThemeMode();
  const baseName = mode === 'dark' ? darkBase : lightBase;
  const build =
    variant === 'blog' ? buildBlogResponsive : variant === '1536' ? build1536Responsive : build936Responsive;
  const { src, srcSet, sizes, width, height } = build(mode, baseName);

  return (
    <img
      src={src}
      srcSet={srcSet}
      sizes={sizes}
      width={width}
      height={height}
      alt={alt}
      loading={lazy ? 'lazy' : 'eager'}
      decoding="async"
      {...(priority ? { fetchPriority: 'high' } : {})}
      className={`${className} object-${objectFit}`.trim()}
    />
  );
};

export default ResponsiveThemedImage;
