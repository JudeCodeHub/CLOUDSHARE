import { Input } from "../ui/Input";

const TextButton = (props) => (
  <button
    type="button"
    className="font-medium text-green-600 hover:text-green-700 hover:underline"
    {...props}
  />
);

// action says what happens to a saved password: "keep", "change" or "remove"
const SharePasswordField = ({
  hasPassword,
  action,
  onActionChange,
  password,
  onPasswordChange,
}) => {
  if (action === "change") {
    return (
      <div>
        <Input
          label={hasPassword ? "New password" : "Password (optional)"}
          type="password"
          autoComplete="new-password"
          minLength={4}
          placeholder="At least 4 characters"
          value={password}
          onChange={(e) => onPasswordChange(e.target.value)}
          required={hasPassword}
        />
        {hasPassword && (
          <p className="mt-1.5 text-xs">
            <TextButton onClick={() => onActionChange("keep")}>
              Keep current password
            </TextButton>
          </p>
        )}
      </div>
    );
  }
  return (
    <div className="text-xs">
      <p className="mb-1.5 font-medium text-slate-700">Password</p>
      <p className="flex items-center gap-3 text-slate-500">
        {action === "keep" ? (
          <>
            <span>Password is on</span>
            <TextButton onClick={() => onActionChange("change")}>
              Change
            </TextButton>
            <TextButton onClick={() => onActionChange("remove")}>
              Remove
            </TextButton>
          </>
        ) : (
          <>
            <span>Will be removed when you save</span>
            <TextButton onClick={() => onActionChange("keep")}>Undo</TextButton>
          </>
        )}
      </p>
    </div>
  );
};

export default SharePasswordField;
