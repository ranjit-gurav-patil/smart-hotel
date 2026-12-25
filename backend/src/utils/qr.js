import QRCode from 'qrcode';
import { env } from '../config/env.js';

export function buildTableMenuUrl(hotelSlug, qrToken) {
  return `${env.publicAppUrl}/hotel/${hotelSlug}/table/${qrToken}`;
}

export async function generateQrDataUrl(url, darkColor = '#1C1917') {
  return QRCode.toDataURL(url, {
    width: 480,
    margin: 2,
    color: {
      dark: darkColor,
      light: '#FFFFFF',
    },
    errorCorrectionLevel: 'M',
  });
}

export async function generateQrSvg(url, darkColor = '#1C1917') {
  return QRCode.toString(url, {
    type: 'svg',
    margin: 2,
    color: {
      dark: darkColor,
      light: '#FFFFFF',
    },
    errorCorrectionLevel: 'M',
  });
}
