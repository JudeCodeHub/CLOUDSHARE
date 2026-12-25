import { useId } from "react";

// Shows all choices side by side, for when there are only two or three
export function SegmentedControl({ label, options, value, onChange }) {
  const name = useId();
  const selectedIndex = options.findIndex((option) => option.value === value);

  return (
    <fieldset>
      <legend className="mb-1.5 text-xs font-medium text-slate-700">
        {label}
      </legend>
      <div className="p-1 bg-surface border border-slate-300 rounded-xl">
        <div className="relative flex">
          <div
            aria-hidden="true"
            style={{
              width: `${100 / options.length}%`,
              transform: `translateX(${selectedIndex * 100}%)`,
            }}
            className="absolute inset-y-0 left-0 rounded-lg bg-brand transition-transform duration-300 ease-out"
          />
          {options.map(({ value: optionValue, label: text, icon: Icon }) => (
            <label
              key={optionValue}
              className={`relative flex-1 basis-0 flex items-center justify-center gap-2 px-2 py-2 rounded-lg text-sm font-medium text-center cursor-pointer transition-colors duration-300 has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-green-500 ${
                optionValue === value
                  ? "text-white"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <input
                type="radio"
                name={name}
                value={optionValue}
                checked={optionValue === value}
                onChange={() => onChange(optionValue)}
                className="sr-only"
              />
              <Icon className="size-4 shrink-0" />
              {text}
            </label>
          ))}
        </div>
      </div>
    </fieldset>
  );
}
