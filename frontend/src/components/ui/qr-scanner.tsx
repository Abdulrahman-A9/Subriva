'use client';

import { useEffect, useRef, useState } from 'react';
import { Html5Qrcode, Html5QrcodeSupportedFormats } from 'html5-qrcode';

interface Props {
  onScan: (result: string) => void;
  onError?: (error: string) => void;
}

export default function QrScanner({ onScan, onError }: Props) {
  const containerId = 'qr-reader-container';
  const scannerRef = useRef<Html5Qrcode | null>(null);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [scanning, setScanning] = useState(false);
  const started = useRef(false);

  useEffect(() => {
    if (started.current) return;
    started.current = true;

    const scanner = new Html5Qrcode(containerId, {
      formatsToSupport: [Html5QrcodeSupportedFormats.QR_CODE],
      verbose: false,
    });
    scannerRef.current = scanner;

    Html5Qrcode.getCameras()
      .then(cameras => {
        if (!cameras || cameras.length === 0) {
          setCameraError('لا توجد كاميرا متاحة على هذا الجهاز');
          return;
        }

        setScanning(true);
        scanner.start(
          { facingMode: 'environment' },
          { fps: 10, qrbox: { width: 250, height: 250 }, aspectRatio: 1.0 },
          (decodedText) => {
            onScan(decodedText.trim());
          },
          () => { /* ignore per-frame errors */ },
        ).catch(err => {
          const msg = typeof err === 'string' ? err : (err as Error)?.message ?? 'خطأ في الكاميرا';
          setCameraError(msg);
          if (onError) onError(msg);
        });
      })
      .catch(err => {
        const msg = typeof err === 'string' ? err : (err as Error)?.message ?? 'لا يمكن الوصول للكاميرا';
        setCameraError(msg);
        if (onError) onError(msg);
      });

    return () => {
      if (scannerRef.current?.isScanning) {
        scannerRef.current.stop().catch(() => {});
      }
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="space-y-3">
      {cameraError ? (
        <div className="rounded-xl border border-destructive/30 bg-destructive/5 p-6 text-center">
          <p className="text-sm text-destructive font-medium">تعذّر تشغيل الكاميرا</p>
          <p className="text-xs text-muted-foreground mt-1">{cameraError}</p>
          <p className="text-xs text-muted-foreground mt-2">
            تأكد من منح الإذن للوصول إلى الكاميرا ثم أعد تحميل الصفحة.
          </p>
        </div>
      ) : (
        <div className="relative overflow-hidden rounded-xl border border-border bg-black">
          {/* The html5-qrcode library renders into this div */}
          <div id={containerId} className="w-full" />
          {!scanning && (
            <div className="absolute inset-0 flex items-center justify-center bg-black/70">
              <div className="h-8 w-8 rounded-full border-4 border-white border-t-transparent animate-spin" />
            </div>
          )}
          {/* Scan frame overlay */}
          {scanning && (
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
              <div className="h-56 w-56 rounded-2xl border-4 border-white/60 shadow-[0_0_0_9999px_rgba(0,0,0,0.4)]" />
            </div>
          )}
        </div>
      )}
      <p className="text-xs text-center text-muted-foreground">
        وجِّه الكاميرا نحو QR code العضو لتسجيل دخوله تلقائياً
      </p>
    </div>
  );
}
