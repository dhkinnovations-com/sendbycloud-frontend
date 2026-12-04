import { useEffect, useRef, useState } from 'react';

/**
 * SEC-27: Manage a single object URL with automatic revoke on replace/unmount.
 */
export function useObjectUrl(blobOrFile) {
  const [objectUrl, setObjectUrl] = useState(null);
  const currentRef = useRef(null);

  useEffect(() => {
    if (!blobOrFile) {
      if (currentRef.current) {
        URL.revokeObjectURL(currentRef.current);
        currentRef.current = null;
      }
      setObjectUrl(null);
      return undefined;
    }

    const next = URL.createObjectURL(blobOrFile);
    if (currentRef.current) {
      URL.revokeObjectURL(currentRef.current);
    }
    currentRef.current = next;
    setObjectUrl(next);

    return () => {
      if (currentRef.current) {
        URL.revokeObjectURL(currentRef.current);
        currentRef.current = null;
      }
    };
  }, [blobOrFile]);

  return objectUrl;
}