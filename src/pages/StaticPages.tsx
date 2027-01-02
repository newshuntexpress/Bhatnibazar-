import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Clock,
  Copy,
  FileText,
  Info,
  Lock,
  Mail,
  MapPin,
  MessageCircle,
  MessageSquare,
  Phone,
  Send,
  Shield,
  ShieldCheck,
  Store,
  Users,
} from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';
import { useToast } from '../contexts/ToastContext';
import { usePageMeta } from '../lib/seo';
import {
  DEFAULT_CONTACT_SETTINGS,
  type ContactSettings,
} from '../lib/contactSettings';
import { fetchContactSettings } from '../lib/firestoreService';
import { buildWhatsAppLink } from '../lib/geo';

function InfoPageShell({
  icon: Icon,
  title,
  subtitle,
  children,
}: {
  icon: React.ElementType;
  title: string;
  subtitle: string;
  children: React.ReactNode;
}) {
  const { lang } = useLanguage();
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-6">
      <div>
        <Link
          to="/"
          className="btn-3d-soft inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold mb-5"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{lang === 'hi' ? 'होम पर वापस जाएं' : 'Back to Home'}</span>
        </Link>

        <div className="hero-panel-3d rounded-3xl p-6 sm:p-8 text-white flex flex-col sm:flex-row sm:items-center gap-5">
          <div className="w-14 h-14 rounded-2xl bg-[#FACC15] text-[#14532D] flex items-center justify-center shrink-0 shadow-[0_4px_0_#b88606]">
            <Icon className="w-7 h-7" />
          </div>
          <div>
            <h1 className="font-display font-bold text-2xl sm:text-4xl leading-tight">
              {title}
            </h1>
            <p className="mt-1.5 text-sm sm:text-base text-white/85 leading-relaxed">
              {subtitle}
            </p>
          </div>
        </div>
      </div>

      {children}
    </div>
  );
}

