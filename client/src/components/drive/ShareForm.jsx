import { useState } from "react";
import { ChevronRightIcon, DownloadIcon, EyeIcon } from "lucide-react";
import { Button } from "../ui/Button";
import {
  ExpirySelect,
  getInitialExpiry,
  toExpiryDate,
} from "../ui/ExpirySelect";
import { SegmentedControl } from "../ui/SegmentedControl";
import { Select } from "../ui/Select";
import SharePasswordField from "./SharePasswordField";

const LIMITS = [1, 5, 10, 25];

const PERMISSIONS = [
  { value: "download", label: "View and download", icon: DownloadIcon },
  { value: "view", label: "View only", icon: EyeIcon },
];

const toLimitOption = (limit) => ({
  value: limit,
  label: limit === 1 ? "1 download (one-time link)" : `${limit} downloads`,
});

// The settings of a share link: a new one, or an existing one when share is set
const ShareForm = ({ kind, share, isSaving, onSubmit, onCancel }) => {
  const hasPassword = !!share?.has_password;
  const [permission, setPermission] = useState(share?.permission ?? "download");
  const [expiry, setExpiry] = useState(() =>
    getInitialExpiry(share?.expires_at),
  );
  const [limit, setLimit] = useState(share?.max_downloads ?? "");
  const [password, setPassword] = useState("");
  const [passwordAction, setPasswordAction] = useState(
    hasPassword ? "keep" : "change",
  );
  const [isExpanded, setIsExpanded] = useState(
    hasPassword || (share?.max_downloads ?? null) !== null,
  );

  const canLimit = kind === "file" && permission === "download";
  const limits =
    LIMITS.includes(limit) || limit === ""
      ? LIMITS
      : [...LIMITS, limit].sort((a, b) => a - b);

  const handleSubmit = (e) => {
    e.preventDefault();
    onSubmit({
      permission,
      expires_at: toExpiryDate(expiry, share?.expires_at),
      max_downloads: canLimit && limit !== "" ? limit : null,
      // Left out, the server keeps the current password
      ...(passwordAction !== "keep" && {
        password: (passwordAction === "change" && password) || null,
      }),
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <SegmentedControl
        label="Anyone with the link can"
        options={PERMISSIONS}
        value={permission}
        onChange={setPermission}
      />
      <ExpirySelect
        label="Link expires"
        currentDate={share?.expires_at}
        value={expiry}
        onChange={setExpiry}
      />

      <button
        type="button"
        aria-expanded={isExpanded}
        onClick={() => setIsExpanded(!isExpanded)}
        className="flex items-center gap-1.5 text-sm font-medium text-slate-700 hover:text-green-600 transition"
      >
        <ChevronRightIcon
          className={`size-4 transition-transform ${isExpanded ? "rotate-90" : ""}`}
        />
        More options
      </button>

      {isExpanded && (
        <div className="space-y-4 animate-fade-in">
          <SharePasswordField
            hasPassword={hasPassword}
            action={passwordAction}
            onActionChange={setPasswordAction}
            password={password}
            onPasswordChange={setPassword}
          />
          {canLimit && (
            <Select
              label="Download limit"
              value={limit}
              options={[
                { value: "", label: "No limit" },
                ...limits.map(toLimitOption),
              ]}
              onChange={setLimit}
              hint={
                limit !== "" &&
                "Visitors won't see a preview, because it could be saved without counting."
              }
            />
          )}
        </div>
      )}

      <div className="flex items-center justify-end gap-3 pt-2">
        <Button variant="ghost" onClick={onCancel} disabled={isSaving}>
          Cancel
        </Button>
        <Button type="submit" isLoading={isSaving}>
          {share ? "Save changes" : "Create link"}
        </Button>
      </div>
    </form>
  );
};

export default ShareForm;
