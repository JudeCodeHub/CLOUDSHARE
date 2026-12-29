// The order matters: Edge and Opera also call themselves Chrome, and Chrome calls itself Safari
const BROWSERS = [
  [/\bCloudShare\//, "CloudShare app"],
  [/\bEdg(e|A|iOS)?\//, "Edge"],
  [/\bOPR\//, "Opera"],
  [/\bSamsungBrowser\//, "Samsung Internet"],
  [/\b(Firefox|FxiOS)\//, "Firefox"],
  [/\b(Chrome|CriOS)\//, "Chrome"],
  [/\bSafari\//, "Safari"],
];

const SYSTEMS = [
  [/\biPhone\b/, "iPhone"],
  [/\biPad\b/, "iPad"],
  [/\bAndroid\b/, "Android"],
  [/\bWindows\b/, "Windows"],
  [/\bMac OS X\b/, "Mac"],
  [/\bCrOS\b/, "ChromeOS"],
  [/\bLinux\b/, "Linux"],
];

const findName = (rules, text) =>
  rules.find(([pattern]) => pattern.test(text))?.[1];

// Gives for example "Chrome on Windows", or null if nothing is known
export const describeDevice = (userAgent) => {
  const browser = findName(BROWSERS, userAgent ?? "");
  const system = findName(SYSTEMS, userAgent ?? "");
  if (browser && system) return `${browser} on ${system}`;
  return browser ?? system ?? null;
};

export const isPhoneOrTablet = (userAgent) =>
  /\b(iPhone|iPad|Android)\b/.test(userAgent ?? "");
