export function Select({ label, hint, children, ...props }) {
  return (
    <label className="block text-xs font-medium text-slate-700">
      <span className="block mb-1.5">{label}</span>
      <select
        className="w-full bg-white border border-slate-300 focus:border-[#27c45e] focus:ring-1 focus:ring-[#27c45e] rounded-xl text-sm text-slate-900 px-3.5 py-2.5 outline-none transition"
        {...props}
      >
        {children}
      </select>
      {hint && (
        <span className="block mt-1.5 font-normal text-slate-500">{hint}</span>
      )}
    </label>
  );
}
