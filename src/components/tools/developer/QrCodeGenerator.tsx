import QRCode from 'qrcode';
import { withToolErrorBoundary } from '../../ui/ToolErrorBoundary';
import { useEffect, useId, useMemo, useRef, useState } from 'react';
import {
  buildContactQrPayload,
  buildUpiQrPayload,
  buildWifiQrPayload,
  evaluateQrContrast,
  type QrErrorCorrection,
  type WifiSecurity,
} from '../../../lib/developer/qr-code-generator';
import { checkSizeLimit, downloadBytes, downloadText } from '../../../lib/shared/download';
import CopyButton from '../../ui/CopyButton';
import NumberField from '../../ui/NumberField';
import SegmentedToggle from '../../ui/SegmentedToggle';
import SelectField from '../../ui/SelectField';
import TextAreaField from '../../ui/TextAreaField';

type QrTab = 'text' | 'wifi' | 'contact' | 'upi';

function QrCodeGenerator() {
  const ssidId = useId();
  const wifiPassId = useId();
  const firstId = useId();
  const lastId = useId();
  const phoneId = useId();
  const emailId = useId();
  const orgId = useId();
  const upiIdInput = useId();
  const payeeId = useId();
  const upiAmountId = useId();
  const upiNoteId = useId();
  const fgColorId = useId();
  const bgColorId = useId();

  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const [tab, setTab] = useState<QrTab>('text');
  const [textInput, setTextInput] = useState('https://toolshark.local');

  // Wi-Fi
  const [ssid, setSsid] = useState('');
  const [wifiPassword, setWifiPassword] = useState('');
  const [wifiSecurity, setWifiSecurity] = useState<WifiSecurity>('WPA');
  const [wifiHidden, setWifiHidden] = useState(false);

  // Contact
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [organization, setOrganization] = useState('');

  // UPI
  const [upiId, setUpiId] = useState('');
  const [payeeName, setPayeeName] = useState('');
  const [upiAmount, setUpiAmount] = useState('');
  const [upiNote, setUpiNote] = useState('');

  // QR Options
  const [sizeInput, setSizeInput] = useState('512');
  const [ecLevel, setEcLevel] = useState<QrErrorCorrection>('M');
  const [fgColor, setFgColor] = useState('#000000');
  const [bgColor, setBgColor] = useState('#ffffff');
  const [marginInput, setMarginInput] = useState('2');

  const [svgMarkup, setSvgMarkup] = useState('');
  const [renderError, setRenderError] = useState<string | null>(null);

  const parsedSize = Number(sizeInput);
  const validSize =
    Number.isFinite(parsedSize) && parsedSize >= 256 && parsedSize <= 1024
      ? Math.round(parsedSize)
      : null;

  const parsedMargin = Number(marginInput);
  const validMargin =
    Number.isFinite(parsedMargin) && parsedMargin >= 0 && parsedMargin <= 8
      ? Math.round(parsedMargin)
      : null;

  const { payload, payloadError } = useMemo(() => {
    try {
      if (tab === 'text') {
        const sizeErr = checkSizeLimit(textInput);
        if (sizeErr) return { payload: '', payloadError: sizeErr };
        if (!textInput.trim()) {
          return { payload: '', payloadError: 'Enter text or a URL to encode.' };
        }
        return { payload: textInput, payloadError: null };
      }
      if (tab === 'wifi') {
        return {
          payload: buildWifiQrPayload({
            ssid,
            password: wifiPassword,
            security: wifiSecurity,
            hidden: wifiHidden,
          }),
          payloadError: null,
        };
      }
      if (tab === 'contact') {
        return {
          payload: buildContactQrPayload({
            firstName,
            lastName,
            phone,
            email,
            organization,
          }),
          payloadError: null,
        };
      }
      return {
        payload: buildUpiQrPayload({
          upiId,
          payeeName,
          amount: upiAmount,
          note: upiNote,
        }),
        payloadError: null,
      };
    } catch (err) {
      return {
        payload: '',
        payloadError: err instanceof Error ? err.message : 'Invalid QR input.',
      };
    }
  }, [
    tab,
    textInput,
    ssid,
    wifiPassword,
    wifiSecurity,
    wifiHidden,
    firstName,
    lastName,
    phone,
    email,
    organization,
    upiId,
    payeeName,
    upiAmount,
    upiNote,
  ]);

  const contrast = useMemo(
    () => evaluateQrContrast(fgColor, bgColor),
    [fgColor, bgColor]
  );

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!payload || validSize === null || validMargin === null || !canvas) {
      setSvgMarkup('');
      return;
    }

    let cancelled = false;
    (async () => {
      try {
        await QRCode.toCanvas(canvas, payload, {
          width: validSize,
          margin: validMargin,
          errorCorrectionLevel: ecLevel,
          color: {
            dark: fgColor,
            light: bgColor,
          },
        });
        const svg = await QRCode.toString(payload, {
          type: 'svg',
          width: validSize,
          margin: validMargin,
          errorCorrectionLevel: ecLevel,
          color: {
            dark: fgColor,
            light: bgColor,
          },
        });
        if (!cancelled) {
          setSvgMarkup(svg);
          setRenderError(null);
        }
      } catch (err) {
        if (!cancelled) {
          setSvgMarkup('');
          setRenderError(
            err instanceof Error ? err.message : 'Could not render QR code.'
          );
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [payload, validSize, validMargin, ecLevel, fgColor, bgColor]);

  const handleDownloadPng = () => {
    const canvas = canvasRef.current;
    if (!canvas || !payload || validSize === null) return;
    canvas.toBlob(async (blob) => {
      if (!blob) return;
      const bytes = new Uint8Array(await blob.arrayBuffer());
      downloadBytes(bytes, 'toolshark-qr.png', 'image/png');
    }, 'image/png');
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 rounded-xl border border-slate-200 bg-white p-4 sm:p-5 shadow-xs space-y-5">
          <SegmentedToggle<QrTab>
            label="Content type"
            value={tab}
            onChange={(next) => {
              setTab(next);
              setRenderError(null);
            }}
            options={[
              { value: 'text', label: 'Text / URL' },
              { value: 'wifi', label: 'Wi-Fi' },
              { value: 'contact', label: 'Contact' },
              { value: 'upi', label: 'UPI payment' },
            ]}
          />

          {tab === 'text' && (
            <TextAreaField
              label="Text or URL"
              value={textInput}
              onChange={setTextInput}
              rows={4}
              monospace={false}
              placeholder="https://example.com"
            />
          )}

          {tab === 'wifi' && (
            <div className="space-y-3">
              <div>
                <label htmlFor={ssidId} className="block text-sm font-medium text-slate-700 mb-1">
                  Network name (SSID)
                </label>
                <input
                  id={ssidId}
                  type="text"
                  value={ssid}
                  onChange={(e) => setSsid(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-sky-600 focus:outline-2 focus:outline-sky-600"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <SelectField
                  label="Security"
                  value={wifiSecurity}
                  onChange={(v) => setWifiSecurity(v as WifiSecurity)}
                  options={[
                    { value: 'WPA', label: 'WPA / WPA2' },
                    { value: 'WEP', label: 'WEP' },
                    { value: 'nopass', label: 'None (open network)' },
                  ]}
                />

                {wifiSecurity !== 'nopass' && (
                  <div>
                    <label htmlFor={wifiPassId} className="block text-sm font-medium text-slate-700 mb-1">
                      Password
                    </label>
                    <input
                      id={wifiPassId}
                      type="text"
                      value={wifiPassword}
                      onChange={(e) => setWifiPassword(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-sky-600 focus:outline-2 focus:outline-sky-600"
                    />
                  </div>
                )}
              </div>

              <label className="inline-flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={wifiHidden}
                  onChange={(e) => setWifiHidden(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-sky-600 focus:ring-sky-600"
                />
                <span>Hidden network</span>
              </label>
            </div>
          )}

          {tab === 'contact' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor={firstId} className="block text-sm font-medium text-slate-700 mb-1">
                  First name
                </label>
                <input
                  id={firstId}
                  type="text"
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-sky-600 focus:outline-2 focus:outline-sky-600"
                />
              </div>
              <div>
                <label htmlFor={lastId} className="block text-sm font-medium text-slate-700 mb-1">
                  Last name
                </label>
                <input
                  id={lastId}
                  type="text"
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-sky-600 focus:outline-2 focus:outline-sky-600"
                />
              </div>
              <div>
                <label htmlFor={phoneId} className="block text-sm font-medium text-slate-700 mb-1">
                  Phone
                </label>
                <input
                  id={phoneId}
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-sky-600 focus:outline-2 focus:outline-sky-600"
                />
              </div>
              <div>
                <label htmlFor={emailId} className="block text-sm font-medium text-slate-700 mb-1">
                  Email
                </label>
                <input
                  id={emailId}
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-sky-600 focus:outline-2 focus:outline-sky-600"
                />
              </div>
              <div className="sm:col-span-2">
                <label htmlFor={orgId} className="block text-sm font-medium text-slate-700 mb-1">
                  Organisation
                </label>
                <input
                  id={orgId}
                  type="text"
                  value={organization}
                  onChange={(e) => setOrganization(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-sky-600 focus:outline-2 focus:outline-sky-600"
                />
              </div>
            </div>
          )}

          {tab === 'upi' && (
            <div className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor={upiIdInput} className="block text-sm font-medium text-slate-700 mb-1">
                    UPI ID
                  </label>
                  <input
                    id={upiIdInput}
                    type="text"
                    placeholder="name@okaxis"
                    value={upiId}
                    onChange={(e) => setUpiId(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-sky-600 focus:outline-2 focus:outline-sky-600"
                  />
                </div>
                <div>
                  <label htmlFor={payeeId} className="block text-sm font-medium text-slate-700 mb-1">
                    Payee name
                  </label>
                  <input
                    id={payeeId}
                    type="text"
                    placeholder="Shop Name"
                    value={payeeName}
                    onChange={(e) => setPayeeName(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-sky-600 focus:outline-2 focus:outline-sky-600"
                  />
                </div>
                <div>
                  <label htmlFor={upiAmountId} className="block text-sm font-medium text-slate-700 mb-1">
                    Amount (INR, optional)
                  </label>
                  <input
                    id={upiAmountId}
                    type="text"
                    inputMode="decimal"
                    placeholder="150.00"
                    value={upiAmount}
                    onChange={(e) => setUpiAmount(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-sky-600 focus:outline-2 focus:outline-sky-600"
                  />
                </div>
                <div>
                  <label htmlFor={upiNoteId} className="block text-sm font-medium text-slate-700 mb-1">
                    Note (optional)
                  </label>
                  <input
                    id={upiNoteId}
                    type="text"
                    value={upiNote}
                    onChange={(e) => setUpiNote(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-sky-600 focus:outline-2 focus:outline-sky-600"
                  />
                </div>
              </div>
              <p role="note" className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
                ToolShark only creates the QR code. It doesn&apos;t process or see any payment. Always test-scan before printing.
              </p>
            </div>
          )}

          <div className="pt-3 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-2 gap-4">
            <NumberField
              label="Size"
              value={sizeInput}
              onChange={setSizeInput}
              suffix="px"
              helpText="256 to 1024 px"
              error={validSize === null ? 'Size must be between 256 and 1024 px.' : null}
            />
            <SelectField
              label="Error correction"
              value={ecLevel}
              onChange={(v) => setEcLevel(v as QrErrorCorrection)}
              options={[
                { value: 'L', label: 'L (Low, ~7%)' },
                { value: 'M', label: 'M (Medium, ~15%)' },
                { value: 'Q', label: 'Q (Quartile, ~25%)' },
                { value: 'H', label: 'H (High, ~30%)' },
              ]}
            />
            <NumberField
              label="Margin (quiet zone)"
              value={marginInput}
              onChange={setMarginInput}
              suffix="modules"
              helpText="0 to 8 modules"
              error={validMargin === null ? 'Margin must be 0 to 8.' : null}
            />
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor={fgColorId} className="block text-sm font-medium text-slate-700 mb-1.5">
                  Foreground
                </label>
                <input
                  id={fgColorId}
                  type="color"
                  value={fgColor}
                  onChange={(e) => setFgColor(e.target.value)}
                  className="h-10 w-full cursor-pointer rounded-lg border border-slate-300 bg-white p-1"
                />
              </div>
              <div>
                <label htmlFor={bgColorId} className="block text-sm font-medium text-slate-700 mb-1.5">
                  Background
                </label>
                <input
                  id={bgColorId}
                  type="color"
                  value={bgColor}
                  onChange={(e) => setBgColor(e.target.value)}
                  className="h-10 w-full cursor-pointer rounded-lg border border-slate-300 bg-white p-1"
                />
              </div>
            </div>
          </div>

          {contrast.unreliable && (
            <p role="status" className="rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-xs font-medium text-amber-900">
              This QR code may not scan reliably. Use a darker foreground on a lighter background (contrast &ge; 4:1).
            </p>
          )}
        </div>

        <div className="lg:col-span-5 rounded-xl border border-slate-200 bg-white p-5 shadow-xs space-y-4 flex flex-col items-center">
          {(payloadError || renderError) && (
            <p role="alert" className="w-full rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
              {renderError ?? payloadError}
            </p>
          )}

          <div className="w-full flex items-center justify-center rounded-lg border border-slate-200 bg-slate-50 p-4 overflow-hidden">
            <canvas
              ref={canvasRef}
              aria-label="Generated QR code"
              className={`max-w-full h-auto ${!payload || validSize === null ? 'hidden' : 'block'}`}
            />
            {(!payload || validSize === null) && (
              <p className="text-xs text-slate-500 py-16 text-center">
                Enter valid details to preview the QR code
              </p>
            )}
          </div>

          <div className="w-full flex flex-wrap items-center justify-center gap-2">
            <button
              type="button"
              disabled={!payload || validSize === null || Boolean(renderError)}
              onClick={handleDownloadPng}
              className="rounded-md bg-sky-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-sky-800 disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600"
            >
              Download PNG
            </button>
            <button
              type="button"
              disabled={!svgMarkup}
              onClick={() => downloadText(svgMarkup, 'toolshark-qr.svg', 'image/svg+xml')}
              className="rounded-md border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600"
            >
              Download SVG
            </button>
            <CopyButton
              text={svgMarkup}
              label="SVG markup"
              buttonText="Copy SVG"
              disabled={!svgMarkup}
            />
          </div>
        </div>
      </div>
    </div>
  );
}

export default withToolErrorBoundary(QrCodeGenerator);
