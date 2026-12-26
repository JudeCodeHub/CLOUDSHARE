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
import SettingsRow from "./SettingsRow";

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
      <SettingsRow
        title="Picture"
        description="A JPG, PNG or WebP up to 10 MB."
      >
        <PictureInput inputRef={pictureInputRef} onSelect={uploadAvatar} />
        <div className="flex items-center gap-4">
          <Avatar user={user} className="size-12 text-lg" />
          <Button
            variant="secondary"
            icon={CameraIcon}
            isLoading={isSavingPicture}
            onClick={() => pictureInputRef.current.click()}
          >
            {user.avatar_url ? "Change picture" : "Add picture"}
          </Button>
        </div>
      </SettingsRow>
      <SettingsRow
        title="Name"
        description="People see it when you send them a file request."
      >
        <form
          onSubmit={handleSubmit}
          className="flex items-start gap-3 max-w-xl"
        >
          <Input
            aria-label="Name"
            autoComplete="name"
            maxLength={100}
            value={name}
            onChange={(e) => setName(e.target.value)}
            error={error}
            required
          />
          <Button
            type="submit"
            isLoading={isSaving}
            disabled={!newName || newName === user.name}
            className="h-10.5"
          >
            Save
          </Button>
        </form>
      </SettingsRow>
      <SettingsRow
        title="Email"
        description="You log in with it. It can't be changed."
      >
        <p className="text-sm text-slate-900 break-all">{user.email}</p>
      </SettingsRow>
      <SettingsRow title="Member since">
        <p className="text-sm text-slate-900">{formatDate(user.created_at)}</p>
      </SettingsRow>
    </>
  );
};

export default ProfileSettings;
