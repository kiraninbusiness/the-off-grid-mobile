import {Linking} from 'react-native';

// The store's WhatsApp Business number, digits only with country code (e.g. 919876543210).
// Set EXPO_PUBLIC_WHATSAPP_NUMBER at build time. When it is not set the chat buttons stay hidden,
// so customers are never sent to a placeholder number.
const NUMBER = String(process.env.EXPO_PUBLIC_WHATSAPP_NUMBER ?? '').replace(/\D/g, '');

export const whatsappAvailable = /^\d{10,15}$/.test(NUMBER);

export function whatsappUrl(message: string) {
  return whatsappAvailable ? `https://wa.me/${NUMBER}?text=${encodeURIComponent(message)}` : null;
}

export async function openWhatsapp(message: string) {
  const url = whatsappUrl(message);
  if (!url) return false;
  try { await Linking.openURL(url); return true; } catch { return false; }
}
