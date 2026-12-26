import { useRef, useState } from "react";
import { CameraIcon } from "lucide-react";
import { toast } from "react-hot-toast";
import { formatDate } from "../../assets/assets";
import api, { getErrorMessage } from "../../config/api";
import { useApp } from "../../context/AppContext";
import { useAvatarUpload } from "../../hooks/useAvatarUpload";
import { Avatar } from "../ui/Avatar";
import { Button } from "../ui/Button";
import { Input } from "../ui/Input";
import { PictureInput } from "../ui/PictureInput";
import SettingsCard from "./SettingsCard";

const ProfileSettings = () => {
  const { user, setUser } = useApp();
  const { isSaving: isSavingPicture, uploadAvatar } = useAvatarUpload();
  const pictureInputRef = useRef(null);
  const [name, setName] = useState(user.name);
  const [error, setError] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const newName = name.trim();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setIsSaving(true);
    try {
      const { data } = await api.patch("/api/auth/profile", { name: newName });
      setUser(data.user);
      setName(data.user.name);
      toast.success("Name saved");
    } catch (err) {
      setError(getErrorMessage(err, "Failed to save your name"));
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <>
      <SettingsCard>
        <PictureInput inputRef={pictureInputRef} onSelect={uploadAvatar} />
        <div className="flex flex-wrap items-center gap-4">
          <Avatar user={user} className="size-16 text-2xl" />
          <div className="flex-1 basis-40 min-w-0">
            <p className="font-medium text-slate-900 truncate">{user.name}</p>
            <p className="text-sm text-slate-500">
              Member since {formatDate(user.created_at)}
            </p>
          </div>
          <Button
            variant="secondary"
            icon={CameraIcon}
            isLoading={isSavingPicture}
            onClick={() => pictureInputRef.current.click()}
          >
            {user.avatar_url ? "Change picture" : "Add picture"}
          </Button>
        </div>
      </SettingsCard>

      <SettingsCard title="Your details">
        <form onSubmit={handleSubmit} className="max-w-md space-y-4">
          <Input
            label="Name"
            autoComplete="name"
            maxLength={100}
            value={name}
            onChange={(e) => setName(e.target.value)}
            error={error}
            required
          />
          <Input
            label="Email (can't be changed)"
            type="email"
            value={user.email}
            className="opacity-60 cursor-not-allowed"
            disabled
          />
          <Button
            type="submit"
            isLoading={isSaving}
            disabled={!newName || newName === user.name}
          >
            Save
          </Button>
        </form>
      </SettingsCard>
    </>
  );
};

export default ProfileSettings;
