/* eslint-disable */
import React from "react";
import { Film, FileText, Image as ImageIcon, Lock, Music2 } from "lucide-react";
import { formatBytes } from "../../../shared/utils/formatBytes";

function formatDuration(seconds) {
  const n = Number(seconds);
  if (!Number.isFinite(n) || n <= 0) return null;
  const m = Math.floor(n / 60);
  const s = Math.round(n % 60);
  if (m >= 60) {
    const h = Math.floor(m / 60);
    const rm = m % 60;
    return `${h}h ${rm}m`;
  }
  return `${m}:${String(s).padStart(2, "0")}`;
}

function typeIcon(type) {
  if (type === "video") return Film;
  if (type === "audio") return Music2;
  if (type === "image") return ImageIcon;
  return FileText;
}

function typeLabel(type) {
  if (type === "video") return "Video";
  if (type === "audio") return "Audio";
  if (type === "image") return "Image";
  if (type === "pdf") return "PDF";
  return "File";
}

function LessonRow({ item, locked }) {
  const Icon = typeIcon(item.type);
  const duration = formatDuration(item.duration);
  const meta = [typeLabel(item.type), duration, item.size ? formatBytes(item.size) : null]
    .filter(Boolean)
    .join(" · ");

  return (
    <li className="flex items-center gap-3 sm:gap-4 px-4 sm:px-5 py-3.5 border-t border-[#eef0f6] first:border-t-0">
      <span className="w-7 shrink-0 text-[13px] font-semibold tabular-nums text-[#7a8197]">
        {String(item.index).padStart(2, "0")}
      </span>
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#f2f3f8] text-[#2e3d8e]">
        <Icon className="w-[18px] h-[18px]" strokeWidth={1.75} />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-[15px] font-semibold text-[#181b3d] truncate leading-snug">{item.title}</p>
        <p className="mt-0.5 text-[12px] text-[#7a8197] tabular-nums">{meta}</p>
      </div>
      {locked ? (
        <span className="inline-flex items-center gap-1 rounded-md bg-[#f2f3f8] px-2 py-1 text-[11px] font-semibold text-[#5b6275]">
          <Lock className="w-3 h-3" strokeWidth={2} />
          Locked
        </span>
      ) : (
        <span className="text-[11px] font-semibold text-[#0e9974]">Included</span>
      )}
    </li>
  );
}

export default function PaidCourseContentList({
  contents = [],
  curriculum = null,
  locked = true,
}) {
  const modules = curriculum?.modules?.filter((m) => (m.lessons || []).length > 0) || [];
  const unassigned = curriculum?.unassignedLessons || [];
  const hasStructured = modules.length > 0 || unassigned.length > 0;
  const flat = hasStructured ? null : contents;

  if (!hasStructured && !flat?.length) {
    return (
      <div className="rounded-xl border border-dashed border-[#d7dbe8] bg-[#f7f8fc] px-5 py-10 text-center">
        <p className="text-[14px] font-medium text-[#181b3d]">No lessons uploaded yet</p>
        <p className="mt-1 text-[13px] text-[#6d7591]">
          The creator hasn&apos;t added course files to this showcase.
        </p>
      </div>
    );
  }

  if (hasStructured) {
    let lessonIndex = 0;
    return (
      <div className="space-y-4">
        {modules.map((mod) => (
          <section key={mod.id} className="overflow-hidden rounded-xl border border-[#e7eaf5] bg-white">
            <div className="px-4 sm:px-5 py-3 bg-[#f7f8fc] border-b border-[#eef0f6]">
              <h3 className="text-[14px] font-semibold text-[#181b3d]">{mod.title}</h3>
              <p className="text-[12px] text-[#7a8197] mt-0.5">
                {(mod.lessons || []).length} lesson{(mod.lessons || []).length === 1 ? "" : "s"}
              </p>
            </div>
            <ol>
              {(mod.lessons || []).map((lesson) => {
                lessonIndex += 1;
                return (
                  <LessonRow
                    key={lesson.id || `${mod.id}-${lessonIndex}`}
                    item={{ ...lesson, index: lessonIndex }}
                    locked={locked}
                  />
                );
              })}
            </ol>
          </section>
        ))}

        {unassigned.length > 0 ? (
          <section className="overflow-hidden rounded-xl border border-[#e7eaf5] bg-white">
            {modules.length > 0 ? (
              <div className="px-4 sm:px-5 py-3 bg-[#f7f8fc] border-b border-[#eef0f6]">
                <h3 className="text-[14px] font-semibold text-[#181b3d]">More lessons</h3>
              </div>
            ) : null}
            <ol>
              {unassigned.map((lesson) => {
                lessonIndex += 1;
                return (
                  <LessonRow
                    key={lesson.id || `u-${lessonIndex}`}
                    item={{ ...lesson, index: lessonIndex }}
                    locked={locked}
                  />
                );
              })}
            </ol>
          </section>
        ) : null}
      </div>
    );
  }

  return (
    <ol className="overflow-hidden rounded-xl border border-[#e7eaf5] bg-white">
      {flat.map((item) => (
        <LessonRow key={`${item.index}-${item.fileName}`} item={item} locked={locked} />
      ))}
    </ol>
  );
}
