import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';

// QR code for the client's phone, drawn locally (no outside service, so the app stays Runs on Atlassian).
export default function QrCode({ value, size = 148, label }) {
  const [svg, setSvg] = useState('');
  useEffect(() => {
    QRCode.toString(value, { type: 'svg', margin: 1, errorCorrectionLevel: 'M' })
      .then(setSvg)
      .catch(() => setSvg(''));
  }, [value]);
  return <div className="qr" style={{ width: size, height: size }} role="img" aria-label={label} dangerouslySetInnerHTML={{ __html: svg }} />;
}
