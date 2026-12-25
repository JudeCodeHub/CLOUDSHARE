// A circle that fills up, with the percentage inside
export function ProgressRing({ percentage, label }) {
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={percentage}
      className="relative size-10 shrink-0"
    >
      <svg viewBox="0 0 40 40" className="size-full -rotate-90">
        <circle
          cx="20"
          cy="20"
          r="17.5"
          fill="none"
          strokeWidth="3"
          className="stroke-slate-200"
        />
        <circle
          cx="20"
          cy="20"
          r="17.5"
          fill="none"
          strokeWidth="3"
          pathLength="100"
          strokeDasharray="100"
          strokeDashoffset={100 - percentage}
          className="stroke-green-500 transition-[stroke-dashoffset] duration-300 ease-out"
        />
      </svg>
      <span className="absolute inset-0 flex items-center justify-center text-[10px] font-bold text-slate-700 tabular-nums">
        {percentage}%
      </span>
    </div>
  );
}
