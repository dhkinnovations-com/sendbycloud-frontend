export function generateHelmetMetadata(meta) {
  const tags = [];
  
  if (meta.title) {
    tags.push(`<title data-rh="true">${meta.title}</title>`);
  }
  if (meta.canonical) {
    tags.push(`<link data-rh="true" rel="canonical" href="${meta.canonical}" />`);
  }
  if (meta.noindex) {
    tags.push(`<meta data-rh="true" name="robots" content="noindex, follow" />`);
  } else {
    tags.push(`<meta data-rh="true" name="robots" content="index, follow" />`);
  }
  if (meta.description) {
    tags.push(`<meta data-rh="true" name="description" content="${meta.description}" />`);
    tags.push(`<meta data-rh="true" property="og:title" content="${meta.ogTitle || meta.title}" />`);
    tags.push(`<meta data-rh="true" property="og:description" content="${meta.ogDescription || meta.description}" />`);
    tags.push(`<meta data-rh="true" property="og:url" content="${meta.canonical}" />`);
    tags.push(`<meta data-rh="true" property="og:type" content="${meta.ogType || 'website'}" />`);
    tags.push(`<meta data-rh="true" name="twitter:title" content="${meta.ogTitle || meta.title}" />`);
    tags.push(`<meta data-rh="true" name="twitter:description" content="${meta.ogDescription || meta.description}" />`);
    if (meta.ogImage) {
      tags.push(`<meta data-rh="true" property="og:image" content="${meta.ogImage}" />`);
      tags.push(`<meta data-rh="true" property="og:image:secure_url" content="${meta.ogImage}" />`);
      tags.push(`<meta data-rh="true" property="og:image:type" content="${meta.ogImageType || 'image/png'}" />`);
      tags.push(`<meta data-rh="true" property="og:image:width" content="${meta.ogImageWidth || '1200'}" />`);
      tags.push(`<meta data-rh="true" property="og:image:height" content="${meta.ogImageHeight || '630'}" />`);
      tags.push(`<meta data-rh="true" name="twitter:card" content="summary_large_image" />`);
      tags.push(`<meta data-rh="true" name="twitter:image" content="${meta.ogImage}" />`);
    }
  }
  if (meta.ogType === 'article') {
    tags.push(`<meta data-rh="true" property="article:published_time" content="${meta.publishedTime}" />`);
    tags.push(`<meta data-rh="true" property="article:author" content="SendByCloud" />`);
  }
  if (meta.structuredData) {
    tags.push(`<script data-rh="true" type="application/ld+json">${JSON.stringify(meta.structuredData)}</script>`);
  }
  
  return tags.join('\n    ');
}
