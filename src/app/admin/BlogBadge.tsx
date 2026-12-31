export const Badge = ({ published }: { published: boolean }) => (
  <span
    className={`shrink-0 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold ${
      published
        ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300'
        : 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300'
    }`}
  >
    {published ? 'Published' : 'Draft'}
  </span>
);
