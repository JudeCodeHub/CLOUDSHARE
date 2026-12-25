// Shows a link to copy; a click selects all of it
export function LinkField({ label, url }) {
  return (
    <input
      readOnly
      aria-label={label}
      value={url}
      onFocus={(e) => e.target.select()}
      className="w-full bg-slate-50 border border-slate-300 focus:border-[#27c45e] rounded-xl text-sm text-slate-600 px-3.5 py-2.5 outline-none transition"
    />
  );
}
