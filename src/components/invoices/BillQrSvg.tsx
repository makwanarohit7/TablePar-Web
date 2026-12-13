'use client';

import { useMemo } from 'react';
import QRCode from 'qrcode';

export function BillQrSvg({
  payload,
  size = 112,
  className = '',
}: {
  payload: string;
  size?: number;
  className?: string;
}) {
  const { modules, moduleCount } = useMemo(() => {
    const qr = QRCode.create(payload, { errorCorrectionLevel: 'M' });
    return {
      modules: qr.modules.data,
      moduleCount: qr.modules.size,
    };
  }, [payload]);

  const rects: string[] = [];
  for (let row = 0; row < moduleCount; row++) {
    for (let col = 0; col < moduleCount; col++) {
      if (modules[row * moduleCount + col]) {
        rects.push(`M${col},${row}h1v1h-1z`);
      }
    }
  }

  return (
    <svg
      width={size}
      height={size}
      viewBox={`-2 -2 ${moduleCount + 4} ${moduleCount + 4}`}
      shapeRendering="crispEdges"
      className={`rounded-lg border border-rose-200 bg-white p-1 ${className}`}
      role="img"
      aria-label="Invoice QR Code"
    >
      <rect
        x={-2}
        y={-2}
        width={moduleCount + 4}
        height={moduleCount + 4}
        fill="#ffffff"
      />
      <path d={rects.join('')} fill="#2a0309" />
    </svg>
  );
}
