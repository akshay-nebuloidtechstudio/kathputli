// Every word on screen lives here. Elements carry data-i18n="key", so switching language updates the whole page.
// A language may leave keys out; those fall back to English.

export type Lang = 'en' | 'hi' | 'mr' | 'gu' | 'bn' | 'ta' | 'pa';

const EN = {
  'start.title': 'Rajasthan Folk Puppet Theater',
  'start.tagline': 'Make the puppet dance with your hands',
  'start.button': 'Play',

  'footer.language': 'Change language',
  'back': 'Back',

  'guide.title': 'Your Fingers',
  'guide.middle': 'Middle finger',
  'guide.middle.does': 'Head',
  'guide.ring': 'Ring finger',
  'guide.ring.does': 'Waist',
  'guide.thumb': 'Thumb',
  'guide.thumb.does': 'One arm',
  'guide.pinky': 'Little finger',
  'guide.pinky.does': 'Other arm',
  'guide.pinch': 'Pinch',
  'guide.pinch.does': 'Spin',
  'guide.circle': 'Open and close hand 3 times',
  'guide.circle.does': 'Both puppets circle',
  'guide.hands': 'Left hand works him, right hand works her',

  'dance.title': 'Dance Along',
  'dance.attract': 'Raise Your Hands',
  'dance.attract.how': 'Show your palms to the camera',
  'dance.cheer': 'Well Done!',
  'dance.finale': 'Wonderful!',
  'dance.finale.how': 'Your puppets danced',
  'step.arms': 'Arms Up',
  'step.arms.how': 'Straighten your thumb and little finger',
  'step.head': 'Bow the Head',
  'step.head.how': 'Bend your middle finger',
  'step.one': 'One Arm',
  'step.one.how': 'Bend your little finger, keep your thumb straight',
  'step.other': 'Other Arm',
  'step.other.how': 'Bend your thumb, keep your little finger straight',
  'step.waist': 'Bend the Waist',
  'step.waist.how': 'Bend your ring finger',
  'step.spin': 'Ghoomar Spin',
  'step.spin.how': 'Touch your thumb to your first finger',
};

export type Key = keyof typeof EN;

const HI: Record<Key, string> = {
  'start.title': 'राजस्थान लोक कठपुतली रंगमंच',
  'start.tagline': 'अपने हाथों से कठपुतली नचाइए',
  'start.button': 'शुरू करें',

  'footer.language': 'भाषा बदलें',
  'back': 'वापस',

  'guide.title': 'आपकी उंगलियाँ',
  'guide.middle': 'बीच की उंगली',
  'guide.middle.does': 'सिर',
  'guide.ring': 'अनामिका',
  'guide.ring.does': 'कमर',
  'guide.thumb': 'अंगूठा',
  'guide.thumb.does': 'एक हाथ',
  'guide.pinky': 'छोटी उंगली',
  'guide.pinky.does': 'दूसरा हाथ',
  'guide.pinch': 'चुटकी',
  'guide.pinch.does': 'घूमर',
  'guide.hands': 'बायाँ हाथ पुरुष को, दायाँ हाथ महिला को चलाता है',

  'dance.title': 'नृत्य करें',
  'dance.attract': 'हाथ उठाइए',
  'dance.attract.how': 'कैमरे को हथेली दिखाइए',
  'dance.cheer': 'शाबाश!',
  'dance.finale': 'वाह! शाबाश!',
  'dance.finale.how': 'आपकी कठपुतली नाच उठी',
  'step.arms': 'हाथ ऊपर',
  'step.arms.how': 'अंगूठा और छोटी उंगली सीधी करें',
  'step.head': 'सिर झुकाओ',
  'step.head.how': 'बीच की उंगली मोड़ें',
  'step.one': 'एक हाथ',
  'step.one.how': 'छोटी उंगली मोड़ें, अंगूठा सीधा रखें',
  'step.other': 'दूसरा हाथ',
  'step.other.how': 'अंगूठा मोड़ें, छोटी उंगली सीधी रखें',
  'step.waist': 'कमर झुकाओ',
  'step.waist.how': 'अनामिका मोड़ें',
  'step.spin': 'घूमर',
  'step.spin.how': 'अंगूठे से तर्जनी को छुएं',
};

