import { useId } from "react";
import { SelectMenu } from "./SelectMenu";

export function Select({ label, hint, ...props }) {
  const id = useId();

  return (
    <div className="text-xs text-slate-700">
      <label htmlFor={id} className="block mb-1.5 font-medium">
        {label}
      </label>
      <SelectMenu
        id={id}
        aria-describedby={hint ? `${id}-hint` : undefined}
        className="w-full rounded-xl bg-surface border-slate-300 text-sm text-slate-900 px-3.5 py-2.5"
        {...props}
      />
      {hint && (
        <p id={`${id}-hint`} className="mt-1.5 text-slate-500">
          {hint}
        </p>
      )}
    </div>
  );
}
