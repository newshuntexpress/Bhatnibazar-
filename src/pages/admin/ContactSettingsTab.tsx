import React, { useEffect, useState } from 'react';
import {
  Clock,
  ExternalLink,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  RotateCcw,
  Save,
  Shield,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { useLanguage } from '../../contexts/LanguageContext';
import { useToast } from '../../contexts/ToastContext';
import {
  DEFAULT_CONTACT_SETTINGS,
  type ContactSettings,
} from '../../lib/contactSettings';
import { saveContactSettingsAdmin } from '../../lib/firestoreService';
import { formatFirestoreSaveError, isValidEmail } from '../../lib/validation';

interface Props {
  settings: ContactSettings;
  canEdit: boolean;
  onReload: () => Promise<void>;
}

const PHONE_PATTERN = /^[0-9+\-\s]*$/;

export function ContactSettingsTab({ settings, canEdit, onReload }: Props) {
  const { lang } = useLanguage();
  const { showToast } = useToast();

  const [supportEmail, setSupportEmail] = useState(settings.supportEmail);
  const [adminEmail, setAdminEmail] = useState(settings.adminEmail);
  const [phone, setPhone] = useState(settings.phone);
  const [whatsapp, setWhatsapp] = useState(settings.whatsapp);
  const [addressEnglish, setAddressEnglish] = useState(settings.addressEnglish);
  const [addressHindi, setAddressHindi] = useState(settings.addressHindi);
  const [hoursEnglish, setHoursEnglish] = useState(settings.hoursEnglish);
  const [hoursHindi, setHoursHindi] = useState(settings.hoursHindi);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setSupportEmail(settings.supportEmail);
    setAdminEmail(settings.adminEmail);
    setPhone(settings.phone);
    setWhatsapp(settings.whatsapp);
    setAddressEnglish(settings.addressEnglish);
    setAddressHindi(settings.addressHindi);
    setHoursEnglish(settings.hoursEnglish);
    setHoursHindi(settings.hoursHindi);
  }, [settings]);

  const handleResetDefaults = () => {
    setSupportEmail(DEFAULT_CONTACT_SETTINGS.supportEmail);
    setAdminEmail(DEFAULT_CONTACT_SETTINGS.adminEmail);
    setPhone(DEFAULT_CONTACT_SETTINGS.phone);
    setWhatsapp(DEFAULT_CONTACT_SETTINGS.whatsapp);
    setAddressEnglish(DEFAULT_CONTACT_SETTINGS.addressEnglish);
    setAddressHindi(DEFAULT_CONTACT_SETTINGS.addressHindi);
    setHoursEnglish(DEFAULT_CONTACT_SETTINGS.hoursEnglish);
    setHoursHindi(DEFAULT_CONTACT_SETTINGS.hoursHindi);
    showToast(
      lang === 'hi'
        ? 'डिफ़ॉल्ट विवरण भर दिया गया है। सेव बटन दबाकर लागू करें।'
        : 'Default details loaded. Click Save to apply.',
      'info'
    );
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canEdit) return;

    const cleanSupport = supportEmail.trim();
    const cleanAdmin = adminEmail.trim();
    const cleanPhone = phone.trim();
    const cleanWhatsapp = whatsapp.trim();

    if (!isValidEmail(cleanSupport)) {
      showToast(
        lang === 'hi'
          ? 'कृपया सही Support Email दर्ज करें।'
          : 'Please enter a valid Support Email address.',
        'error'
      );
      return;
    }
    if (!isValidEmail(cleanAdmin)) {
      showToast(
        lang === 'hi'
          ? 'कृपया सही Admin / Verification Email दर्ज करें।'
          : 'Please enter a valid Admin Email address.',
        'error'
      );
      return;
    }
    if (cleanPhone && (!PHONE_PATTERN.test(cleanPhone) || cleanPhone.length > 20)) {
      showToast(
        lang === 'hi'
          ? 'कृपया सही फ़ोन नंबर दर्ज करें (केवल अंक, +, -, स्पेस)।'
          : 'Enter a valid phone number (digits, +, -, spaces only, max 20 chars).',
        'error'
      );
      return;
    }
    if (cleanWhatsapp && (!PHONE_PATTERN.test(cleanWhatsapp) || cleanWhatsapp.length > 20)) {
      showToast(
        lang === 'hi'
          ? 'कृपया सही WhatsApp नंबर दर्ज करें (केवल अंक, +, -, स्पेस)।'
          : 'Enter a valid WhatsApp number (digits, +, -, spaces only, max 20 chars).',
        'error'
      );
      return;
    }

    setSaving(true);
    try {
      await saveContactSettingsAdmin({
        supportEmail: cleanSupport,
        adminEmail: cleanAdmin,
        phone: cleanPhone,
        whatsapp: cleanWhatsapp,
        addressEnglish: addressEnglish.trim(),
        addressHindi: addressHindi.trim(),
        hoursEnglish: hoursEnglish.trim(),
        hoursHindi: hoursHindi.trim(),
      });
      showToast(
        lang === 'hi'
          ? 'संपर्क विवरण सफलतापूर्वक सेव हो गया! Contact Us पेज अपडेट हो चुका है।'
          : 'Direct Contact Details saved and updated live on the Contact Us page.',
        'success'
      );
      await onReload();
    } catch (err) {
      showToast(
        formatFirestoreSaveError(
          err,
          lang,
          lang === 'hi' ? 'संपर्क विवरण सेव नहीं हो पाया।' : 'Could not save contact details.'
        ),
        'error'
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
      <form
        onSubmit={handleSave}
        className="lg:col-span-7 surface-3d rounded-3xl p-5 sm:p-6 space-y-5"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-display font-bold text-xl text-[#142019]">
              {lang === 'hi' ? 'डायरेक्ट संपर्क विवरण संपादित करें' : 'Edit Direct Contact Details'}
            </h2>
            <p className="text-xs sm:text-sm text-[#4B5B51] mt-1">
              {lang === 'hi'
                ? 'यहाँ किए गए बदलाव तुरंत Contact Us पेज और Privacy Policy पेज पर दिखेंगे।'
                : 'Changes saved here update the Contact Us and Privacy Policy pages immediately.'}
            </p>
          </div>
          <Link
            to="/contact"
            className="btn-3d-soft inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap self-start"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            <span>{lang === 'hi' ? 'Contact पेज देखें' : 'View Contact Page'}</span>
          </Link>
        </div>

        {!canEdit && (
          <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs font-medium">
            {lang === 'hi'
              ? 'केवल Admin या Manager ही Direct Contact Details बदल सकते हैं।'
              : 'Only Admins or Managers can modify Direct Contact Details.'}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-[#142019] mb-1.5">
              {lang === 'hi' ? 'सहायता ईमेल (Support Email) *' : 'Support Email *'}
            </label>
            <input
              type="email"
              required
              maxLength={120}
              disabled={!canEdit || saving}
              value={supportEmail}
              onChange={(e) => setSupportEmail(e.target.value)}
              placeholder="support@bhatnibazar.in"
              className="input-3d w-full h-11 px-3.5 rounded-xl text-sm disabled:opacity-60"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#142019] mb-1.5">
              {lang === 'hi' ? 'एडमिन व सत्यापन ईमेल *' : 'Admin & Verification Email *'}
            </label>
            <input
              type="email"
              required
              maxLength={120}
              disabled={!canEdit || saving}
              value={adminEmail}
              onChange={(e) => setAdminEmail(e.target.value)}
              placeholder="admin@bhatnibazar.com"
              className="input-3d w-full h-11 px-3.5 rounded-xl text-sm disabled:opacity-60"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#142019] mb-1.5">
              {lang === 'hi' ? 'हेल्पलाइन फ़ोन नंबर (वैकल्पिक)' : 'Helpline Phone (Optional)'}
            </label>
            <input
              type="tel"
              maxLength={20}
              disabled={!canEdit || saving}
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+91 98765 43210"
              className="input-3d w-full h-11 px-3.5 rounded-xl text-sm tabular-nums disabled:opacity-60"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#142019] mb-1.5">
              {lang === 'hi' ? 'WhatsApp नंबर (वैकल्पिक)' : 'WhatsApp Number (Optional)'}
            </label>
            <input
              type="tel"
              maxLength={20}
              disabled={!canEdit || saving}
              value={whatsapp}
              onChange={(e) => setWhatsapp(e.target.value)}
              placeholder="+91 98765 43210"
              className="input-3d w-full h-11 px-3.5 rounded-xl text-sm tabular-nums disabled:opacity-60"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-[#142019] mb-1.5">
              {lang === 'hi' ? 'पता (हिंदी में)' : 'Address (Hindi)'}
            </label>
            <textarea
              rows={2}
              maxLength={240}
              disabled={!canEdit || saving}
              value={addressHindi}
              onChange={(e) => setAddressHindi(e.target.value)}
              placeholder="भटनी बाजार, जिला देवरिया, उत्तर प्रदेश – 274701"
              className="input-3d w-full p-3 rounded-xl text-sm disabled:opacity-60"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#142019] mb-1.5">
              {lang === 'hi' ? 'पता (अंग्रेज़ी में)' : 'Address (English)'}
            </label>
            <textarea
              rows={2}
              maxLength={240}
              disabled={!canEdit || saving}
              value={addressEnglish}
              onChange={(e) => setAddressEnglish(e.target.value)}
              placeholder="Bhatni Bazar, District Deoria, Uttar Pradesh – 274701"
              className="input-3d w-full p-3 rounded-xl text-sm disabled:opacity-60"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-[#142019] mb-1.5">
              {lang === 'hi' ? 'सहायता समय (हिंदी में)' : 'Support Hours (Hindi)'}
            </label>
            <input
              type="text"
              maxLength={160}
              disabled={!canEdit || saving}
              value={hoursHindi}
              onChange={(e) => setHoursHindi(e.target.value)}
              placeholder="सोमवार से शनिवार, सुबह 9:00 बजे से शाम 7:00 बजे तक"
              className="input-3d w-full h-11 px-3.5 rounded-xl text-sm disabled:opacity-60"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#142019] mb-1.5">
              {lang === 'hi' ? 'सहायता समय (अंग्रेज़ी में)' : 'Support Hours (English)'}
            </label>
            <input
              type="text"
              maxLength={160}
              disabled={!canEdit || saving}
              value={hoursEnglish}
              onChange={(e) => setHoursEnglish(e.target.value)}
              placeholder="Support Hours: Monday to Saturday, 9:00 AM – 7:00 PM IST"
              className="input-3d w-full h-11 px-3.5 rounded-xl text-sm disabled:opacity-60"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
          <button
            type="button"
            disabled={!canEdit || saving}
            onClick={handleResetDefaults}
            className="btn-3d-soft inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold cursor-pointer disabled:opacity-50"
          >
            <RotateCcw className="w-4 h-4" />
            <span>{lang === 'hi' ? 'डिफ़ॉल्ट भरें' : 'Load Defaults'}</span>
          </button>

          <button
            type="submit"
            disabled={!canEdit || saving}
            className="btn-3d-primary inline-flex items-center gap-2 px-6 py-2.5 rounded-xl text-sm font-bold cursor-pointer disabled:opacity-60"
          >
            <Save className="w-4 h-4" />
            <span>
              {saving
                ? lang === 'hi'
                  ? 'सेव हो रहा है...'
                  : 'Saving...'
                : lang === 'hi'
                ? 'संपर्क विवरण सेव करें'
                : 'Save Contact Details'}
            </span>
          </button>
        </div>
      </form>

      {/* Live Preview */}
      <div className="lg:col-span-5 surface-3d rounded-3xl p-5 sm:p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="font-display font-bold text-lg text-[#142019]">
            {lang === 'hi' ? 'लाइव प्रीव्यू (Contact Us कार्ड)' : 'Live Preview (Contact Us Card)'}
          </h3>
          <span className="text-[11px] font-bold text-[#0F5288] uppercase tracking-wide">
            {lang === 'hi' ? 'प्रीव्यू' : 'Preview'}
          </span>
        </div>

        <div className="space-y-3">
          <div className="p-3.5 rounded-2xl bg-[#F4F7F5] border border-[#DCE5DE] space-y-1">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#4B5B51]">
              <Mail className="w-3.5 h-3.5 text-[#16A34A]" />
              <span>{lang === 'hi' ? 'सहायता ईमेल (Support)' : 'Support Email'}</span>
            </div>
            <div className="font-semibold text-sm text-[#14532D] break-all">
              {supportEmail.trim() || '—'}
            </div>
          </div>

          <div className="p-3.5 rounded-2xl bg-[#F4F7F5] border border-[#DCE5DE] space-y-1">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#4B5B51]">
              <Shield className="w-3.5 h-3.5 text-[#14532D]" />
              <span>{lang === 'hi' ? 'एडमिन व सत्यापन डेस्क' : 'Admin & Verification Desk'}</span>
            </div>
            <div className="font-semibold text-sm text-[#14532D] break-all">
              {adminEmail.trim() || '—'}
            </div>
          </div>

          {phone.trim() && (
            <div className="p-3.5 rounded-2xl bg-[#F4F7F5] border border-[#DCE5DE] space-y-1">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#4B5B51]">
                <Phone className="w-3.5 h-3.5 text-[#0F5288]" />
                <span>{lang === 'hi' ? 'हेल्पलाइन फ़ोन' : 'Helpline Phone'}</span>
              </div>
              <div className="font-semibold text-sm text-[#142019] tabular-nums">
                {phone.trim()}
              </div>
            </div>
          )}

          {whatsapp.trim() && (
            <div className="p-3.5 rounded-2xl bg-[#F4F7F5] border border-[#DCE5DE] space-y-1">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#4B5B51]">
                <MessageCircle className="w-3.5 h-3.5 text-[#16A34A]" />
                <span>{lang === 'hi' ? 'WhatsApp सहायता' : 'WhatsApp Support'}</span>
              </div>
              <div className="font-semibold text-sm text-[#142019] tabular-nums">
                {whatsapp.trim()}
              </div>
            </div>
          )}

          {(addressHindi.trim() || addressEnglish.trim()) && (
            <div className="flex items-start gap-2.5 text-sm text-[#4B5B51] pt-1">
              <MapPin className="w-4 h-4 text-[#16A34A] shrink-0 mt-0.5" />
              <span>
                {lang === 'hi'
                  ? addressHindi.trim() || addressEnglish.trim()
                  : addressEnglish.trim() || addressHindi.trim()}
              </span>
            </div>
          )}

          {(hoursHindi.trim() || hoursEnglish.trim()) && (
            <div className="flex items-start gap-2.5 text-sm text-[#4B5B51]">
              <Clock className="w-4 h-4 text-[#16A34A] shrink-0 mt-0.5" />
              <span>
                {lang === 'hi'
                  ? hoursHindi.trim() || hoursEnglish.trim()
                  : hoursEnglish.trim() || hoursHindi.trim()}
              </span>
            </div>
          )}
        </div>

        <p className="text-[11px] text-[#4B5B51] pt-1 leading-relaxed">
          {lang === 'hi'
            ? 'सुझाव: फ़ोन या WhatsApp नंबर खाली छोड़ने पर वह Contact Us पेज पर छिपा रहेगा। Inquiry फॉर्म भी Admin Email पर ही मेल तैयार करेगा।'
            : 'Tip: Leave Phone or WhatsApp blank to hide those rows on the Contact Us page. The inquiry form routes mail directly to the Admin Email.'}
        </p>
      </div>
    </div>
  );
}
