import { addDays } from "date-fns";
import { Select } from "./Select";
import { formatDate } from "../../assets/assets";

const isPast = (date) => new Date(date) <= new Date();

// The first choice for an existing date: "keep" it, or a week if it has passed
export const getInitialExpiry = (date) => {
  if (!date) return "";
  return isPast(date) ? "7" : "keep";
};

// Turns a choice into a date: "" is never, a number is that many days from now
export const toExpiryDate = (choice, currentDate) => {
  if (choice === "keep") return currentDate;
  return choice ? addDays(new Date(), Number(choice)).toISOString() : null;
};

export function ExpirySelect({ currentDate, neverLabel = "Never", ...props }) {
  const canKeep = currentDate && !isPast(currentDate);
  const options = [
    ...(canKeep
      ? [{ value: "keep", label: `On ${formatDate(currentDate)}` }]
      : []),
    { value: "", label: neverLabel },
    { value: "1", label: "After 1 day" },
    { value: "7", label: "After 7 days" },
    { value: "30", label: "After 30 days" },
  ];

  return <Select options={options} {...props} />;
}
