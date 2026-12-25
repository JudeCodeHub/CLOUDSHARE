import { useEffect, useState } from "react";
import { CopyIcon } from "lucide-react";
import { toast } from "react-hot-toast";
import { copyShareLink, getShareUrl, formatDate } from "../../assets/assets";
import api, { getErrorMessage } from "../../config/api";
import { Button } from "../ui/Button";
import { Modal } from "../ui/Modal";
import { Loader } from "../ui/Loader";
import ShareForm from "./ShareForm";
import { LinkField } from "../ui/LinkField";

const describeShare = (share) => {
  const parts = [
    share.permission === "view" ? "View only" : "View and download",
  ];
  if (share.has_password) parts.push("Password on");
  if (share.max_downloads !== null) {
    parts.push(
      `${share.download_count} of ${share.max_downloads} downloads used`,
    );
  }
  if (share.expires_at) {
    const date = new Date(share.expires_at);
    const verb = date <= new Date() ? "Expired" : "Expires";
    parts.push(`${verb} ${formatDate(date)}`);
  }
  return parts.join(" · ");
};

const ShareModal = ({ item, kind, onClose }) => {
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [share, setShare] = useState(null);

  // An item has at most one link, so show it if it already exists
  useEffect(() => {
    let isCurrent = true;
    api
      .get("/api/shares")
      .then(({ data }) => {
        if (!isCurrent) return;
        setShare(
          data.shares.find(
            (s) => s.resource_type === kind && s.resource_id === item.id,
          ) || null,
        );
        setIsLoading(false);
      })
      .catch(() => {
        if (!isCurrent) return;
        toast.error("Failed to load sharing details");
        onClose();
      });
    return () => {
      isCurrent = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- mounted once per item
  }, []);

  const runAction = async (request, successMsg, errorMsg) => {
    setIsSaving(true);
    try {
      const { data } = await request();
      setShare(data.share ?? null);
      setIsEditing(false);
      toast.success(successMsg);
    } catch (error) {
      toast.error(getErrorMessage(error, errorMsg));
    } finally {
      setIsSaving(false);
    }
  };

  const handleSave = (settings) =>
    share
      ? runAction(
          () => api.patch(`/api/shares/${share.id}`, settings),
          "Link updated",
          "Failed to update link",
        )
      : runAction(
          () =>
            api.post("/api/shares", {
              resource_type: kind,
              resource_id: item.id,
              ...settings,
            }),
          "Share link created",
          "Failed to create link",
        );

  const handleRevoke = () =>
    runAction(
      () => api.delete(`/api/shares/${share.id}`),
      "Share link revoked",
      "Failed to revoke link",
    );

  const renderBody = () => {
    if (isLoading) {
      return <Loader size="md" className="py-12" />;
    }
    if (!share || isEditing) {
      return (
        <ShareForm
          kind={kind}
          share={share}
          isSaving={isSaving}
          onSubmit={handleSave}
          onCancel={share ? () => setIsEditing(false) : onClose}
        />
      );
    }
    return (
      <div className="space-y-5">
        <LinkField label="Share link" url={getShareUrl(share.token)} />
        <p className="text-xs text-slate-500">{describeShare(share)}</p>
        <div className="flex flex-wrap items-center justify-end gap-2">
          <Button
            variant="ghost"
            className="text-red-600!"
            onClick={handleRevoke}
            isLoading={isSaving}
          >
            Revoke
          </Button>
          <Button
            variant="ghost"
            onClick={() => setIsEditing(true)}
            disabled={isSaving}
          >
            Edit settings
          </Button>
          <Button icon={CopyIcon} onClick={() => copyShareLink(share.token)}>
            Copy link
          </Button>
        </div>
      </div>
    );
  };

  return (
    <Modal
      isOpen
      onClose={onClose}
      title={`${isEditing ? "Edit link for" : "Share"} "${item.name}"`}
    >
      {renderBody()}
    </Modal>
  );
};

export default ShareModal;
