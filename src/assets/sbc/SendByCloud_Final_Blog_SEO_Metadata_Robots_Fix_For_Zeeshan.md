# SendByCloud — Final Blog SEO Metadata and Robots Fix

**Assigned to:** Zeeshan  
**Priority:** Critical before Google/Bing indexing  
**Production domain:** `https://www.sendbycloud.com`  
**Scope:** Website/code and deployment only. Do not independently change Cloudflare dashboard settings.

## 1. Current live status

The blog content pre-rendering has now passed. The initial HTML response contains the H1 and meaningful page/article content for all three routes:

- `https://www.sendbycloud.com/blog`
- `https://www.sendbycloud.com/blog/how-to-send-files-too-large-for-email`
- `https://www.sendbycloud.com/blog/how-to-send-large-videos-without-losing-quality`

The public header, footer, blog images, internal links and sitemap entries are also live.

However, the initial HTML `<head>` is still using homepage metadata on all three blog routes. React Helmet then adds the correct route metadata after JavaScript hydration, creating duplicate and conflicting tags.

These pages must not be submitted for indexing until the following corrections pass.

## 2. Critical issue: wrong metadata in initial HTML

The raw HTML currently returns the homepage values on `/blog` and both articles:

- Homepage canonical: `https://www.sendbycloud.com/`
- Homepage title: `SendByCloud – Secure File Sharing & Large File Transfer Platform`
- Homepage meta description
- Generic social image: `https://www.sendbycloud.com/og-image.jpg`
- Homepage JSON-LD schema

This is incorrect for blog routes. Search crawlers, AI-search crawlers and social preview crawlers may read the raw HTML without executing JavaScript.

### Required result

The correct route-specific metadata must be present directly in the initial HTML response. The homepage metadata must not be emitted on blog routes.

### Required canonical mapping

| Route | Required canonical |
|---|---|
| `/blog` | `https://www.sendbycloud.com/blog` |
| `/blog/how-to-send-files-too-large-for-email` | `https://www.sendbycloud.com/blog/how-to-send-files-too-large-for-email` |
| `/blog/how-to-send-large-videos-without-losing-quality` | `https://www.sendbycloud.com/blog/how-to-send-large-videos-without-losing-quality` |

### Required title mapping

| Route | Required title |
|---|---|
| `/blog` | `File Sharing Guides & Resources \| SendByCloud` |
| Email article | `How to Send Files Too Large for Email \| SendByCloud` |
| Video article | `How to Send Large Videos Without Losing Quality \| SendByCloud` |

### Required white-background social-image mapping

Use the supplied white-background PNG files for both `og:image` and
`twitter:image`. These files are already prepared at the correct 1200×630-pixel
OG dimensions and each file is below 1 MB.

| Route | Supplied file | Required public URL after upload | File size |
|---|---|---|---:|
| `/blog` | `sendbycloud-blog-social-1200x630-light.png` | `https://www.sendbycloud.com/assets/social/sendbycloud-blog-social-1200x630-light.png` | 665,246 bytes |
| Email article | `send-files-too-large-for-email-social-1200x630-light.png` | `https://www.sendbycloud.com/assets/social/send-files-too-large-for-email-social-1200x630-light.png` | 760,728 bytes |
| Video article | `send-large-videos-without-losing-quality-social-1200x630-light.png` | `https://www.sendbycloud.com/assets/social/send-large-videos-without-losing-quality-social-1200x630-light.png` | 802,505 bytes |

For every route, use:

```html
<meta property="og:image" content="ROUTE_SPECIFIC_ABSOLUTE_PNG_URL">
<meta property="og:image:secure_url" content="ROUTE_SPECIFIC_ABSOLUTE_PNG_URL">
<meta property="og:image:type" content="image/png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:image" content="ROUTE_SPECIFIC_ABSOLUTE_PNG_URL">
```

Requirements:

- Use an absolute HTTPS URL, not a relative path.
- Return HTTP 200 for every image without login, cookies or redirects to an error page.
- Serve the correct `Content-Type: image/png` header.
- Keep every OG file below 1 MB.
- Do not include `/og-image.jpg` or the previous dark WebP OG image on these three routes.
- The normal images displayed inside the articles may continue using WebP; this PNG requirement applies to the social/OG metadata images.

## 3. Critical issue: duplicate metadata after hydration

After JavaScript currently loads, the blog page contains both the homepage metadata and route-specific metadata. The same pattern exists on the articles.

Each route must contain exactly one final copy of:

- `<title>`
- `<meta name="description">`
- `<meta name="robots">`
- `<link rel="canonical">`
- Every Open Graph property
- Every Twitter metadata property
- Route-specific JSON-LD schema

### Required implementation behaviour

1. Do not inject global/homepage SEO tags into blog routes.
2. Generate each route’s correct `<head>` during SSG/pre-rendering.
3. Ensure React Helmet hydrates or reconciles the existing server-rendered tags instead of appending another set.
4. Do not leave both homepage schema and blog/article schema on the same route.
5. Do not rely on JavaScript to correct an initially wrong canonical, title, description or social image.

## 4. Structured-data requirements

### `/blog`

