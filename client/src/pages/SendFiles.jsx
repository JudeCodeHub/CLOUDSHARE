import { useEffect, useState } from "react";
import { CircleCheckIcon, InboxIcon } from "lucide-react";
import { useParams } from "react-router-dom";
import { pluralizeFiles } from "../assets/assets";
import api, { getErrorMessage } from "../config/api";
import { usePageTitle } from "../hooks/usePageTitle";
import PublicLayout from "../components/layout/PublicLayout";
import SendFilesForm from "../components/requests/SendFilesForm";
import { Button } from "../components/ui/Button";
import { EmptyState } from "../components/ui/EmptyState";
import { Spinner } from "../components/ui/Spinner";

const ThankYou = ({ sent, ownerName, onSendMore }) => (
  <div className="w-full max-w-lg p-5 sm:p-8 bg-surface border border-slate-200 rounded-3xl animate-fade-in text-center">
    <CircleCheckIcon className="size-12 mx-auto mb-4 text-green-600" />
    <h1 className="text-xl font-medium text-slate-900">
      Thank you, {sent.name.trim()}
    </h1>
    <p className="mt-1 mb-6 text-sm text-slate-500">
      {pluralizeFiles(sent.count)} sent to {ownerName}.
    </p>
    <Button variant="secondary" onClick={onSendMore}>
      Send more files
    </Button>
  </div>
);

// Public page behind a file request, which works without an account
const SendFiles = () => {
  const { token } = useParams();
  const [request, setRequest] = useState(null);
  const [closedMessage, setClosedMessage] = useState(null);
  const [sent, setSent] = useState({ name: "", count: 0 });
  usePageTitle(request?.title ?? "Send files");

  useEffect(() => {
    let isCurrent = true;
    api
      .get(`/api/requests/access/${token}`)
      .then(({ data }) => isCurrent && setRequest(data))
      .catch(
        (error) =>
          isCurrent &&
          setClosedMessage(
            getErrorMessage(error, "This page could not be opened"),
          ),
      );
    return () => {
      isCurrent = false;
    };
  }, [token]);

  const renderContent = () => {
    if (closedMessage) {
      return (
        <EmptyState
          icon={InboxIcon}
          title="Can't send files here"
          description={`${closedMessage}. Ask the person who sent you the link.`}
        />
      );
    }
    if (!request) return <Spinner size="lg" />;
    if (sent.count > 0) {
      return (
        <ThankYou
          sent={sent}
          ownerName={request.owner.name}
          onSendMore={() => setSent({ ...sent, count: 0 })}
        />
      );
    }
    return (
      <SendFilesForm
        token={token}
        request={request}
        defaultName={sent.name}
        onSent={setSent}
        onClosed={setClosedMessage}
      />
    );
  };

  return <PublicLayout>{renderContent()}</PublicLayout>;
};

export default SendFiles;
