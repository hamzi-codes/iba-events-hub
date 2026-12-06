import { Platform } from 'react-native';

import { API_URL, mockEnabled } from '../config';
import { getToken } from '../api/tokenStorage';

// Download one certificate PDF with the login token, then open the phone's share sheet so the
// student can save or send it (FR-CRT-02). The server only gives a PDF to its owner.
export async function downloadCertificate(certificate) {
  if (mockEnabled('attendance')) {
    return { ok: false, message: 'The certificate file is made by the real server, so the demo data cannot open one.' };
  }
  if (Platform.OS === 'web') return openCertificateInBrowser(certificate);
  try {
    const FileSystem = require('expo-file-system/legacy');
    const Sharing = require('expo-sharing');
    const token = await getToken();
    const target = `${FileSystem.cacheDirectory}certificate-${certificate.certificateNo}.pdf`;
    const result = await FileSystem.downloadAsync(`${API_URL}/my/certificates/${certificate.eventId}/pdf`, target, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (result.status !== 200) return { ok: false, message: 'We could not get that certificate. Please try again.' };
    if (await Sharing.isAvailableAsync()) await Sharing.shareAsync(result.uri, { mimeType: 'application/pdf', dialogTitle: 'Certificate' });
    return { ok: true, message: null };
  } catch {
    return { ok: false, message: 'We could not open the certificate. Check your connection and try again.' };
  }
}

// In the browser there is no share sheet: fetch the PDF with the login token and open it in a new tab,
// where the browser's own viewer lets the student save or print it.
async function openCertificateInBrowser(certificate) {
  try {
    const token = await getToken();
    const response = await fetch(`${API_URL}/my/certificates/${certificate.eventId}/pdf`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!response.ok) return { ok: false, message: 'We could not get that certificate. Please try again.' };
    const blob = await response.blob();
    const url = URL.createObjectURL(blob);
    const tab = window.open(url, '_blank');
    if (!tab) return { ok: false, message: 'Your browser blocked the new tab. Allow pop-ups for this site and try again.' };
    return { ok: true, message: null };
  } catch {
    return { ok: false, message: 'We could not open the certificate. Check your connection and try again.' };
  }
}