- Use the approved `CollectionPage`/blog listing schema.
- Do not include the homepage schema as a second competing block.

### Individual articles

- Use one `BlogPosting` or `Article` schema block for the article.
- The schema headline, description, image, URL, author, published date and modified date must match the visible page.
- Do not include the homepage schema as an additional competing block.

The acceptance requirement is **one route-appropriate JSON-LD block per blog route**, unless there is an intentional second schema type that is documented and non-duplicative. If multiple blocks are intentionally retained, explain each block before approval.

## 5. Correct `robots.txt`

The current named crawler groups use only `Allow: /`. A specifically matched crawler may therefore not inherit the private-path restrictions from `User-agent: *`.

### Recommended simple version

```txt
User-agent: *
Disallow: /my-account/
Disallow: /transfer/
Disallow: /downloads

Sitemap: https://www.sendbycloud.com/sitemap.xml
```

The wildcard group permits all other public routes, including the blog, for Googlebot, Bingbot, OAI-SearchBot, Claude-SearchBot, Claude-User and PerplexityBot.

### Alternative explicit version

If named crawler sections are retained, repeat the relevant `Disallow` rules inside every named group. Do not use a named group containing only `Allow: /`.

Do not add `noindex` to public blog routes.

## 6. Sitemap requirements

Keep these URLs in `sitemap.xml`:

```txt
https://www.sendbycloud.com/blog
https://www.sendbycloud.com/blog/how-to-send-files-too-large-for-email
https://www.sendbycloud.com/blog/how-to-send-large-videos-without-losing-quality
```

Use the actual deployment/update date in `<lastmod>` when content or metadata changes materially.

## 7. Deployment and cache requirements

After implementing the changes:

1. Build the production SSG/pre-render output.
2. Inspect the generated HTML files before deployment.
3. Deploy the updated production build.
4. Confirm Vercel is serving the new build rather than the previous cached artifact.
5. Purge or invalidate the relevant HTML cache if required.
6. Do not change Cloudflare AI Crawl Control, WAF, Bot settings or Managed Robots settings without approval.

## 8. Mandatory raw-HTML verification

Run the following against production after deployment:

```bash
curl -Ls https://www.sendbycloud.com/blog > /tmp/sbc-blog.html
curl -Ls https://www.sendbycloud.com/blog/how-to-send-files-too-large-for-email > /tmp/sbc-email-article.html
curl -Ls https://www.sendbycloud.com/blog/how-to-send-large-videos-without-losing-quality > /tmp/sbc-video-article.html
```

Check each file for titles, canonicals and social images:

```bash
grep -Ei '<title|rel="canonical"|name="description"|name="robots"|property="og:title"|property="og:image"|name="twitter:image"|application/ld\+json' /tmp/sbc-blog.html
grep -Ei '<title|rel="canonical"|name="description"|name="robots"|property="og:title"|property="og:image"|name="twitter:image"|application/ld\+json' /tmp/sbc-email-article.html
grep -Ei '<title|rel="canonical"|name="description"|name="robots"|property="og:title"|property="og:image"|name="twitter:image"|application/ld\+json' /tmp/sbc-video-article.html
```

Check live crawler files:

```bash
curl -Ls https://www.sendbycloud.com/robots.txt
curl -Ls https://www.sendbycloud.com/sitemap.xml
```

## 9. Final acceptance checklist

All items must pass:

- [ ] All three routes return HTTP 200.
- [ ] Initial raw HTML contains the visible H1 and meaningful route content.
- [ ] Initial raw HTML contains the correct route-specific title.
- [ ] Initial raw HTML contains exactly one route-specific canonical.
- [ ] Initial raw HTML contains exactly one route-specific meta description.
- [ ] Initial raw HTML contains exactly one robots meta tag.
- [ ] Initial raw HTML contains the correct route-specific Open Graph title and image.
- [ ] Initial raw HTML contains the correct route-specific Twitter title/image.
- [ ] All three social images use the supplied white-background PNG files.
- [ ] Every social image is exactly 1200×630 pixels and below 1 MB.
- [ ] Every social image returns HTTP 200 with `Content-Type: image/png`.
- [ ] `/og-image.jpg` does not appear on the three blog routes.
- [ ] Previous dark WebP social images do not appear in the OG/Twitter metadata.
- [ ] Homepage canonical and homepage description do not appear on blog routes.
- [ ] After JavaScript hydration, every required SEO tag still appears exactly once.
- [ ] No duplicate or competing JSON-LD remains.
- [ ] `robots.txt` protects private/utility paths without blocking public blog pages.
- [ ] All three blog URLs remain in `sitemap.xml`.
- [ ] No Cloudflare dashboard setting was changed without approval.

## 10. Evidence to send after deployment

Please send:

1. Production deployment confirmation and build/commit reference.
2. Raw `curl` metadata output for all three routes.
3. Final production `robots.txt` output.
4. Final production sitemap section containing the three blog URLs.
5. Browser-console or DOM-count evidence showing one canonical, one description, one robots tag, one OG set, one Twitter set and the approved schema count after hydration.
6. Confirmation that the production cache was refreshed or verified against the new build.

Do not request Google indexing until this task passes the final external retest.
