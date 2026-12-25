export function Detail({ label, children }) {
  return (
    <p>
      {label}: <span className="font-medium text-slate-900">{children}</span>
    </p>
  );
}
