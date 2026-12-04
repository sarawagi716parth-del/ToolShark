export interface MediaErrorAlertProps {
  message: string;
  reasonCode?: string | null;
}

export default function MediaErrorAlert({
  message,
  reasonCode,
}: MediaErrorAlertProps) {
  if (!message) return null;

  return (
    <div
      role="alert"
      className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800 space-y-1"
    >
      <p className="font-medium">{message}</p>
      {reasonCode && (
        <p className="font-mono text-[11px] text-red-700/90">
          Reason code: {reasonCode}
        </p>
      )}
    </div>
  );
}
