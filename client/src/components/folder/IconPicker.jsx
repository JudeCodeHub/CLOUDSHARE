import { useState } from "react";
import { SearchIcon } from "lucide-react";
import { Input } from "../ui/Input";
import { Loader } from "../ui/Loader";
import ColorPicker from "./ColorPicker";
import { DEFAULT_LOOK, getIconLabel, searchIcons } from "./folderLook";
import { useAllIcons } from "./useAllIcons";

// There are almost 2000 icons, so more are added while scrolling
const PAGE_SIZE = 160;

// look: { icon, color }
const IconPicker = ({ look, onChange }) => {
  const icons = useAllIcons();
  const [search, setSearch] = useState("");
  const [limit, setLimit] = useState(PAGE_SIZE);
  const names = icons ? searchIcons(icons, search) : [];

  const handleSearch = (e) => {
    setSearch(e.target.value);
    setLimit(PAGE_SIZE);
  };

  const handleScroll = ({ currentTarget: list }) => {
    const left = list.scrollHeight - list.scrollTop - list.clientHeight;
    if (left < 200 && limit < names.length) setLimit(limit + PAGE_SIZE);
  };

  const renderIcon = (name) => {
    const Icon = icons[name];
    const isChosen = name === look.icon;
    return (
      <button
        key={name}
        type="button"
        aria-label={getIconLabel(name)}
        title={getIconLabel(name)}
        aria-pressed={isChosen}
        onClick={() => onChange({ ...look, icon: name })}
        className={`h-9 flex items-center justify-center rounded-lg cursor-pointer transition ${isChosen ? "bg-green-100 text-green-600" : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"}`}
      >
        <Icon className="size-4.5" />
      </button>
    );
  };

  return (
    <div className="p-3 border border-slate-200 rounded-xl animate-fade-in">
      <div className="flex items-center justify-between mb-3 text-xs font-medium">
        <span className="text-slate-700">Icon</span>
        <button
          type="button"
          onClick={() => onChange(DEFAULT_LOOK)}
          className="text-slate-500 hover:text-slate-900 cursor-pointer transition"
        >
          Reset
        </button>
      </div>
      <div className="relative flex items-center gap-2 mb-3">
        <Input
          icon={SearchIcon}
          aria-label="Search icons"
          placeholder="Search icons"
          value={search}
          onChange={handleSearch}
          // Enter would save the folder
          onKeyDown={(e) => e.key === "Enter" && e.preventDefault()}
        />
        <ColorPicker
          value={look.color}
          onChange={(color) => onChange({ ...look, color })}
        />
      </div>
      <div
        key={search}
        onScroll={handleScroll}
        className="h-52 overflow-y-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {!icons ? (
          <Loader size="md" className="py-16" />
        ) : names.length === 0 ? (
          <p className="py-16 text-center text-sm text-slate-500">
            No icons found
          </p>
        ) : (
          <div className="grid grid-cols-8 gap-1">
            {names.slice(0, limit).map(renderIcon)}
          </div>
        )}
      </div>
    </div>
  );
};

export default IconPicker;
