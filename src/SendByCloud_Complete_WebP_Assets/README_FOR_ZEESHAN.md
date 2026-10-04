# SendByCloud Complete WebP Asset Replacement Package

## Assigned to

Zeeshan

## Package status

This is the final consolidated website image package.

- All supplied images are WebP.
- No PNG or JPG files are included.
- Homepage background images are intentionally excluded and must remain unchanged.
- SVG logos and icons must remain SVG.
- The package contains the current live website raster assets, their responsive variants, the approved blog images and dedicated social-sharing images.

## Folder structure

```text
SendByCloud_Complete_WebP_Assets/
├── Website/
│   ├── Light/
│   │   ├── asset-name-480.webp
│   │   ├── asset-name-800.webp
│   │   ├── asset-name-1200.webp   # only when the source is large enough
│   │   └── asset-name.webp        # original maximum size
│   └── Dark/
│       └── matching dark variants
├── Blog/
│   ├── Light/
│   │   └── 480, 800, 1200 and original variants
│   └── Dark/
│       └── 480, 800, 1200 and original variants
├── Social_Sharing/
│   └── Blog/
│       └── route-specific 1200 × 630 WebP images
└── README_FOR_ZEESHAN.md
```

## Responsive-size rule

The source assets have two main intrinsic sizes:

- `1536 × 1024` sources include `480`, `800`, `1200` and original `1536` variants.
- `936 × 600` sources include `480`, `800` and original `936` variants.

Do not upscale a `936 px` source to `1200 px`. The browser should select the original `936 px` version for larger displays.

## Website asset inventory

### Hero/interface assets

| Asset | Light file family | Dark file family | Original size |
| --- | --- | --- | ---: |
| Audio file sharing | `audio-file-sharing` | `audio-file-sharing-dark` | `1536 × 1024` |
| Send large video files | `send-large-video-files` | `send-large-video-files-dark` | `1536 × 1024` |
| Secure file sharing | `secure-file-sharing` | `secure-file-sharing-dark` | `1536 × 1024` |
| Photographer solution | `file-sharing-photographers` | `file-sharing-photographers-dark` | `1536 × 1024` |
| Video-editor solution | `file-sharing-video-editors` | `file-sharing-video-editors-dark` | `1536 × 1024` |

### Reusable section assets

| Asset | Light file family | Dark file family | Original size |
| --- | --- | --- | ---: |
| Professional deliveries | `professional-deliveries` | `professional-deliveries-dark` | `936 × 600` |
| Recipient experience | `recipient-experience` | `recipient-experience-dark` | `936 × 600` |
| Video preview | `video-preview` | `video-preview-dark` | `936 × 600` |

## Page-to-asset mapping

### `/audio-file-sharing`

- Hero: `audio-file-sharing`
- Supporting section: `professional-deliveries`
- Supporting section: `recipient-experience`

### `/send-large-files`

- `professional-deliveries`
- `video-preview`
- `recipient-experience`

### `/send-large-video-files`

- Hero: `send-large-video-files`
- Supporting section: `video-preview`
- Supporting section: `professional-deliveries`

### `/secure-file-sharing`

- Hero: `secure-file-sharing`
- Supporting section: `video-preview`
- Supporting section: `recipient-experience`

### `/file-sharing-for-agencies`

- Hero: `professional-deliveries`
- Supporting section: `video-preview`
- Supporting section: `recipient-experience`

### `/file-sharing-for-photographers`

- Hero: `file-sharing-photographers`
- Supporting section: `recipient-experience`
- Supporting section: `professional-deliveries`

### `/file-sharing-for-video-editors`

- Hero: `file-sharing-video-editors`
- Supporting section: `video-preview`
- Supporting section: `recipient-experience`

### Pages with no live content raster images during the audit

- `/about`
- `/contact`
- `/terms`
- `/privacy`
- `/acceptable-use`
- `/cookie-policy`
- `/login`
- `/register`

Do not add decorative images to these pages. Keep their SVG logos and icons unchanged. Audit the codebase for hidden or unused PNG/JPG/background imports and remove or replace only those references.

