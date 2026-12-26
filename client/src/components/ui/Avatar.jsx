import { useState } from "react";
import { UserIcon } from "lucide-react";

// The user's picture, or the first letter of the name while there is none
export function Avatar({ user, className = "size-9 text-sm" }) {
  const [failedUrl, setFailedUrl] = useState(null);
  const url = user?.avatar_url;

  return (
    <span
      className={`shrink-0 flex items-center justify-center overflow-hidden rounded-full bg-green-600 dark:bg-brand text-white font-semibold ${className}`}
    >
      {url && url !== failedUrl ? (
        <img
          src={url}
          alt=""
          onError={() => setFailedUrl(url)}
          className="size-full object-cover"
        />
      ) : (
        user?.name?.charAt(0).toUpperCase() || <UserIcon className="size-4" />
      )}
    </span>
  );
}
