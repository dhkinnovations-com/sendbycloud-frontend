import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';

const SolutionsRoleRow = ({ symbol, name, tagline, path }) => (
  <Link
    to={path}
    className="group flex w-full items-center gap-4 rounded-xl border border-transparent border-b-slate-200/90 bg-transparent px-3 py-4 text-left transition hover:border-[var(--sbc-primary-600)]/25 hover:bg-slate-50 dark:border-b-white/10 dark:hover:border-blue-500/30 dark:hover:bg-white/[0.04]"
  >
    <span
      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--sbc-primary-600)]/10 text-lg text-[var(--sbc-primary-600)] dark:bg-[var(--sbc-primary-600)]/20 dark:text-blue-400"
      aria-hidden
    >
      {symbol}
    </span>
    <span className="min-w-0 flex-1 text-left">
      <span className="block text-[15px] font-semibold text-slate-900 dark:text-white">{name}</span>
      <span className="mt-0.5 block text-[13px] leading-snug text-slate-600 dark:text-[#8b92b3]">
        {tagline}
      </span>
    </span>
    <ArrowRight
      className="h-5 w-5 shrink-0 text-[var(--sbc-primary-600)] dark:text-blue-400"
      aria-hidden
    />
  </Link>
);

export default SolutionsRoleRow;