### `/downloads`

This route returned a not-found page during the audit. Confirm the route decision before changing assets for it.

### Homepage `/`

Do not replace or modify homepage background images under this task.

## Blog page mapping

The current blog uses the Dark assets. Light assets are included for a future light theme.

### `/blog`

- Keep the heading area unchanged.
- Do not insert the optional blog banner into the visible heading area.
- First card: `Blog/Dark/send-files-too-large-for-email-dark-*`
- Second card: `Blog/Dark/send-large-videos-without-losing-quality-dark-*`
- Replace the existing generic upload and play graphics.

### `/blog/how-to-send-files-too-large-for-email`

- Hero: `Blog/Dark/send-files-too-large-for-email-dark-*`
- Use a responsive 16:9 wrapper.
- Use `object-contain`, not `object-cover`.

### `/blog/how-to-send-large-videos-without-losing-quality`

- Hero: `Blog/Dark/send-large-videos-without-losing-quality-dark-*`
- Use a responsive 16:9 wrapper.
- Use `object-contain`, not `object-cover`.

## Critical social-sharing change for all blog routes

The social-media preview image must be the matching blog header image. It must **not** be the SendByCloud logo or a generic SBC image.

This applies to:

- WhatsApp
- LinkedIn
- Facebook
- X/Twitter
- Telegram
- Slack
- Microsoft Teams
- Other Open Graph preview consumers

### Social image mapping

| Route | Social image |
| --- | --- |
| `/blog` | `Social_Sharing/Blog/sendbycloud-blog-social-1200x630.webp` |
| `/blog/how-to-send-files-too-large-for-email` | `Social_Sharing/Blog/send-files-too-large-for-email-social-1200x630.webp` |
| `/blog/how-to-send-large-videos-without-losing-quality` | `Social_Sharing/Blog/send-large-videos-without-losing-quality-social-1200x630.webp` |

Each social image is exactly `1200 × 630 px`.

## Required route-level metadata

The metadata must be present in the server-rendered or pre-rendered HTML for each route. Do not rely on client-side JavaScript to replace a default SBC logo after the crawler loads the page.

Example for the email-attachment article:

```html
<meta property="og:type" content="article" />
<meta property="og:url" content="https://www.sendbycloud.com/blog/how-to-send-files-too-large-for-email" />
<meta property="og:image" content="https://www.sendbycloud.com/assets/social/send-files-too-large-for-email-social-1200x630.webp" />
<meta property="og:image:secure_url" content="https://www.sendbycloud.com/assets/social/send-files-too-large-for-email-social-1200x630.webp" />
<meta property="og:image:type" content="image/webp" />
<meta property="og:image:width" content="1200" />
<meta property="og:image:height" content="630" />
<meta property="og:image:alt" content="How to send files too large for email with SendByCloud" />
<meta name="twitter:card" content="summary_large_image" />
<meta name="twitter:image" content="https://www.sendbycloud.com/assets/social/send-files-too-large-for-email-social-1200x630.webp" />
```

Use the correct route, title, description, image URL and alt text for each page.

### Social-preview acceptance rules

- Do not use the global SBC logo as `og:image` or `twitter:image` for the three blog routes.
- Do not reuse one article image for the other article.
- Use absolute public HTTPS URLs.
- The social image URL must return HTTP `200` and `Content-Type: image/webp`.
- Confirm the image is accessible without authentication.
- Confirm `og:image`, `twitter:image`, canonical URL, title and description are visible in the pre-rendered HTML source.
- Test each route in available Facebook/LinkedIn/X preview tools and by sending the URL in WhatsApp.
- Social networks cache previews. If an old logo remains after deployment, request a recrawl where available or publish a fingerprinted/versioned image URL.

## Responsive website implementation

Use `srcSet` and `sizes`. Do not send the original file to every device.

### Example for a 1536 px source

