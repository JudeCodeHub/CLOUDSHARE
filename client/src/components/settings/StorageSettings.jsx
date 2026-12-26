import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { formatBytes, pluralizeFiles } from "../../assets/assets";
import api from "../../config/api";
import { useApp } from "../../context/AppContext";
import { Button } from "../ui/Button";
import { Loader } from "../ui/Loader";
import SettingsCard from "./SettingsCard";

const KINDS = {
  images: { label: "Images", color: "bg-green-500" },
  videos: { label: "Videos", color: "bg-purple-500" },
  documents: { label: "Documents", color: "bg-sky-500" },
  other: { label: "Other files", color: "bg-amber-500" },
};

const StorageSettings = () => {
  const { user, refreshUser } = useApp();
  const [storage, setStorage] = useState(null); // { kinds, trashed_size }
  const [hasError, setHasError] = useState(false);
  const { storage_used: used, storage_limit: limit } = user;

  const loadStorage = useCallback(
    () =>
      api
        .get("/api/auth/storage")
        .then(({ data }) => {
          setStorage(data);
          setHasError(false);
        })
        .catch(() => setHasError(true)),
    [],
  );

  useEffect(() => {
    loadStorage();
    // So that the total matches the parts
    refreshUser();
  }, [loadStorage, refreshUser]);

  const renderDetails = () => {
    if (hasError) {
      return (
        <div className="flex flex-wrap items-center gap-3 text-sm text-slate-500">
          Couldn't load your storage.
          <Button variant="secondary" size="sm" onClick={loadStorage}>
            Try again
          </Button>
        </div>
      );
    }
    if (!storage) return <Loader className="py-6" />;
    return (
      <>
        <div
          aria-hidden="true"
          className="flex h-3 overflow-hidden rounded-full bg-slate-200"
        >
          {storage.kinds.map(({ kind, size }) => (
            <div
              key={kind}
              className={KINDS[kind].color}
              style={{ width: `${(size / Math.max(limit, used)) * 100}%` }}
            />
          ))}
        </div>
        <ul className="mt-4 divide-y divide-slate-200">
          {storage.kinds.map(({ kind, size, file_count }) => (
            <li key={kind} className="flex items-center gap-3 py-3 text-sm">
              <span
                className={`size-2.5 shrink-0 rounded-full ${KINDS[kind].color}`}
              />
              <span className="flex-1 font-medium text-slate-900">
                {KINDS[kind].label}
              </span>
              <span className="text-slate-500">
                {pluralizeFiles(file_count)}
              </span>
              <span className="w-24 text-right font-medium text-slate-900">
                {formatBytes(size)}
              </span>
            </li>
          ))}
        </ul>
        {storage.trashed_size > 0 && (
          <p className="mt-3 text-sm text-slate-500">
            {formatBytes(storage.trashed_size)} of this is in the trash.{" "}
            <Link
              to="/trash"
              className="font-medium text-green-600 hover:underline"
            >
              Open trash
            </Link>
          </p>
        )}
      </>
    );
  };

  return (
    <SettingsCard
      title={`${formatBytes(used)} of ${formatBytes(limit)} used`}
      description={`${formatBytes(Math.max(0, limit - used))} free`}
    >
      {renderDetails()}
    </SettingsCard>
  );
};

export default StorageSettings;
