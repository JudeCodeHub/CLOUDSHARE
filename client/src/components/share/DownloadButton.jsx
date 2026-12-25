import { useState } from "react";
import { DownloadIcon } from "lucide-react";
import { toast } from "react-hot-toast";
import api, { getErrorMessage } from "../../config/api";
import { Button } from "../ui/Button";

// Asks the server for a link on click, because that is when a download counts
const DownloadButton = ({ token, file, disabled, onDownload, onUsedUp }) => {
  const [isLoading, setIsLoading] = useState(false);

  const handleClick = async () => {
    setIsLoading(true);
    try {
      const { data } = await api.post(`/api/shares/access/${token}/download`, {
        file_id: file.id,
      });
      // The server marks this url as a download, so the page stays open
      window.location.assign(data.download_url);
      onDownload(data.downloads_left);
    } catch (error) {
      const message = getErrorMessage(error, "Failed to download");
      if (error?.response?.status === 410) onUsedUp(message);
      else toast.error(message);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Button
      size="sm"
      icon={DownloadIcon}
      className="shrink-0"
      isLoading={isLoading}
      disabled={disabled}
      onClick={handleClick}
      aria-label={`Download ${file.name}`}
    >
      Download
    </Button>
  );
};

export default DownloadButton;
