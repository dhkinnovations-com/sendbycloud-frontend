# SendByCloud Blog HTML Package

This package contains a static, responsive reference implementation for:

- `/blog`
- `/blog/how-to-send-files-too-large-for-email`
- `/blog/how-to-send-large-videos-without-losing-quality`

Open `blog/index.html` to preview the blog listing. The article links work locally.

## Integration notes

- Replace the temporary `S` brandmark with the official SendByCloud logo asset without altering the logo.
- Replace CSS-created hero mockups with approved product screenshots or branded images.
- Move metadata and JSON-LD fields into the project’s route/content data layer.
- Preserve SSG/pre-rendering and ensure full article HTML is present in the first response.
- Add the live URLs to the sitemap only when published.
- Validate canonical URLs, schema, Open Graph images and mobile performance before deployment.
- The current dates are draft publication dates and should be updated to the actual go-live dates.
