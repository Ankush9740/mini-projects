import { useEffect, useState } from 'react';
import QRCode from 'qrcode';

interface QrJoinCodeProps {
  url: string;
  size?: number;
}

export function QrJoinCode({ url, size = 180 }: QrJoinCodeProps) {
  const [dataUrl, setDataUrl] = useState<string | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setError(false);

    QRCode.toDataURL(url, {
      errorCorrectionLevel: 'M',
      margin: 2,
      width: size * 2,
      color: {
        dark: '#160D2D',
        light: '#FFFFFF',
      },
    })
      .then((generated) => {
        if (!cancelled) {
          setDataUrl(generated);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setError(true);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [url, size]);

  if (error) {
    return (
      <div
        className="flex items-center justify-center rounded-xl border border-border-strong bg-surface-muted p-4 text-center text-xs font-medium text-ink-secondary"
        style={{ width: size, height: size }}
      >
        QR unavailable
      </div>
    );
  }

  if (!dataUrl) {
    return (
      <div
        aria-busy="true"
        aria-label="Generating QR code"
        className="animate-pulse rounded-xl border border-border-subtle bg-surface-muted"
        style={{ width: size, height: size }}
      />
    );
  }

  return (
    <div className="inline-flex rounded-xl border border-border-subtle bg-card p-2.5 shadow-sm">
      <img
        src={dataUrl}
        alt={`QR code to join at ${url}`}
        width={size}
        height={size}
        className="block rounded-md"
      />
    </div>
  );
}
