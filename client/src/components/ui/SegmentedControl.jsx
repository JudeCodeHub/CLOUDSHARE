import { useId } from "react";

// Shows all choices side by side, for when there are only two or three
export function SegmentedControl({
  label,
  options,
  value,
  onChange,
  isIconOnly = false,
  isLabelHidden = isIconOnly,
}) {
  const name = useId();
  const selectedIndex = options.findIndex((option) => option.value === value);

  return (
    <fieldset>
      <legend
        className={
          isLabelHidden
            ? "sr-only"
            : "mb-1.5 text-xs font-medium text-slate-700"
        }
      >
        {label}
      </legend>
      <div
        className={`bg-surface border border-slate-300 ${isIconOnly ? "p-0.5 rounded-lg" : "p-1 rounded-xl"}`}
      >
        <div className="relative flex">
          <div
            aria-hidden="true"
            style={{
              width: `${100 / options.length}%`,
              transform: `translateX(${selectedIndex * 100}%)`,
            }}
            className={`absolute inset-y-0 left-0 bg-brand transition-transform duration-300 ease-out ${isIconOnly ? "rounded-md" : "rounded-lg"}`}
          />
          {options.map(({ value: optionValue, label: text, icon: Icon }) => (
            <label
              key={optionValue}
              title={isIconOnly ? text : undefined}
              className={`relative flex-1 basis-0 flex items-center justify-center gap-2 rounded-lg text-sm font-medium text-center cursor-pointer transition-colors duration-300 has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-green-500 ${isIconOnly ? "px-2.5 py-[7px]" : "p-2"} ${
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
              {Icon && <Icon className="size-4 shrink-0" />}
              <span className={isIconOnly ? "sr-only" : ""}>{text}</span>
            </label>
          ))}
        </div>
      </div>
    </fieldset>
  );
}
