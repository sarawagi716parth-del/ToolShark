import type { MediaCapabilities } from '../../lib/media/audioPlan';

export interface MediaSupportNoticeProps {
  capabilities: MediaCapabilities | null;
}

export default function MediaSupportNotice({
  capabilities,
}: MediaSupportNoticeProps) {
  if (!capabilities || capabilities.webCodecs) {
    return null;
  }

  return (
    <div
      role="alert"
      className="rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-950"
    >
      <p className="font-semibold">
        Your browser can&apos;t process video and audio on this device. Please use the latest Chrome or Edge, or Safari on a Mac.
      </p>
    </div>
  );
}
