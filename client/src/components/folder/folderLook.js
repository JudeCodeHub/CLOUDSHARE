export const DEFAULT_LOOK = { icon: "Folder", color: "green" };

// The server accepts the same names
export const FOLDER_COLORS = {
  violet: "#8b5cf6",
  indigo: "#6366f1",
  blue: "#3b82f6",
  sky: "#0ea5e9",
  teal: "#14b8a6",
  emerald: "#10b981",
  green: "var(--color-green-600)",
  amber: "#f59e0b",
  orange: "#f97316",
  red: "#ef4444",
  rose: "#f43f5e",
  pink: "#ec4899",
  fuchsia: "#d946ef",
  stone: "#78716c",
};

export const getFolderColor = (color) =>
  FOLDER_COLORS[color] ?? FOLDER_COLORS[DEFAULT_LOOK.color];

// Shown first in the picker, because they fit many folders
const POPULAR_ICONS = [
  ...["Folder", "Briefcase", "GraduationCap", "BookOpen", "Image", "Camera"],
  ...["Music", "Video", "FileText", "Receipt", "Wallet", "CreditCard"],
  ...["ChartPie", "Calendar", "User", "Users", "Heart", "Star"],
  ...["House", "Building", "Car", "Plane", "MapPin", "Globe"],
  ...["ShoppingCart", "Package", "Gift", "Gamepad2", "Dumbbell", "Stethoscope"],
  ...["Utensils", "Coffee", "Code", "Database", "Laptop", "Smartphone"],
  ...["Palette", "Megaphone", "Mail", "Lock", "Shield", "Key"],
  ...["Archive", "Cloud", "Rocket", "Lightbulb", "Trophy", "Bookmark"],
  ...["Tag", "Flag", "Leaf", "PawPrint", "Baby", "Layers"],
];

// "ShoppingCart" is "shopping cart"
export const getIconLabel = (name) =>
  name
    .replace(/([a-z])([A-Z0-9])|([A-Z])(?=[A-Z][a-z])/g, "$1$3 $2")
    .toLowerCase();

export const searchIcons = (icons, search) => {
  const words = search.toLowerCase().split(/\s+/).filter(Boolean);
  const names = [
    ...POPULAR_ICONS.filter((name) => icons[name]),
    ...Object.keys(icons).filter((name) => !POPULAR_ICONS.includes(name)),
  ];
  return names.filter((name) => {
    const label = getIconLabel(name);
    return words.every((word) => label.includes(word));
  });
};
