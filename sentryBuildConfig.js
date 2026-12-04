/**
 * SEC-09: Sentry source-map handling for production builds.
 *
 * Maps are built as `hidden` (no sourceMappingURL comment), uploaded to Sentry only when
 * the build opts in explicitly, and always deleted from dist afterwards so they are never
 * deployed. Debug IDs are injected either way, so uploaded maps still symbolicate.
 *
 *   SENTRY_UPLOAD_SOURCEMAPS=true   required to upload (set on the production build only)
 *   SENTRY_AUTH_TOKEN               required when uploading; never logged
 */

export const SOURCEMAP_UPLOAD_FLAG = 'SENTRY_UPLOAD_SOURCEMAPS';
export const SOURCEMAP_GLOB = './dist/**/*.map';

const redact = (message, secret) =>
    secret ? String(message).split(secret).join('[redacted]') : String(message);

export function sentryUploadRequested(env) {
    return String(env?.[SOURCEMAP_UPLOAD_FLAG] ?? '').trim().toLowerCase() === 'true';
}

/**
 * Options for sentryVitePlugin. Throws (failing the build) when upload is requested
 * without a token. When uploading, any upload error fails the build instead of the
 * plugin's default of logging and carrying on with unreadable stack traces.
 */
export function sentryPluginOptions(env = {}) {
    const upload = sentryUploadRequested(env);
    const authToken = String(env.SENTRY_AUTH_TOKEN ?? '').trim();

    if (upload && !authToken) {
        throw new Error(
            `[SEC-09] ${SOURCEMAP_UPLOAD_FLAG}=true but SENTRY_AUTH_TOKEN is not set. ` +
            'Set the token for the production build, or unset the flag to build without uploading.'
        );
    }

    return {
        org: 'sendbycloud',
        project: 'sbc-frontend',
        telemetry: false,
        // Only hand the token to the plugin when this build is meant to upload.
        ...(upload ? { authToken } : {}),
        release: { create: upload, finalize: upload },
        sourcemaps: {
            // 'disable-upload' still stamps Debug IDs into the bundles.
            disable: upload ? false : 'disable-upload',
            // Runs after upload, and also when upload is disabled.
            filesToDeleteAfterUpload: [SOURCEMAP_GLOB],
        },
        ...(upload
            ? {
                errorHandler(error) {
                    throw new Error(
                        `[SEC-09] Sentry source-map upload failed; release build stopped: ${redact(error?.message, authToken)}`
                    );
                },
            }
            : {}),
    };
}
