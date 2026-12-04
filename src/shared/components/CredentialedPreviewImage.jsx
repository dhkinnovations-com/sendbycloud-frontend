import { useCredentialedPreviewUrl } from "../hooks/useCredentialedPreviewUrl";

/**
 * Image/thumbnail preview that credentialed-fetches trusted API URLs when transfer access is required.
 */
export default function CredentialedPreviewImage({
  src,
  needsTransferAccess = false,
  isTransferOwner = false,
  onTransferAccessLost,
  alt = "",
  className = "",
  loading,
  decoding,
  ...rest
}) {
  const displaySrc = useCredentialedPreviewUrl(src, {
    enabled: Boolean(src),
    isTransferOwner,
    needsTransferAccess,
    onTransferAccessLost,
  });

  if (!displaySrc) {
    return (
      <div
        className={className}
        aria-hidden
        role="presentation"
        {...rest}
      />
    );
  }

  return (
    <img
      src={displaySrc}
      alt={alt}
      className={className}
      loading={loading}
      decoding={decoding}
      {...rest}
    />
  );
}