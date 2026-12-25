// From Uiverse.io by thekuntal49 - https://uiverse.io/thekuntal49/unlucky-snake-95
// MIT License, Copyright (c) thekuntal49 (Kuntal Kargupta)
export function PercentageBar({ percentage, label }) {
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={percentage}
      className="relative w-full h-8 overflow-hidden border-3 border-green-500 bg-green-50"
    >
      <div
        className="absolute inset-y-0 left-0 bg-green-400 dark:bg-brand transition-[width] duration-300 ease-in-out"
        style={{ width: `${percentage}%` }}
      />
      <span className="absolute inset-0 flex items-center justify-center font-bold text-green-950 dark:text-white tabular-nums">
        {percentage}%
      </span>
    </div>
  );
}
