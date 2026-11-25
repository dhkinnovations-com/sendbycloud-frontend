import React from 'react';
import { build936Responsive, build1536Responsive, buildBlogResponsive } from '../utils/responsiveWebp';

/**
 * Render both images and use CSS to avoid hydration mismatch flashes.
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
  /** Use the light asset in both light and dark themes (e.g. comparison blog heroes). */
  forceLight = false,
}) => {
  const build =
    variant === 'blog' ? buildBlogResponsive : variant === '1536' ? build1536Responsive : build936Responsive;
    
  const lightImg = build('light', lightBase);
  const darkImg = forceLight ? lightImg : build('dark', darkBase);

  const sharedProps = {
    alt,
    loading: lazy ? 'lazy' : 'eager',
    decoding: "async",
    ...(priority ? { fetchPriority: 'high' } : {})
  };

  if (forceLight) {
    return (
      <img
        src={lightImg.src}
        srcSet={lightImg.srcSet}
        sizes={lightImg.sizes}
        width={lightImg.width}
        height={lightImg.height}
        className={`${className} object-${objectFit} block`.trim()}
        {...sharedProps}
      />
    );
  }

  return (
    <>
      <img
        src={lightImg.src}
        srcSet={lightImg.srcSet}
        sizes={lightImg.sizes}
        width={lightImg.width}
        height={lightImg.height}
        className={`${className} object-${objectFit} dark:hidden block`.trim()}
        {...sharedProps}
      />
      <img
        src={darkImg.src}
        srcSet={darkImg.srcSet}
        sizes={darkImg.sizes}
        width={darkImg.width}
        height={darkImg.height}
        className={`${className} object-${objectFit} hidden dark:block`.trim()}
        {...sharedProps}
      />
    </>
  );
};

export default ResponsiveThemedImage;
