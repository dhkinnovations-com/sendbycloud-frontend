function escapeAttr(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

export function buildRouteTitleTag(meta) {
  if (!meta?.title) return '';
  return `<title data-rh="true">${escapeAttr(meta.title)}</title>`;
}

export function generateHelmetMetadata(meta) {
  const tags = [];
  const rh = 'data-rh="true"';
  const ogTitle = meta.ogTitle || meta.title;
  const ogDescription = meta.description;

  const titleTag = buildRouteTitleTag(meta);
  if (titleTag) tags.push(titleTag);
  if (meta.canonical) {
    tags.push(`<link ${rh} rel="canonical" href="${escapeAttr(meta.canonical)}" />`);
  }
  tags.push(
    `<meta ${rh} name="robots" content="${escapeAttr(meta.robots || (meta.noindex ? 'noindex, follow' : 'index, follow'))}" />`
  );
  if (meta.description) {
    tags.push(`<meta ${rh} name="description" content="${escapeAttr(meta.description)}" />`);
    tags.push(`<meta ${rh} property="og:title" content="${escapeAttr(ogTitle)}" />`);
    tags.push(`<meta ${rh} property="og:description" content="${escapeAttr(ogDescription)}" />`);
    tags.push(`<meta ${rh} property="og:url" content="${escapeAttr(meta.canonical)}" />`);
    tags.push(`<meta ${rh} property="og:type" content="${escapeAttr(meta.ogType || 'website')}" />`);
    tags.push(`<meta ${rh} name="twitter:title" content="${escapeAttr(ogTitle)}" />`);
    tags.push(`<meta ${rh} name="twitter:description" content="${escapeAttr(ogDescription)}" />`);
  }
  if (meta.ogImage) {
    tags.push(`<meta ${rh} property="og:image" content="${escapeAttr(meta.ogImage)}" />`);
    tags.push(`<meta ${rh} property="og:image:secure_url" content="${escapeAttr(meta.ogImage)}" />`);
    tags.push(`<meta ${rh} property="og:image:type" content="${escapeAttr(meta.ogImageType || 'image/png')}" />`);
    tags.push(`<meta ${rh} property="og:image:width" content="${escapeAttr(meta.ogImageWidth || '1200')}" />`);
    tags.push(`<meta ${rh} property="og:image:height" content="${escapeAttr(meta.ogImageHeight || '630')}" />`);
    if (meta.ogImageAlt) {
      tags.push(`<meta ${rh} property="og:image:alt" content="${escapeAttr(meta.ogImageAlt)}" />`);
    }
    tags.push(`<meta ${rh} name="twitter:card" content="summary_large_image" />`);
    tags.push(`<meta ${rh} name="twitter:image" content="${escapeAttr(meta.ogImage)}" />`);
  }
  if (meta.ogType === 'article') {
    tags.push(`<meta ${rh} property="article:published_time" content="${escapeAttr(meta.publishedTime)}" />`);
    if (meta.modifiedTime) {
      tags.push(`<meta ${rh} property="article:modified_time" content="${escapeAttr(meta.modifiedTime)}" />`);
    }
    tags.push(`<meta ${rh} property="article:author" content="SendByCloud" />`);
  }
  if (meta.structuredData) {
    const schemas = Array.isArray(meta.structuredData) ? meta.structuredData : [meta.structuredData];
    schemas.forEach((schema) => {
      tags.push(`<script ${rh} type="application/ld+json">${JSON.stringify(schema)}</script>`);
    });
  }

  return tags.join('\n    ');
}
