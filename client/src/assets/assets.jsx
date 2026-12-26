import {
  FileTextIcon,
  ImageIcon,
  FilmIcon,
  MusicIcon,
  FileArchiveIcon,
  FileSpreadsheetIcon,
  FileCodeIcon,
  FileIcon,
} from "lucide-react";
import { format } from "date-fns";
import { toast } from "react-hot-toast";

export const formatDate = (date) => format(new Date(date), "MMM d, yyyy");

export const formatDateTime = (date) =>
  format(new Date(date), "MMM d, yyyy, h:mm a");

export const pluralizeFiles = (count) =>
  `${count} ${count === 1 ? "file" : "files"}`;

// The first order is used when a field is chosen
export const SORT_FIELDS = [
  {
    value: "name",
    label: "Name",
    orders: [
      { value: "asc", label: "A to Z" },
      { value: "desc", label: "Z to A" },
    ],
  },
  {
    value: "date",
    label: "Date",
    orders: [
      { value: "desc", label: "Newest first" },
      { value: "asc", label: "Oldest first" },
    ],
  },
  {
    value: "size",
    label: "Size",
    orders: [
      { value: "desc", label: "Largest first" },
      { value: "asc", label: "Smallest first" },
    ],
  },
];

// For example "1.25 MB"
export function formatBytes(bytes, decimals = 2) {
  const num = Number(bytes);
  if (!num || num === 0) return "0 Bytes";
  const k = 1024;
  const dm = decimals < 0 ? 0 : decimals;
  const sizes = ["Bytes", "KB", "MB", "GB", "TB"];
  const i = Math.floor(Math.log(num) / Math.log(k));
  return parseFloat((num / Math.pow(k, i)).toFixed(dm)) + " " + sizes[i];
}

const ICON_RULES = [
  {
    test: (m) => m.startsWith("image/"),
    Icon: ImageIcon,
    color: "text-emerald-500",
  },
  {
    test: (m) => m.startsWith("video/"),
    Icon: FilmIcon,
    color: "text-purple-500",
  },
  {
    test: (m) => m.startsWith("audio/"),
    Icon: MusicIcon,
    color: "text-pink-500",
  },
  {
    test: (m) => m === "application/pdf",
    Icon: FileTextIcon,
    color: "text-red-500",
  },
  {
    test: (m) => /(zip|tar|rar|compressed)/i.test(m),
    Icon: FileArchiveIcon,
    color: "text-amber-500",
  },
  {
    test: (m) => /(excel|spreadsheet|csv)/i.test(m),
    Icon: FileSpreadsheetIcon,
    color: "text-emerald-500",
  },
  {
    test: (m) => /(json|javascript|html|css|xml)/i.test(m),
    Icon: FileCodeIcon,
    color: "text-cyan-500",
  },
];

export function getFileIcon(mime_type, className = "size-6") {
  if (!mime_type) return <FileIcon className={`${className} text-green-500`} />;
  const match = ICON_RULES.find((r) => r.test(mime_type));
  const Icon = match ? match.Icon : FileIcon;
  const color = match ? match.color : "text-green-500";
  return <Icon className={`${className} ${color}`} />;
}

export const getShareUrl = (token) => `${window.location.origin}/s/${token}`;
export const getRequestUrl = (token) => `${window.location.origin}/r/${token}`;

export const copyLink = async (url) => {
  try {
    await navigator.clipboard.writeText(url);
    toast.success("Link copied to clipboard!");
  } catch {
    toast.error("Could not copy the link");
  }
};

export const copyShareLink = (token) => copyLink(getShareUrl(token));

// getItem picks the object with the name and size, if the list wraps it
export function filterAndSort(list, query, sortBy, getItem = (entry) => entry) {
  const q = query.trim().toLowerCase();
  const [key, direction] = sortBy.split("_");
  const sign = direction === "desc" ? -1 : 1;
  const byName = (a, b) => getItem(a).name.localeCompare(getItem(b).name);
  const getDate = (entry) =>
    new Date(getItem(entry).created_at ?? entry.created_at);
  const compare = {
    name: byName,
    date: (a, b) => getDate(a) - getDate(b),
    // Folders have no size, so they fall back to name order
    size: (a, b) =>
      (Number(getItem(a).size) || 0) - (Number(getItem(b).size) || 0),
  }[key];
  return list
    .filter((entry) => getItem(entry).name.toLowerCase().includes(q))
    .sort((a, b) => sign * compare(a, b) || byName(a, b));
}
