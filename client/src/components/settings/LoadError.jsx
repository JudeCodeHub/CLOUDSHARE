import { Button } from "../ui/Button";

// Shown in place of the part of a page that didn't load
const LoadError = ({ what, onRetry }) => (
  <div className="flex flex-wrap items-center gap-3 text-sm text-slate-500">
    Couldn't load {what}.
    <Button variant="secondary" size="sm" onClick={onRetry}>
      Try again
    </Button>
  </div>
);

export default LoadError;
