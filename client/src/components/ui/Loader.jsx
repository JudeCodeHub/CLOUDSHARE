import { Spinner } from "./Spinner";

export function Loader({ size = "lg", className = "py-24" }) {
  return (
    <div className={`flex justify-center ${className}`}>
      <Spinner size={size} />
    </div>
  );
}
