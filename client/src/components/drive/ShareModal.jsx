import { useEffect, useState } from "react";
import { addDays, format } from "date-fns";
import { CopyIcon, LinkIcon } from "lucide-react";
import { toast } from "react-hot-toast";
import { copyShareLink, getShareUrl } from "../../assets/assets";
import api from "../../config/api";
import { Button } from "../ui/Button";
import { Modal } from "../ui/Modal";
import { Spinner } from "../ui/Spinner";

const selectStyle =
  "w-full bg-white border border-slate-300 focus:border-[#27c45e] focus:ring-1 focus:ring-[#27c45e] rounded-xl text-sm text-slate-900 px-3.5 py-2.5 outline-none transition";

const ShareModal = ({ item, kind, onClose }) => {
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [share, setShare] = useState(null);
  const [permission, setPermission] = useState("download");
  const [expiryDays, setExpiryDays] = useState("");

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
    // The modal is mounted once per item, so load its link only once
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleCreate = async () => {
    setIsSaving(true);
    try {
      const { data } = await api.post("/api/shares", {
        resource_type: kind,
        resource_id: item.id,
        permission,
        expires_at: expiryDays
          ? addDays(new Date(), Number(expiryDays)).toISOString()
          : null,
      });
      setShare(data.share);
      toast.success("Share link created");
    } catch (error) {
      toast.error(error?.response?.data?.error || "Failed to create link");
    } finally {
      setIsSaving(false);
    }
  };

  const handleRevoke = async () => {
    setIsSaving(true);
    try {
      await api.delete(`/api/shares/${share.id}`);
      setShare(null);
      toast.success("Share link revoked");
    } catch (error) {
      toast.error(error?.response?.data?.error || "Failed to revoke link");
    } finally {
      setIsSaving(false);
    }
  };

  const renderBody = () => {
    if (isLoading) {
      return (
        <div className="flex justify-center py-12">
          <Spinner />
        </div>
      );
    }

    if (share) {
      return (
        <div className="space-y-5">
          <input
            readOnly
            aria-label="Share link"
            value={getShareUrl(share.token)}
            onFocus={(e) => e.target.select()}
            className={`${selectStyle} bg-slate-50 text-slate-600`}
          />
          <p className="text-xs text-slate-500">
            Anyone with this link can{" "}
            {share.permission === "view" ? "view" : "view and download"} this{" "}
            {kind}.{" "}
            {share.expires_at
              ? `${new Date(share.expires_at) <= new Date() ? "Expired" : "Expires"} on ${format(new Date(share.expires_at), "MMM d, yyyy")}.`
              : "It never expires."}
          </p>
          <div className="flex items-center justify-end gap-3">
            <Button
              variant="ghost"
              className="text-red-600 hover:text-red-700"
              onClick={handleRevoke}
              isLoading={isSaving}
            >
              Revoke link
            </Button>
            <Button icon={CopyIcon} onClick={() => copyShareLink(share.token)}>
              Copy link
            </Button>
          </div>
        </div>
      );
    }

    return (
      <div className="space-y-4">
        <label className="block text-xs font-medium text-slate-700">
          <span className="block mb-1.5">Anyone with the link can</span>
          <select
            value={permission}
            onChange={(e) => setPermission(e.target.value)}
            className={selectStyle}
          >
            <option value="download">View and download</option>
            <option value="view">View only</option>
          </select>
        </label>
        <label className="block text-xs font-medium text-slate-700">
          <span className="block mb-1.5">Link expires</span>
          <select
            value={expiryDays}
            onChange={(e) => setExpiryDays(e.target.value)}
            className={selectStyle}
          >
            <option value="">Never</option>
            <option value="1">After 1 day</option>
            <option value="7">After 7 days</option>
            <option value="30">After 30 days</option>
          </select>
        </label>
        <div className="flex items-center justify-end gap-3 pt-2">
          <Button variant="ghost" onClick={onClose} disabled={isSaving}>
            Cancel
          </Button>
          <Button icon={LinkIcon} onClick={handleCreate} isLoading={isSaving}>
            Create link
          </Button>
        </div>
      </div>
    );
  };

  return (
    <Modal isOpen onClose={onClose} title={`Share "${item.name}"`}>
      {renderBody()}
    </Modal>
  );
};

export default ShareModal;
