# SendByCloud Blog Image Implementation Task

## Assigned to

Zeeshan

## Objective

Add the supplied blog images to the SendByCloud blog index and the two published articles. Use the original SendByCloud website components and styling. Do not add separate CSS or change the existing page design.

## Supplied image folders

- `Bright/` — use on the current light SendByCloud pages.
- `Dark/` — use only when the website or section is in dark mode.

Do not display the bright and dark versions together. Both folders contain the same three concepts in different themes.

## Page and image mapping

| Page | Bright image | Dark image |
| --- | --- | --- |
| Blog index: `https://www.sendbycloud.com/blog` | `Bright/sendbycloud-blog-hero.png` | `Dark/sendbycloud-blog-hero-dark.png` |
| Article: `https://www.sendbycloud.com/blog/how-to-send-files-too-large-for-email` | `Bright/send-files-too-large-for-email.png` | `Dark/send-files-too-large-for-email-dark.png` |
| Article: `https://www.sendbycloud.com/blog/how-to-send-large-videos-without-losing-quality` | `Bright/send-large-videos-without-losing-quality.png` | `Dark/send-large-videos-without-losing-quality-dark.png` |

## Visual reference

### Bright set

![SendByCloud blog hero](./Bright/sendbycloud-blog-hero.png)

![How to send files too large for email](./Bright/send-files-too-large-for-email.png)

![How to send large videos without losing quality](./Bright/send-large-videos-without-losing-quality.png)

### Dark set

![SendByCloud blog hero dark version](./Dark/sendbycloud-blog-hero-dark.png)

![How to send files too large for email dark version](./Dark/send-files-too-large-for-email-dark.png)

![How to send large videos without losing quality dark version](./Dark/send-large-videos-without-losing-quality-dark.png)

## Placement requirements

1. Add `sendbycloud-blog-hero` near the top of the main blog page, below the page heading/introduction and before the blog-card listing.
2. Add each article image as the main featured/hero image after the article title and introductory metadata, before the article body.
3. Use the same article image as the thumbnail for that article on the blog index.
4. Preserve the original image aspect ratio. Do not stretch, crop important content, add text, recolour, or alter the images.
5. Use the existing SendByCloud image/card components and responsive rules. Do not add CSS to the Markdown files.
6. On mobile, the complete composition must remain visible and must not overflow horizontally.

## SEO and accessibility requirements

Use the images as real image elements rather than CSS background images so that search engines can understand and index them.

| Image | Alt text |
| --- | --- |
| Blog index hero | `SendByCloud guides for secure file sharing, video delivery and cloud transfers` |
| Files too large for email | `Send large files that are too large for email using a secure SendByCloud link` |
| Large videos without quality loss | `Send and preview large videos without losing original video quality` |

- Keep the supplied descriptive filenames or equivalent SEO-friendly filenames.
- Generate optimized WebP or AVIF versions during the normal website build if the existing image pipeline supports this. Keep PNG as the fallback.
- Set explicit image dimensions to reduce layout shift. Supplied dimensions are approximately `1672 × 941 px`; the bright blog-index image is `1672 × 940 px`.
- The main above-the-fold article image must not use lazy loading. Use the existing priority/fetch-priority option for hero images if supported.
- Blog-card thumbnails below the first screen may use lazy loading.
- Use the matching article image for the page's Open Graph and X/Twitter sharing image metadata.
- Ensure the public image URLs return `200`, are crawlable, and are not blocked by `robots.txt`.
- Do not place article titles or keywords inside the image. Keep titles as real page text.

## Theme behaviour

- If the website currently has no dark-mode feature, deploy the `Bright` images only and retain the `Dark` folder for future use.
- If the website already has a theme toggle, switch the image source using the existing theme state. Do not create a separate styling system.
- Do not rely only on the device colour preference if it conflicts with the user's selected website theme.

## Required metadata mapping

For each article route, the same mapped featured image must be used in:

- Article hero/featured image
- Blog index card thumbnail
- Open Graph image (`og:image`)
- X/Twitter image (`twitter:image`)

The blog index hero is only for the main `/blog` page and should not replace the individual article sharing images.

## Acceptance checklist

- [ ] All three pages show the correct mapped images.
- [ ] Bright images appear correctly on the current light theme.
- [ ] Dark images are connected only if dark mode already exists.
- [ ] Desktop, tablet and mobile layouts are checked.
- [ ] No image is stretched or incorrectly cropped.
- [ ] Alt text matches the table above.
- [ ] Article images appear as their blog-card thumbnails.
- [ ] `og:image` and `twitter:image` use the correct article image.
- [ ] Image URLs load publicly with status `200`.
- [ ] Existing SendByCloud style is preserved and no new CSS is added to the Markdown.
- [ ] After deployment, confirm the three live URLs and share screenshots.

