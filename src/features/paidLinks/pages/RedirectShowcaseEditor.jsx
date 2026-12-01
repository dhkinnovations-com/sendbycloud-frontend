/* eslint-disable */
import React, { useEffect } from "react";
import { useParams } from "react-router-dom";
import { Loader2 } from "lucide-react";
import { CREATOR_STUDIO_URL } from "../../../app/constant";

/** Legacy route — showcase editing lives in Creator Studio. */
export default function RedirectShowcaseEditor() {
  const { id } = useParams();

  useEffect(() => {
    if (!id) return;
    const target = `${CREATOR_STUDIO_URL}/showcases/${encodeURIComponent(id)}/edit`;
    window.location.replace(target);
  }, [id]);

  return (
    <div className="flex flex-col items-center justify-center py-24 gap-3 text-slate-500">
      <Loader2 className="w-8 h-8 animate-spin" />
      <p className="text-sm">Opening Creator Studio…</p>
    </div>
  );
}
