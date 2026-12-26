import { formatBytes } from "./assets";

const MB = 1024 ** 2;
const GB = 1024 ** 3;

// Payments are not built yet, so only the free plan can be used
export const PLANS = [
  {
    id: "free",
    name: "Free",
    text: "For your own files",
    price: { monthly: 0, yearly: 0 },
    limits: { storage: GB, fileSize: 100 * MB, aiRequests: 10, requests: 2 },
    isAvailable: true,
  },
  {
    id: "standard",
    name: "Standard",
    text: "For people who share a lot",
    price: { monthly: 5, yearly: 4 },
    limits: {
      storage: 50 * GB,
      fileSize: 500 * MB,
      aiRequests: 50,
      requests: 20,
    },
  },
  {
    id: "pro",
    name: "Pro",
    text: "For big files and daily work",
    price: { monthly: 12, yearly: 10 },
    limits: {
      storage: 200 * GB,
      fileSize: 2 * GB,
      aiRequests: 200,
      requests: Infinity,
    },
  },
];

// Everyone is on the free plan until payments are built
export const getCurrentPlan = () => PLANS[0];

export const describeLimits = ({ storage, fileSize, aiRequests, requests }) => [
  `${formatBytes(storage)} of storage`,
  `Files up to ${formatBytes(fileSize)}`,
  `${aiRequests} AI requests a day`,
  requests === Infinity
    ? "Unlimited file requests"
    : `${requests} open file requests`,
];
