import { OWNER_LOCKED_PDF_ERROR } from '../../lib/pdf/pdfLockMessage';

const LINK_TARGET = 'PDF to JPG';

export function PdfErrorText({ message }: { message: string }) {
  if (!message.includes(OWNER_LOCKED_PDF_ERROR)) {
    return <>{message}</>;
  }
  const idx = message.lastIndexOf(LINK_TARGET);
  if (idx < 0) {
    return <>{message}</>;
  }
  const before = message.slice(0, idx);
  const after = message.slice(idx + LINK_TARGET.length);
  return (
    <>
      {before}
      <a
        href="/pdf/pdf-to-jpg/"
        className="underline font-semibold hover:text-red-900 focus-visible:outline-2 focus-visible:outline-sky-600 rounded"
      >
        {LINK_TARGET}
      </a>
      {after}
    </>
  );
}

export default function PdfErrorAlert({ message }: { message: string }) {
  return (
    <div
      role="alert"
      className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700"
    >
      <PdfErrorText message={message} />
    </div>
  );
}