```jsx
<img
  src="/assets/example-1200.webp"
  srcSet="/assets/example-480.webp 480w, /assets/example-800.webp 800w, /assets/example-1200.webp 1200w, /assets/example.webp 1536w"
  sizes="(max-width: 640px) 100vw, (max-width: 1024px) 90vw, 1200px"
  width="1536"
  height="1024"
  alt="Accurate page-specific description"
  decoding="async"
/>
```

### Example for a 936 px source

```jsx
<img
  src="/assets/example-800.webp"
  srcSet="/assets/example-480.webp 480w, /assets/example-800.webp 800w, /assets/example.webp 936w"
  sizes="(max-width: 768px) 100vw, 50vw"
  width="936"
  height="600"
  alt="Accurate page-specific description"
  loading="lazy"
  decoding="async"
/>
```

## Loading rules

- The visible hero/LCP image must not be lazy-loaded.
- Apply high fetch priority only to the true LCP image.
- Below-the-fold images must use lazy loading.
- Set intrinsic width and height to prevent layout shift.
- Preserve the approved crop and never stretch an image.
- Keep descriptive alt text already used on the live pages.

## Light/dark performance requirement

Do not download both light and dark images during the initial page load.

- Render only the active theme image using the existing theme state; or
- Use a correctly configured `<picture>` element compatible with the theme system.
- Do not render two full `<img>` elements and hide one with CSS if the browser downloads both.
- Verify in the Network panel in light mode, dark mode and after switching themes.

## Non-homepage backgrounds

The live audit did not identify additional raster background URLs on the inspected public pages. Zeeshan must still scan the source code for:

- `background-image`
- CSS `background: url(...)`
- Inline `backgroundImage`
- Tailwind `bg-[url(...)]`
- `::before` and `::after` image URLs
- Authentication, About, Contact, Blog and Legal backgrounds

If a non-homepage raster background exists in the codebase:

- Convert it to WebP.
- Create correctly sized responsive variants.
- Update every production reference.
- Preserve the existing visual design and focal point.

Homepage background images remain excluded.

## Caching and deployment

- Use fingerprinted production asset URLs.
- Serve `Content-Type: image/webp`.
- Apply long-lived immutable caching to fingerprinted files.
- Remove old unused raster imports after all references are migrated.
- Confirm the production build has no missing asset imports.
- Do not remove SVG logos/icons.

## Required verification

After deployment, check:

1. Mobile, tablet and desktop rendering.
2. Light and dark themes.
3. No stretched or cropped important content.
4. Correct responsive file selected in the Network panel.
5. Inactive theme image not downloaded.
6. Below-the-fold lazy loading works.
7. Hero/LCP image is not lazy-loaded.
8. Every image URL returns HTTP `200`.
9. No PNG/JPG production reference remains unless explicitly approved.
10. Homepage backgrounds are unchanged.
11. WhatsApp and other social previews show the matching blog header—not the SBC logo.

## Final delivery required from Zeeshan

- List of changed components/routes
- List of old asset references removed
- Confirmation that homepage backgrounds were untouched
- Before/after total image transfer size for representative pages
- Lighthouse mobile results
- Network evidence for responsive selection and active-theme-only loading
- Screenshots for desktop and mobile
- Screenshots of WhatsApp previews for `/blog` and both article URLs
- Confirmation of production deployment and all checked URLs

## Acceptance checklist

- [ ] All supplied production images use WebP.
- [ ] Responsive variants are implemented correctly.
- [ ] Smaller sources were not upscaled.
- [ ] Light and dark assets do not download together unnecessarily.
- [ ] Homepage backgrounds remain unchanged.
- [ ] Existing SVG branding remains unchanged.
- [ ] Blog cards and article heroes use the approved images.
- [ ] `/blog` uses its dedicated social image.
- [ ] Each article uses its own dedicated social image.
- [ ] No blog route uses the SBC logo as its social preview image.
- [ ] Open Graph metadata is route-specific and pre-rendered.
- [ ] X/Twitter metadata is route-specific and pre-rendered.
- [ ] WhatsApp shows the matching blog header image.
- [ ] All new asset URLs return HTTP `200` with `image/webp`.
- [ ] No broken image or layout regression is present.
- [ ] Production performance results are shared.

