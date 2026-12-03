import QRCode from 'qrcode';
import React, { useEffect, useRef, useState } from 'react';

interface QrCodeCardProps {
  value: string;
  size?: number;
  onDataUrlReady?: (dataUrl: string) => void;
}

export function QrCodeCard({ value, size = 280, onDataUrlReady }: QrCodeCardProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const targetUrl = value.trim();
    if (!targetUrl || !canvasRef.current) return;

    QRCode.toCanvas(
      canvasRef.current,
      targetUrl,
      {
        width: size,
        margin: 2,
        color: {
          dark: '#301052',
          light: '#FFFFFF',
        },
        errorCorrectionLevel: 'M',
      },
      (err) => {
        if (!active) return;
        if (err) {
          setError('Unable to generate QR code for this URL.');
        } else {
          setError(null);
          if (onDataUrlReady && canvasRef.current) {
            onDataUrlReady(canvasRef.current.toDataURL('image/png'));
          }
        }
      }
    );

    return () => {
      active = false;
    };
  }, [value, size, onDataUrlReady]);

  if (error) {
    return (
      <div className="rounded-3xl border border-red-300 bg-red-50 p-6 text-sm font-medium text-red-700">
        {error}
      </div>
    );
  }

  return (
    <div className="inline-flex flex-col items-center justify-center rounded-3xl bg-white p-5 border border-[#BDA9D4]/40 shadow-sm">
      <canvas ref={canvasRef} className="rounded-xl block max-w-full h-auto" />
    </div>
  );
}
