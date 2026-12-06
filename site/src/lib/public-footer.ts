import { z } from 'astro/zod';

const text = z.string().trim().min(1);
const phone = text.regex(/^\+[1-9][0-9 ()-]+$/).refine(value => {
  const digits = value.replace(/\D/g, '');
  return digits.length >= 8 && digits.length <= 15;
}, 'Enter an international telephone number.');
const destination = text.refine(value => {
  if (/[\s\\\u0000-\u001f]/.test(value)) return false;
  if (value.startsWith('/') && !value.startsWith('//')) return true;
  try { const url = new URL(value); return url.protocol === 'https:' && !url.username && !url.password; }
  catch { return false; }
}, 'Use a local path or HTTPS URL.');

export const publicContactSchema = z.object({
  name: text, phone, whatsapp: phone, email: z.email(), address: text,
});
export const publicFooterSchema = z.object({
  eyebrow: text, heading: text, paragraph: text, requestLabel: text,
  requestFollowingText: text, contactHeading: text, telephoneLabel: text,
  whatsappLabel: text, emailLabel: text, navigationLabel: text, copyrightText: text,
  navigation: z.array(z.object({ label: text, href: destination })).min(1),
});
