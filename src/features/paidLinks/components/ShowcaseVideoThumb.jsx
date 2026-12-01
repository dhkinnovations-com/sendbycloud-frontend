/* eslint-disable */
import React, { useEffect, useMemo, useState } from "react";
import { Film } from "lucide-react";
import { buildTransferStreamImageUrl } from "../../../shared/utils/resolveBrowserDownloadUrl";
import { formatBytes } from "../../../shared/utils/formatBytes";

const ShowcaseVideoThumb = ({ file, transferShortId, name, size, index, localPoster }) => {
  const [imgFailed, setImgFailed] = useState(false);

  const serverPoster = useMemo(() => {
    if (typeof file === "object" && file?.thumbnailUrl) return file.thumbnailUrl;
    if (file?.thumbnailKey && transferShortId) {
      return buildTransferStreamImageUrl({
        transferId: transferShortId,
        objectKey: file.thumbnailKey,
        width: 720,
      });
    }
    return null;
  }, [file, transferShortId]);

  useEffect(() => {
    setImgFailed(false);
  }, [serverPoster, localPoster]);

  const displayPoster = useMemo(() => {
    if (imgFailed && localPoster) return localPoster;
    return serverPoster || localPoster || null;
  }, [serverPoster, localPoster, imgFailed]);

  const displayName = name || `Video ${index + 1}`;

  return (
    <div className="group relative aspect-video rounded-xl overflow-hidden bg-zinc-900 border border-zinc-800 shadow-lg">
      <div className="absolute inset-0">
        {displayPoster ? (
          <img
            src={displayPoster}
            alt=""
            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
            loading="lazy"
            decoding="async"
            onError={() => setImgFailed(true)}
          />
        ) : (
          <div className="w-full h-full bg-gradient-to-br from-violet-600/25 via-zinc-900 to-indigo-900/30 flex items-center justify-center">
            <Film className="w-10 h-10 text-white/40" />
          </div>
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-transparent" />
      </div>

      <span className="absolute top-2 left-2 text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded bg-black/55 text-white/90 backdrop-blur-sm">
        {String(index + 1).padStart(2, "0")}
      </span>

      <div className="absolute inset-x-0 bottom-0 p-3 text-left">
        <p className="text-xs font-semibold text-white line-clamp-2 leading-snug drop-shadow-sm">{displayName}</p>
        {size ? <p className="text-[10px] text-white/65 mt-0.5">{formatBytes(size)}</p> : null}
      </div>
    </div>
  );
};

export default ShowcaseVideoThumb;
