import { useState } from "react";
import { FOLDER_COLORS, getFolderColor } from "./folderLook";

const ColorPicker = ({ value, onChange }) => {
  const [isOpen, setIsOpen] = useState(false);

  const choose = (color) => {
    onChange(color);
    setIsOpen(false);
  };

  return (
    <div className="shrink-0">
      <button
        type="button"
        aria-label="Color"
        title="Color"
        aria-expanded={isOpen}
        onClick={() => setIsOpen(!isOpen)}
        className="size-10.5 flex items-center justify-center rounded-xl border border-slate-300 hover:bg-slate-100 cursor-pointer transition"
      >
        <span
          style={{ backgroundColor: getFolderColor(value) }}
          className="size-5 rounded-full"
        />
      </button>
      {isOpen && (
        <div className="absolute z-10 right-0 top-full mt-2 grid grid-cols-7 gap-2 p-3 bg-raised border border-slate-300 rounded-xl animate-fade-in">
          {Object.entries(FOLDER_COLORS).map(([name, color]) => (
            <button
              key={name}
              type="button"
              aria-label={name}
              title={name}
              aria-pressed={name === value}
              onClick={() => choose(name)}
              style={{ backgroundColor: color }}
              className={`size-6 rounded-full cursor-pointer hover:scale-110 transition ${name === value ? "outline-2 outline-offset-2 outline-slate-900" : ""}`}
            />
          ))}
        </div>
      )}
    </div>
  );
};

export default ColorPicker;
