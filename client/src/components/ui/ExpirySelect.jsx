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
  return (
    <Select {...props}>
      {currentDate && !isPast(currentDate) && (
        <option value="keep">On {formatDate(currentDate)}</option>
      )}
      <option value="">{neverLabel}</option>
      <option value="1">After 1 day</option>
      <option value="7">After 7 days</option>
      <option value="30">After 30 days</option>
    </Select>
  );
}