export function AboutPage() {
  const { lang, t } = useLanguage();
  usePageMeta(
    'About Us – Bhatni Bazar',
    'Learn about Bhatni Bazar, our mission, verification standards, and how we connect local shops with customers in Bhatni.'
  );

  const highlights =
    lang === 'hi'
      ? [
          {
            Icon: Users,
            title: 'ग्राहकों के लिए बिना लॉगिन खोज',
            desc: 'कोई रजिस्ट्रेशन या लॉगिन ज़रूरी नहीं। पिन कोड या लाइव लोकेशन डालें और भटनी की स्वीकृत दुकानों से सीधे WhatsApp या कॉल पर जुड़ें।',
          },
          {
            Icon: Store,
            title: 'दुकानदारों के लिए आसान डिजिटल पहचान',
            desc: 'Google लॉगिन से एक क्लिक में जुड़ें, अपनी दुकान का बैनर, फोटो, समय, GPS लोकेशन और उत्पाद सूची खुद अपडेट करें।',
          },
          {
            Icon: ShieldCheck,
            title: 'एडमिन द्वारा सत्यापित दुकानें',
            desc: 'भ्रामक या गलत लिस्टिंग रोकने के लिए हर नई दुकान सार्वजनिक होने से पहले हमारे एडमिन पैनल द्वारा जांची और स्वीकृत की जाती है।',
          },
        ]
      : [
          {
            Icon: Users,
            title: 'No-Login Discovery for Customers',
            desc: 'Customers never need an account to browse. Search by 6-digit PIN code or live location and reach verified local shops directly on WhatsApp or phone.',
          },
          {
            Icon: Store,
            title: 'Simple Digital Storefront for Merchants',
            desc: 'Sign in easily with Google, upload your shop banner and photos, manage opening hours, pin your exact GPS location, and publish products in minutes.',
          },
          {
            Icon: ShieldCheck,
            title: 'Admin-Verified Marketplace Trust',
            desc: 'Every newly registered shop stays in pending review until an administrator approves it, helping protect local shoppers from spam or inaccurate listings.',
          },
        ];

  return (
    <InfoPageShell
      icon={Info}
      title={t('footerAbout')}
      subtitle={
        lang === 'hi'
          ? 'आपका बाजार, आपकी पहचान! — भटनी और आस-पास के क्षेत्र का अपना डिजिटल लोकल मार्केटप्लेस।'
          : 'Your Local Market, Just One Click Away — bringing trusted Bhatni businesses online.'
      }
    >
      <section className="surface-3d rounded-3xl p-6 sm:p-8 space-y-4">
        <h2 className="font-display font-bold text-xl sm:text-2xl text-[#142019]">
          {lang === 'hi' ? 'हमारा उद्देश्य' : 'Our Mission'}
        </h2>
        <p className="text-sm sm:text-base text-[#4B5B51] leading-relaxed">
          {lang === 'hi'
            ? 'भटनी बाजार का निर्माण भटनी (जिला देवरिया, उत्तर प्रदेश – 274701) और आस-पास के गांवों व कस्बों की वास्तविक दुकानों को एक भरोसेमंद डिजिटल मंच देने के लिए किया गया है। आज ग्राहक मोबाइल पर तुरंत जानकारी चाहते हैं—कहां कौन सा सामान मिलेगा, दुकान अभी खुली है या नहीं, और दुकानदार का सही WhatsApp या फोन नंबर क्या है।'
            : 'Bhatni Bazar is built to give real, neighborhood shops in Bhatni (District Deoria, Uttar Pradesh – 274701) and nearby villages a simple, trustworthy digital presence. Local shoppers want quick answers right from their phone: which shop carries what they need, whether it is currently open, and how to call, message on WhatsApp, or get directions immediately.'}
        </p>
        <p className="text-sm sm:text-base text-[#4B5B51] leading-relaxed">
          {lang === 'hi'
            ? 'हम बिना किसी बिचौलिए या अतिरिक्त कमीशन के ग्राहक और दुकानदार को सीधे जोड़ते हैं। किराना, कपड़े, मोबाइल, इलेक्ट्रॉनिक्स, मेडिकल, हार्डवेयर, रेस्टोरेंट, ब्यूटी पार्लर, फर्नीचर, ऑटोमोबाइल, स्टेशनरी, बेकरी, मिठाई और इलेक्ट्रिकल जैसी सभी स्थानीय श्रेणियाँ एक ही जगह उपलब्ध हैं।'
            : 'We connect shoppers and merchants directly with zero middlemen. Categories span Grocery, Clothing, Mobile, Electronics, Medical, Hardware, Restaurant, Beauty Parlour, Furniture, Automobile, Stationery, Bakery, Sweets, Electrical, and Other Local Services.'}
        </p>
      </section>

      <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {highlights.map(({ Icon, title, desc }) => (
          <div key={title} className="surface-3d rounded-2xl p-6 space-y-3">
            <div className="w-11 h-11 rounded-xl icon-3d text-[#14532D] flex items-center justify-center">
              <Icon className="w-5 h-5" />
            </div>
            <h3 className="font-display font-bold text-base text-[#142019]">{title}</h3>
            <p className="text-sm text-[#4B5B51] leading-relaxed">{desc}</p>
          </div>
        ))}
      </section>

      <section className="surface-3d rounded-3xl p-6 sm:p-8 space-y-4">
        <h2 className="font-display font-bold text-xl text-[#142019]">
          {lang === 'hi' ? 'भटनी बाजार कैसे काम करता है?' : 'How Bhatni Bazar Works'}
        </h2>
        <ol className="space-y-3 text-sm sm:text-base text-[#4B5B51] list-decimal list-inside leading-relaxed">
          <li>
            <strong className="text-[#142019]">
              {lang === 'hi' ? 'ग्राहक खोजें:' : 'Customers Discover:'}
            </strong>{' '}
            {lang === 'hi'
              ? 'पिन कोड (जैसे 274701), श्रेणी या लाइव लोकेशन से तुरंत अपने नज़दीकी स्वीकृत स्टोर खोजें।'
              : 'Search by exact PIN code (e.g. 274701), category, or live location to find approved shops nearby.'}
          </li>
          <li>
            <strong className="text-[#142019]">
              {lang === 'hi' ? 'सीधे संपर्क:' : 'Connect Directly:'}
            </strong>{' '}
            {lang === 'hi'
              ? 'हर दुकान के पेज पर WhatsApp चैट, कॉल और Google Maps दिशा-निर्देश के 3D बटन मिलते हैं।'
              : 'Open any shop profile to tap WhatsApp chat, direct phone call, or Google Maps directions.'}
          </li>
          <li>
            <strong className="text-[#142019]">
              {lang === 'hi' ? 'दुकानदार जुड़ें:' : 'Merchants Register:'}
            </strong>{' '}
            {lang === 'hi'
              ? 'Google लॉगिन या ईमेल से खाता बनाएं और अपनी दुकान का पूरा विवरण सबमिट करें।'
              : 'Sign in with Google or email and submit your complete shop address, hours, GPS, and photos.'}
          </li>
          <li>
            <strong className="text-[#142019]">
              {lang === 'hi' ? 'एडमिन सत्यापन:' : 'Admin Verification:'}
            </strong>{' '}
            {lang === 'hi'
              ? 'सत्यापन और स्वीकृति के तुरंत बाद आपकी दुकान सभी ग्राहकों के लिए लाइव हो जाती है।'
              : 'Once reviewed and approved by the administrator, your storefront appears live across search and nearby results.'}
          </li>
        </ol>

        <div className="pt-4 flex flex-wrap gap-3">
          <Link
            to="/shops"
            className="btn-3d-primary inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold"
          >
            <span>{t('navShops')}</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
          <Link
            to="/register"
            className="btn-3d-accent inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold"
          >
            <span>{t('forShopkeepersBtn')}</span>
          </Link>
          <Link
            to="/contact"
            className="btn-3d-soft inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold"
          >
            <span>{t('footerContact')}</span>
          </Link>
        </div>
      </section>
    </InfoPageShell>
  );
}