// Only the start, footer and back texts are translated for these; the rest shows in English
const PARTIAL: Record<Exclude<Lang, 'en' | 'hi'>, Partial<Record<Key, string>>> = {
  mr: { 'start.title': 'राजस्थानी लोक कठपुतली रंगमंच', 'start.tagline': 'तुमच्या हातांनी कठपुतलीला नाचवा', 'start.button': 'सुरू करा', 'footer.language': 'भाषा बदला', 'back': 'मागे' },
  gu: { 'start.title': 'રાજસ્થાની લોક કઠપૂતળી થિયેટર', 'start.tagline': 'તમારા હાથથી કઠપૂતળીને નચાવો', 'start.button': 'શરૂ કરો', 'footer.language': 'ભાષા બદલો', 'back': 'પાછળ' },
  bn: { 'start.title': 'রাজস্থানী লোক পুতুল নাট্যমঞ্চ', 'start.tagline': 'আপনার হাত দিয়ে পুতুলকে নাচান', 'start.button': 'শুরু করুন', 'footer.language': 'ভাষা পরিবর্তন করুন', 'back': 'ফিরে যান' },
  ta: { 'start.title': 'ராஜஸ்தான் நாட்டுப்புற பொம்மலாட்ட அரங்கம்', 'start.tagline': 'உங்கள் கைகளால் பொம்மையை ஆட வையுங்கள்', 'start.button': 'தொடங்கு', 'footer.language': 'மொழியை மாற்று', 'back': 'பின்செல்' },
  pa: { 'start.title': 'ਰਾਜਸਥਾਨੀ ਲੋਕ ਕਠਪੁਤਲੀ ਥੀਏਟਰ', 'start.tagline': 'ਆਪਣੇ ਹੱਥਾਂ ਨਾਲ ਕਠਪੁਤਲੀ ਨੂੰ ਨਚਾਓ', 'start.button': 'ਸ਼ੁਰੂ ਕਰੋ', 'footer.language': 'ਭਾਸ਼ਾ ਬਦਲੋ', 'back': 'ਪਿੱਛੇ' },
};

const STRINGS: Record<Lang, Partial<Record<Key, string>>> = { en: EN, hi: HI, ...PARTIAL };

export const LANGUAGES: { id: Lang; name: string }[] = [
  { id: 'en', name: 'English' },
  { id: 'hi', name: 'हिन्दी' },
  { id: 'mr', name: 'मराठी' },
  { id: 'gu', name: 'ગુજરાતી' },
  { id: 'bn', name: 'বাংলা' },
  { id: 'ta', name: 'தமிழ்' },
  { id: 'pa', name: 'ਪੰਜਾਬੀ' },
];

let current: Lang = 'en';

export const getLang = (): Lang => current;
export const t = (key: Key): string => STRINGS[current][key] ?? EN[key];

// Applies to elements already on the page and any added later through setKey
export function setLang(lang: Lang): void {
  current = lang;
  document.documentElement.lang = lang;
  for (const node of document.querySelectorAll<HTMLElement>('[data-i18n]')) {
    node.textContent = t(node.dataset.i18n as Key);
  }
  for (const node of document.querySelectorAll<HTMLElement>('[data-i18n-label]')) {
    node.setAttribute('aria-label', t(node.dataset.i18nLabel as Key));
  }
}

export function setKey(node: HTMLElement, key: Key | null): void {
  if (key) {
    node.dataset.i18n = key;
    node.textContent = t(key);
  } else {
    delete node.dataset.i18n;
    node.textContent = '';
  }
}
