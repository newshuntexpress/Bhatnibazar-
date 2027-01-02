import { Timestamp } from 'firebase/firestore';

export interface ContactSettings {
  settingId: 'contact';
  supportEmail: string;
  adminEmail: string;
  phone: string;
  whatsapp: string;
  addressEnglish: string;
  addressHindi: string;
  hoursEnglish: string;
  hoursHindi: string;
  updatedAt?: Timestamp;
}

export const DEFAULT_CONTACT_SETTINGS: ContactSettings = {
  settingId: 'contact',
  supportEmail: 'support@bhatnibazar.in',
  adminEmail: 'newshuntexpress@gmail.com',
  phone: '',
  whatsapp: '',
  addressEnglish: 'Bhatni Bazar, District Deoria, Uttar Pradesh – 274701',
  addressHindi: 'भटनी बाजार, जिला देवरिया, उत्तर प्रदेश – 274701',
  hoursEnglish: 'Support Hours: Monday to Saturday, 9:00 AM – 7:00 PM IST',
  hoursHindi: 'सहायता समय: सोमवार से शनिवार, सुबह 9:00 बजे से शाम 7:00 बजे तक',
};

export function normalizeContactSettings(raw?: Partial<ContactSettings> | null): ContactSettings {
  if (!raw) return DEFAULT_CONTACT_SETTINGS;
  return {
    settingId: 'contact',
    supportEmail:
      typeof raw.supportEmail === 'string' && raw.supportEmail.trim()
        ? raw.supportEmail.trim()
        : DEFAULT_CONTACT_SETTINGS.supportEmail,
    adminEmail:
      typeof raw.adminEmail === 'string' && raw.adminEmail.trim()
        ? raw.adminEmail.trim()
        : DEFAULT_CONTACT_SETTINGS.adminEmail,
    phone: typeof raw.phone === 'string' ? raw.phone.trim() : '',
    whatsapp: typeof raw.whatsapp === 'string' ? raw.whatsapp.trim() : '',
    addressEnglish:
      typeof raw.addressEnglish === 'string'
        ? raw.addressEnglish.trim()
        : DEFAULT_CONTACT_SETTINGS.addressEnglish,
    addressHindi:
      typeof raw.addressHindi === 'string'
        ? raw.addressHindi.trim()
        : DEFAULT_CONTACT_SETTINGS.addressHindi,
    hoursEnglish:
      typeof raw.hoursEnglish === 'string'
        ? raw.hoursEnglish.trim()
        : DEFAULT_CONTACT_SETTINGS.hoursEnglish,
    hoursHindi:
      typeof raw.hoursHindi === 'string'
        ? raw.hoursHindi.trim()
        : DEFAULT_CONTACT_SETTINGS.hoursHindi,
    updatedAt: raw.updatedAt,
  };
}