export function ContactPage() {
  const { lang, t } = useLanguage();
  const { showToast } = useToast();
  usePageMeta(
    'Contact Us – Bhatni Bazar',
    'Reach the Bhatni Bazar support team for shop verification, technical help, or feedback.'
  );

  const [contactDetails, setContactDetails] = useState<ContactSettings>(DEFAULT_CONTACT_SETTINGS);
  const [name, setName] = useState('');
  const [contact, setContact] = useState('');
  const [subject, setSubject] = useState(
    lang === 'hi' ? 'दुकान सत्यापन सहायता' : 'Shop Verification Support'
  );
  const [message, setMessage] = useState('');
  const [sentDraft, setSentDraft] = useState(false);

  useEffect(() => {
    let active = true;
    fetchContactSettings()
      .then((data) => {
        if (active) setContactDetails(data);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const supportEmail = contactDetails.supportEmail || DEFAULT_CONTACT_SETTINGS.supportEmail;
  const adminEmail = contactDetails.adminEmail || supportEmail;
  const phoneNumber = contactDetails.phone.trim();
  const whatsappNumber = contactDetails.whatsapp.trim();
  const telHref = phoneNumber ? `tel:${phoneNumber.replace(/[^0-9+]/g, '')}` : '';
  const waHref = whatsappNumber
    ? buildWhatsAppLink(
        whatsappNumber,
        lang === 'hi'
          ? 'नमस्ते, मुझे भटनी बाजार के बारे में सहायता चाहिए।'
          : 'Hello, I need help with Bhatni Bazar.'
      )
    : '';
  const displayAddress =
    lang === 'hi'
      ? contactDetails.addressHindi || contactDetails.addressEnglish
      : contactDetails.addressEnglish || contactDetails.addressHindi;
  const displayHours =
    lang === 'hi'
      ? contactDetails.hoursHindi || contactDetails.hoursEnglish
      : contactDetails.hoursEnglish || contactDetails.hoursHindi;

  const copyText = async (value: string, labelHi: string, labelEn: string) => {
    try {
      await navigator.clipboard.writeText(value);
      showToast(
        lang === 'hi' ? `${labelHi} कॉपी हुआ: ${value}` : `Copied ${labelEn}: ${value}`,
        'success'
      );
    } catch {
      showToast(value, 'info');
    }
  };

  const handleInquiry = (e: React.FormEvent) => {
    e.preventDefault();
    if (name.trim().length < 2 || message.trim().length < 5) {
      showToast(
        lang === 'hi'
          ? 'कृपया अपना नाम और संदेश सही से भरें।'
          : 'Please enter your name and a brief message.',
        'error'
      );
      return;
    }
    const body = `Name: ${name.trim()}\nPhone/Email: ${contact.trim() || 'Not provided'}\n\nMessage:\n${message.trim()}`;
    const mailtoUrl = `mailto:${adminEmail}?subject=${encodeURIComponent(
      `[Bhatni Bazar] ${subject.trim() || 'Inquiry'}`
    )}&body=${encodeURIComponent(body)}`;
    window.location.href = mailtoUrl;
    setSentDraft(true);
    showToast(
      lang === 'hi'
        ? 'आपका ईमेल ऐप खुल रहा है — संदेश भेजकर पुष्टि करें।'
        : 'Opening your email app with the pre-filled inquiry.',
      'success'
    );
  };

  return (
    <InfoPageShell
      icon={MessageSquare}
      title={t('footerContact')}
      subtitle={
        lang === 'hi'
          ? 'दुकान सत्यापन, तकनीकी मदद, सुधार सुझाव या किसी समस्या की रिपोर्ट के लिए हमसे संपर्क करें।'
          : 'Reach us for shop approval support, technical help, listing corrections, or feedback.'
      }
    >
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div className="surface-3d rounded-3xl p-6 space-y-5">
          <h2 className="font-display font-bold text-xl text-[#142019]">
            {lang === 'hi' ? 'संपर्क विवरण' : 'Direct Contact Details'}
          </h2>

          <div className="space-y-4">
            <div className="p-4 rounded-2xl bg-[#F4F7F5] border border-[#DCE5DE] space-y-2">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#4B5B51]">
                <Mail className="w-4 h-4 text-[#16A34A]" />
                <span>{lang === 'hi' ? 'सहायता ईमेल (Support)' : 'Support Email'}</span>
              </div>
              <div className="font-semibold text-sm sm:text-base text-[#14532D] break-all">
                {supportEmail}
              </div>
              <div className="flex flex-wrap gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => copyText(supportEmail, 'ईमेल', 'email')}
                  className="btn-3d-soft inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer"
                >
                  <Copy className="w-3.5 h-3.5" />
                  <span>{lang === 'hi' ? 'कॉपी करें' : 'Copy'}</span>
                </button>
                <a
                  href={`mailto:${supportEmail}`}
                  className="btn-3d-primary inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>{lang === 'hi' ? 'ईमेल भेजें' : 'Email Now'}</span>
                </a>
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-[#F4F7F5] border border-[#DCE5DE] space-y-2">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#4B5B51]">
                <Shield className="w-4 h-4 text-[#14532D]" />
                <span>{lang === 'hi' ? 'एडमिन व सत्यापन डेस्क' : 'Admin & Verification Desk'}</span>
              </div>
              <div className="font-semibold text-sm sm:text-base text-[#14532D] break-all">
                {adminEmail}
              </div>
              <div className="flex flex-wrap gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => copyText(adminEmail, 'ईमेल', 'email')}
                  className="btn-3d-soft inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer"
                >
                  <Copy className="w-3.5 h-3.5" />
                  <span>{lang === 'hi' ? 'कॉपी करें' : 'Copy'}</span>
                </button>
                <a
                  href={`mailto:${adminEmail}`}
                  className="btn-3d-fresh inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>{lang === 'hi' ? 'एडमिन को मेल करें' : 'Email Admin'}</span>
                </a>
              </div>
            </div>

            {phoneNumber && (
              <div className="p-4 rounded-2xl bg-[#F4F7F5] border border-[#DCE5DE] space-y-2">
                <div className="flex items-center gap-2 text-xs font-semibold text-[#4B5B51]">
                  <Phone className="w-4 h-4 text-[#0F5288]" />
                  <span>{lang === 'hi' ? 'हेल्पलाइन फ़ोन' : 'Helpline Phone'}</span>
                </div>
                <div className="font-semibold text-sm sm:text-base text-[#142019] tabular-nums">
                  {phoneNumber}
                </div>
                <div className="flex flex-wrap gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => copyText(phoneNumber, 'फ़ोन नंबर', 'phone')}
                    className="btn-3d-soft inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    <span>{lang === 'hi' ? 'कॉपी करें' : 'Copy'}</span>
                  </button>
                  <a
                    href={telHref}
                    className="btn-3d-primary inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold"
                  >
                    <Phone className="w-3.5 h-3.5" />
                    <span>{lang === 'hi' ? 'कॉल करें' : 'Call Now'}</span>
                  </a>
                </div>
              </div>
            )}

            {whatsappNumber && (
              <div className="p-4 rounded-2xl bg-[#F4F7F5] border border-[#DCE5DE] space-y-2">
                <div className="flex items-center gap-2 text-xs font-semibold text-[#4B5B51]">
                  <MessageCircle className="w-4 h-4 text-[#16A34A]" />
                  <span>{lang === 'hi' ? 'WhatsApp सहायता' : 'WhatsApp Support'}</span>
                </div>
                <div className="font-semibold text-sm sm:text-base text-[#142019] tabular-nums">
                  {whatsappNumber}
                </div>
                <div className="flex flex-wrap gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => copyText(whatsappNumber, 'WhatsApp नंबर', 'WhatsApp number')}
                    className="btn-3d-soft inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    <span>{lang === 'hi' ? 'कॉपी करें' : 'Copy'}</span>
                  </button>
                  <a
                    href={waHref}
                    target="_blank"
                    rel="noreferrer"
                    className="btn-3d-fresh inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold"
                  >
                    <MessageCircle className="w-3.5 h-3.5" />
                    <span>{lang === 'hi' ? 'WhatsApp करें' : 'Chat on WhatsApp'}</span>
                  </a>
                </div>
              </div>
            )}

            {displayAddress && (
              <div className="flex items-start gap-3 text-sm text-[#4B5B51]">
                <MapPin className="w-4 h-4 text-[#16A34A] shrink-0 mt-0.5" />
                <span>{displayAddress}</span>
              </div>
            )}

            {displayHours && (
              <div className="flex items-start gap-3 text-sm text-[#4B5B51]">
                <Clock className="w-4 h-4 text-[#16A34A] shrink-0 mt-0.5" />
                <span>{displayHours}</span>
              </div>
            )}
          </div>
        </div>

        <form onSubmit={handleInquiry} className="surface-3d rounded-3xl p-6 space-y-4">
          <h2 className="font-display font-bold text-xl text-[#142019]">
            {lang === 'hi' ? 'संदेश भेजें' : 'Send an Inquiry'}
          </h2>
          <p className="text-xs text-[#4B5B51]">
            {lang === 'hi'
              ? 'यह फॉर्म आपके ईमेल ऐप में तुरंत एक तैयार संदेश खोल देता है।'
              : 'This form prepares your message and opens it directly in your email app.'}
          </p>

          <div>
            <label className="block text-xs font-semibold text-[#142019] mb-1">
              {lang === 'hi' ? 'आपका नाम *' : 'Your Name *'}
            </label>
            <input
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={lang === 'hi' ? 'अपना पूरा नाम लिखें' : 'Full name'}
              className="w-full h-11 px-3 rounded-xl bg-white border border-[#DCE5DE] text-sm focus:outline-none focus:ring-2 focus:ring-[#16A34A]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#142019] mb-1">
              {lang === 'hi' ? 'ईमेल या मोबाइल नंबर' : 'Email or Mobile Number'}
            </label>
            <input
              value={contact}
              onChange={(e) => setContact(e.target.value)}
              placeholder={lang === 'hi' ? 'ताकि हम जवाब दे सकें' : 'So we can reply back'}
              className="w-full h-11 px-3 rounded-xl bg-white border border-[#DCE5DE] text-sm focus:outline-none focus:ring-2 focus:ring-[#16A34A]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#142019] mb-1">
              {lang === 'hi' ? 'विषय' : 'Subject'}
            </label>
            <select
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              className="w-full h-11 px-3 rounded-xl bg-white border border-[#DCE5DE] text-sm focus:outline-none focus:ring-2 focus:ring-[#16A34A]"
            >
              <option value="Shop Verification Support">
                {lang === 'hi' ? 'दुकान सत्यापन सहायता' : 'Shop Verification Support'}
              </option>
              <option value="Edit or Remove Listing">
                {lang === 'hi' ? 'दुकान अपडेट या हटाने हेतु' : 'Edit or Remove Listing'}
              </option>
              <option value="Technical Issue">
                {lang === 'hi' ? 'तकनीकी समस्या' : 'Technical Issue'}
              </option>
              <option value="Report Fake Listing">
                {lang === 'hi' ? 'गलत लिस्टिंग की रिपोर्ट' : 'Report Inaccurate Listing'}
              </option>
              <option value="General Feedback">
                {lang === 'hi' ? 'सुझाव या अन्य' : 'General Feedback'}
              </option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#142019] mb-1">
              {lang === 'hi' ? 'संदेश *' : 'Message *'}
            </label>
            <textarea
              required
              rows={4}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder={
                lang === 'hi'
                  ? 'अपनी दुकान का नाम, पिन कोड और समस्या विस्तार से लिखें...'
                  : 'Include your shop name, PIN code, and details...'
              }
              className="w-full p-3 rounded-xl bg-white border border-[#DCE5DE] text-sm focus:outline-none focus:ring-2 focus:ring-[#16A34A]"
            />
          </div>

          <button
            type="submit"
            className="btn-3d-primary w-full min-h-[46px] rounded-xl text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <Send className="w-4 h-4" />
            <span>{lang === 'hi' ? 'ईमेल तैयार करें व भेजें' : 'Compose & Send Inquiry'}</span>
          </button>

          {sentDraft && (
            <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-[#16A34A] shrink-0" />
              <span>
                {lang === 'hi'
                  ? `यदि ईमेल ऐप नहीं खुला, तो ऊपर दिए बटन से ${adminEmail} कॉपी करके मेल भेजें।`
                  : `If your mail app did not open, copy ${adminEmail} above and email us directly.`}
              </span>
            </div>
          )}
        </form>
      </div>

      <section className="surface-3d rounded-3xl p-6 sm:p-8 space-y-4">
        <h2 className="font-display font-bold text-xl text-[#142019]">
          {lang === 'hi' ? 'अक्सर पूछे जाने वाले प्रश्न (FAQ)' : 'Quick Help / FAQ'}
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
          <div className="p-4 rounded-2xl bg-[#F4F7F5] border border-[#DCE5DE]">
            <div className="font-semibold text-[#142019] mb-1">
              {lang === 'hi'
                ? 'मेरी दुकान पब्लिक सर्च में कब दिखेगी?'
                : 'When will my shop appear in public search?'}
            </div>
            <p className="text-[#4B5B51] leading-relaxed">
              {lang === 'hi'
                ? 'रजिस्ट्रेशन के बाद दुकान "Pending" रहती है। एडमिन द्वारा विवरण की पुष्टि और स्वीकृति मिलते ही यह तुरंत लाइव हो जाती है।'
                : 'Newly registered shops start in "Pending" status and go live immediately once approved by an administrator.'}
            </p>
          </div>
          <div className="p-4 rounded-2xl bg-[#F4F7F5] border border-[#DCE5DE]">
            <div className="font-semibold text-[#142019] mb-1">
              {lang === 'hi'
                ? 'क्या दुकानदार Google से लॉगिन कर सकते हैं?'
                : 'Can shopkeepers sign in with Google?'}
            </div>
            <p className="text-[#4B5B51] leading-relaxed">
              {lang === 'hi'
                ? 'जी हाँ! दुकानदार लॉगिन पेज पर "Google से तुरंत लॉगिन करें" बटन दबाकर बिना पासवर्ड झंझट के डैशबोर्ड खोल सकते हैं।'
                : 'Yes! Use "Continue with Google" on the Shopkeeper Login page for instant email verification and dashboard access.'}
            </p>
          </div>
        </div>
      </section>
    </InfoPageShell>
  );
}

export function PrivacyPage() {
  const { lang, t } = useLanguage();
  usePageMeta(
    'Privacy Policy – Bhatni Bazar',
    'Read how Bhatni Bazar protects customer live location, shopkeeper account data, and database security.'
  );

  const [contactDetails, setContactDetails] = useState<ContactSettings>(DEFAULT_CONTACT_SETTINGS);
  useEffect(() => {
    let active = true;
    fetchContactSettings()
      .then((data) => {
        if (active) setContactDetails(data);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);
  const supportEmail = contactDetails.supportEmail || DEFAULT_CONTACT_SETTINGS.supportEmail;
  const adminEmail = contactDetails.adminEmail || DEFAULT_CONTACT_SETTINGS.adminEmail;

  const sections =
    lang === 'hi'
      ? [
          {
            title: '1. ग्राहकों के लिए बिना लॉगिन ब्राउज़िंग',
            body: 'सामान्य ग्राहक बिना खाता बनाए या बिना कोई निजी जानकारी दिए भटनी बाजार की सभी स्वीकृत दुकानों और उत्पादों को देख सकते हैं।',
          },
          {
            title: '2. लाइव लोकेशन गोपनीयता',
            body: 'जब आप "मेरी वर्तमान लोकेशन उपयोग करें" बटन दबाते हैं, तो आपके GPS निर्देशांक केवल आपके ब्राउज़र में आस-पास की दुकानों की दूरी निकालने के लिए उपयोग होते हैं। आपकी लाइव लोकेशन हमारे सर्वर या डेटाबेस में कभी भी सेव या ट्रैक नहीं की जाती।',
          },
          {
            title: '3. दुकानदारों की जानकारी और खाता सुरक्षा',
            body: 'दुकानदार Google या ईमेल से साइन-इन करते समय जो खाता जानकारी देते हैं (नाम, ईमेल, भूमिका), वह Firebase Security Rules द्वारा सुरक्षित रखी जाती है। अन्य उपयोगकर्ता या दुकानदार किसी और का निजी डैशबोर्ड या डेटा नहीं देख या बदल सकते।',
          },
          {
            title: '4. सार्वजनिक दुकान प्रोफ़ाइल डेटा',
            body: 'दुकान का नाम, पता, पिन कोड, श्रेणी, समय, फोटो, GPS पिन, व्यवसाय फ़ोन और WhatsApp नंबर सार्वजनिक रूप से तभी दिखते हैं जब एडमिन उस दुकान को स्वीकृत कर देता है।',
          },
          {
            title: '5. ब्राउज़र स्टोरेज और भाषा प्राथमिकता',
            body: 'हम आपकी चुनी गई भाषा (हिंदी / English) और आवश्यक लॉगिन सेशन को सुरक्षित रखने के लिए ब्राउज़र के स्थानीय स्टोरेज का उपयोग करते हैं। हम आपका डेटा किसी विज्ञापन कंपनी को नहीं बेचते।',
          },
          {
            title: '6. डेटा संशोधन या हटाने का अनुरोध',
            body: `कोई भी दुकानदार अपने डैशबोर्ड से अपनी दुकान या उत्पाद अपडेट या हटा सकता है। खाता या डेटा स्थायी रूप से हटाने के लिए आप हमें ${supportEmail} या ${adminEmail} पर ईमेल कर सकते हैं।`,
          },
          {
            title: '7. नीति में बदलाव व संपर्क',
            body: 'सेवा सुरक्षा और कानूनी अनुपालन के लिए इस गोपनीयता नीति को समय-समय पर अपडेट किया जा सकता है। किसी भी प्रश्न के लिए कृपया Contact Us पेज से संपर्क करें।',
          },
        ]
      : [
          {
            title: '1. No-Login Public Browsing',
            body: 'Customers can explore all approved shops, categories, and product listings on Bhatni Bazar without registering an account or providing personal contact details.',
          },
          {
            title: '2. Live Location Privacy',
            body: 'When you tap "Use My Current Location", your coordinates are used solely inside your browser to calculate distance to nearby approved shops. Customer GPS coordinates are never stored or logged on our servers.',
          },
          {
            title: '3. Shopkeeper Account Isolation',
            body: 'Shopkeeper accounts authenticated via Google or email are protected by strict Firebase Authentication and Firestore Security Rules. Merchants can only view and modify their own shop and products — never another user’s private data.',
          },
          {
            title: '4. Public Storefront Information',
            body: 'Only business details voluntarily submitted for a shop listing — such as shop name, category, address, PIN code, timings, GPS pin, images, phone, and WhatsApp number — become publicly visible after administrator approval.',
          },
          {
            title: '5. Local Preferences & Third-Party Sharing',
            body: 'Browser storage is used strictly for remembering your Hindi/English language preference and secure sign-in session. We never sell, rent, or trade user data to advertisers.',
          },
          {
            title: '6. Data Updates & Deletion Requests',
            body: `Merchants may edit their shop details or delete products anytime from their dashboard. To request permanent account or listing removal, email ${supportEmail} or ${adminEmail}.`,
          },
          {
            title: '7. Policy Updates & Contact',
            body: 'We may update this Privacy Policy periodically as platform features evolve. If you have questions about your data, reach out via our Contact Us page.',
          },
        ];

  return (
    <InfoPageShell
      icon={Lock}
      title={t('footerPrivacy')}
      subtitle={
        lang === 'hi'
          ? 'आपकी गोपनीयता और डेटा सुरक्षा हमारे लिए सर्वोच्च प्राथमिकता है। (अंतिम अपडेट: दिसंबर 2026)'
          : 'How Bhatni Bazar protects shopper privacy and shopkeeper account information. (Updated: December 2026)'
      }
    >
      <div className="space-y-4">
        {sections.map((s) => (
          <section key={s.title} className="surface-3d rounded-2xl p-6 space-y-2">
            <h2 className="font-display font-bold text-lg text-[#142019]">{s.title}</h2>
            <p className="text-sm sm:text-base text-[#4B5B51] leading-relaxed">{s.body}</p>
          </section>
        ))}
      </div>
    </InfoPageShell>
  );
}

export function TermsPage() {
  const { lang, t } = useLanguage();
  usePageMeta(
    'Terms & Conditions – Bhatni Bazar',
    'Platform rules, merchant obligations, and terms of service for Bhatni Bazar users and shopkeepers.'
  );

  const sections =
    lang === 'hi'
      ? [
          {
            title: '1. प्लेटफॉर्म की भूमिका',
            body: 'भटनी बाजार केवल स्थानीय दुकानों और ग्राहकों को जोड़ने वाला एक डिजिटल खोज प्लेटफॉर्म (डिस्कवरी डायरेक्टरी) है। हम स्वयं कोई सामान बेचते या डिलीवर नहीं करते।',
          },
          {
            title: '2. दुकानदारों की ज़िम्मेदारी और सही जानकारी',
            body: 'दुकानदार को अपनी दुकान का वास्तविक नाम, सही पता, वैध 6-अंकों का पिन कोड, चालू मोबाइल व WhatsApp नंबर, सही GPS लोकेशन और वास्तविक मूल्य/फोटो देना अनिवार्य है।',
          },
          {
            title: '3. स्वीकृति प्रक्रिया और प्रतिबंधित सामग्री',
            body: 'हर नई दुकान पहले "Pending" स्थिति में जाती है और केवल एडमिन सत्यापन के बाद सार्वजनिक होती है। अवैध, नकली, भ्रामक, अश्लील या अनुचित उत्पादों/सेवाओं की लिस्टिंग पूरी तरह प्रतिबंधित है।',
          },
          {
            title: '4. ग्राहक और दुकानदार के बीच सीधा लेनदेन',
            body: 'सामान की गुणवत्ता, कीमत, वारंटी, बिल, डिलीवरी और भुगतान से संबंधित हर लेनदेन सीधे ग्राहक और संबंधित दुकानदार के बीच होता है। भुगतान करने से पहले कृपया सामान और शर्तें स्वयं जांच लें।',
          },
          {
            title: '5. खाते की सुरक्षा',
            body: 'अपने Google खाते या ईमेल-पासवर्ड की सुरक्षा दुकानदार की स्वयं की ज़िम्मेदारी है। किसी संदिग्ध गतिविधि की सूचना तुरंत हमें दें।',
          },
          {
            title: '6. एडमिन के अधिकार (संशोधन, ब्लॉक या हटाना)',
            body: 'नियमों का उल्लंघन करने, गलत जानकारी देने या शिकायतें मिलने पर भटनी बाजार एडमिन किसी भी दुकान या उत्पाद को बिना पूर्व सूचना अस्वीकृत, ब्लॉक या स्थायी रूप से हटाने का अधिकार सुरक्षित रखता है।',
          },
          {
            title: '7. शर्तों में परिवर्तन',
            body: 'भटनी बाजार समय-समय पर इन नियमों व शर्तों को अपडेट कर सकता है। वेबसाइट का निरंतर उपयोग नई शर्तों की स्वीकृति माना जाएगा।',
          },
        ]
      : [
          {
            title: '1. Role of the Platform',
            body: 'Bhatni Bazar operates strictly as a local shop discovery directory connecting nearby shoppers with independent merchants. We do not manufacture, sell, ship, or process payments for merchant products.',
          },
          {
            title: '2. Merchant Accuracy Obligations',
            body: 'Shopkeepers must provide authentic business names, accurate addresses, valid 6-digit PIN codes, working phone and WhatsApp numbers, honest GPS coordinates, and truthful product pricing and photos.',
          },
          {
            title: '3. Approval Review & Prohibited Listings',
            body: 'Every newly registered shop undergoes administrator review before appearing publicly. Listings involving illegal goods, counterfeit items, misleading offers, or inappropriate content are strictly prohibited.',
          },
          {
            title: '4. Direct Customer–Merchant Transactions',
            body: 'All product availability checks, pricing negotiations, invoicing, warranties, delivery, and payments occur directly between the customer and the shopkeeper. Customers are advised to verify goods and terms before paying.',
          },
          {
            title: '5. Account Security',
            body: 'Shopkeepers are responsible for safeguarding access to their Google or email/password credentials and must promptly report unauthorized access.',
          },
          {
            title: '6. Moderation & Removal Rights',
            body: 'Bhatni Bazar administrators reserve the right to reject, block, unfeature, or permanently remove any shop or product listing that provides inaccurate details or violates these guidelines.',
          },
          {
            title: '7. Updates to These Terms',
            body: 'These Terms & Conditions may be revised from time to time. Continued use of Bhatni Bazar following updates constitutes acceptance of the revised terms.',
          },
        ];

  return (
    <InfoPageShell
      icon={FileText}
      title={t('footerTerms')}
      subtitle={
        lang === 'hi'
          ? 'भटनी बाजार का उपयोग करने वाले सभी ग्राहकों और दुकानदारों के लिए प्लेटफॉर्म नियम व शर्तें। (अंतिम अपडेट: दिसंबर 2026)'
          : 'Guidelines and terms of service for customers and shopkeepers using Bhatni Bazar. (Updated: December 2026)'
      }
    >
      <div className="space-y-4">
        {sections.map((s) => (
          <section key={s.title} className="surface-3d rounded-2xl p-6 space-y-2">
            <h2 className="font-display font-bold text-lg text-[#142019]">{s.title}</h2>
            <p className="text-sm sm:text-base text-[#4B5B51] leading-relaxed">{s.body}</p>
          </section>
        ))}
      </div>
    </InfoPageShell>
  );
}
