// Every word on screen lives here. Elements carry data-i18n="key", so switching language updates the whole page.
// A language may leave keys out; those fall back to English.

export type Lang = 'en' | 'hi' | 'mr' | 'gu' | 'bn' | 'ta' | 'pa';

const EN = {
  'start.title.first': 'Rajasthan',
  'start.title': 'Folk Puppet Theater',
  'start.tagline': 'Make the puppet dance with your hands',
  'start.button': 'Play the Show',

  'footer.language': 'Change language',
  'back': 'Back',

  'guide.title': 'Your Fingers',
  'guide.index': 'Index finger',
  'guide.index.does': 'One arm',
  'guide.middle': 'Middle finger',
  'guide.middle.does': 'Other arm',
  'guide.ring': 'Ring finger',
  'guide.ring.does': 'Waist',
  'guide.thumb': 'Thumb',
  'guide.thumb.does': 'Jump',
  'guide.pinky': 'Little finger',
  'guide.pinky.does': 'Head',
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
  'step.arms.how': 'Straighten your index and middle finger',
  'step.head': 'Bow the Head',
  'step.head.how': 'Bend your little finger',
  'step.one': 'One Arm',
  'step.one.how': 'Bend your index finger, keep your middle finger straight',
  'step.other': 'Other Arm',
  'step.other.how': 'Bend your middle finger, keep your index finger straight',
  'step.waist': 'Bend the Waist',
  'step.waist.how': 'Bend your ring finger',
  'step.spin': 'Ghoomar Spin',
  'step.spin.how': 'Touch your thumb to your little finger',
};

export type Key = keyof typeof EN;

const HI: Record<Key, string> = {
  'start.title.first': 'राजस्थान',
  'start.title': 'लोक कठपुतली रंगमंच',
  'start.tagline': 'अपने हाथों से कठपुतली नचाइए',
  'start.button': 'शुरू करें',

  'footer.language': 'भाषा बदलें',
  'back': 'वापस',

  'guide.title': 'आपकी उंगलियाँ',
  'guide.index': 'तर्जनी',
  'guide.index.does': 'एक हाथ',
  'guide.middle': 'बीच की उंगली',
  'guide.middle.does': 'दूसरा हाथ',
  'guide.ring': 'अनामिका',
  'guide.ring.does': 'कमर',
  'guide.thumb': 'अंगूठा',
  'guide.thumb.does': 'छलांग',
  'guide.pinky': 'छोटी उंगली',
  'guide.pinky.does': 'सिर',
  'guide.pinch': 'चुटकी',
  'guide.pinch.does': 'घूमर',
  'guide.circle': 'हाथ 3 बार खोलें और बंद करें',
  'guide.circle.does': 'दोनों कठपुतलियाँ घूमेंगी',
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
  mr: { 'start.title.first': 'राजस्थानी', 'start.title': 'लोक कठपुतली रंगमंच', 'start.tagline': 'तुमच्या हातांनी कठपुतलीला नाचवा', 'start.button': 'सुरू करा', 'footer.language': 'भाषा बदला', 'back': 'मागे', 'guide.title': 'तुमची बोटे', 'guide.index': 'तर्जनी बोट', 'guide.index.does': 'एक हात', 'guide.middle': 'मधले बोट', 'guide.middle.does': 'दुसरा हात', 'guide.ring': 'अनामिका', 'guide.ring.does': 'कंबर', 'guide.thumb': 'अंगठा', 'guide.thumb.does': 'उसळी', 'guide.pinky': 'करंगळी', 'guide.pinky.does': 'डोके', 'guide.pinch': 'चिमूट', 'guide.pinch.does': 'गिरकी', 'guide.circle': 'हात ३ वेळा उघडा आणि बंद करा', 'guide.circle.does': 'दोन्ही कठपुतळ्या फेर धरतात', 'guide.hands': 'डावा हात पुरुषाला, उजवा हात स्त्रीला चालवतो', 'dance.attract': 'हात वर करा', 'dance.attract.how': 'कॅमेऱ्याला तळहात दाखवा' },
  gu: { 'start.title.first': 'રાજસ્થાની', 'start.title': 'લોક કઠપૂતળી થિયેટર', 'start.tagline': 'તમારા હાથથી કઠપૂતળીને નચાવો', 'start.button': 'શરૂ કરો', 'footer.language': 'ભાષા બદલો', 'back': 'પાછળ', 'guide.title': 'તમારી આંગળીઓ', 'guide.index': 'તર્જની આંગળી', 'guide.index.does': 'એક હાથ', 'guide.middle': 'વચલી આંગળી', 'guide.middle.does': 'બીજો હાથ', 'guide.ring': 'અનામિકા', 'guide.ring.does': 'કમર', 'guide.thumb': 'અંગૂઠો', 'guide.thumb.does': 'ઉછાળ', 'guide.pinky': 'ટચલી આંગળી', 'guide.pinky.does': 'માથું', 'guide.pinch': 'ચપટી', 'guide.pinch.does': 'ગોળ ફરવું', 'guide.circle': 'હાથ ૩ વાર ખોલો અને બંધ કરો', 'guide.circle.does': 'બંને કઠપૂતળીઓ ગોળ ફરે', 'guide.hands': 'ડાબો હાથ પુરુષને, જમણો હાથ સ્ત્રીને ચલાવે છે', 'dance.attract': 'હાથ ઉપર કરો', 'dance.attract.how': 'કેમેરાને હથેળી બતાવો' },
  bn: { 'start.title.first': 'রাজস্থানী', 'start.title': 'লোক পুতুল নাট্যমঞ্চ', 'start.tagline': 'আপনার হাত দিয়ে পুতুলকে নাচান', 'start.button': 'শুরু করুন', 'footer.language': 'ভাষা পরিবর্তন করুন', 'back': 'ফিরে যান', 'guide.title': 'আপনার আঙুল', 'guide.index': 'তর্জনী', 'guide.index.does': 'এক হাত', 'guide.middle': 'মধ্যমা', 'guide.middle.does': 'অন্য হাত', 'guide.ring': 'অনামিকা', 'guide.ring.does': 'কোমর', 'guide.thumb': 'বুড়ো আঙুল', 'guide.thumb.does': 'লাফ', 'guide.pinky': 'কড়ে আঙুল', 'guide.pinky.does': 'মাথা', 'guide.pinch': 'চিমটি', 'guide.pinch.does': 'ঘোরা', 'guide.circle': 'হাত ৩ বার খুলুন ও বন্ধ করুন', 'guide.circle.does': 'দুই পুতুল ঘুরে নাচে', 'guide.hands': 'বাঁ হাতে পুরুষ, ডান হাতে নারী পুতুল চলে', 'dance.attract': 'হাত তুলুন', 'dance.attract.how': 'ক্যামেরায় হাতের তালু দেখান' },
  ta: { 'start.title.first': 'ராஜஸ்தான்', 'start.title': 'நாட்டுப்புற பொம்மலாட்ட அரங்கம்', 'start.tagline': 'உங்கள் கைகளால் பொம்மையை ஆட வையுங்கள்', 'start.button': 'தொடங்கு', 'footer.language': 'மொழியை மாற்று', 'back': 'பின்செல்', 'guide.title': 'உங்கள் விரல்கள்', 'guide.index': 'சுட்டுவிரல்', 'guide.index.does': 'ஒரு கை', 'guide.middle': 'நடுவிரல்', 'guide.middle.does': 'மற்றொரு கை', 'guide.ring': 'மோதிர விரல்', 'guide.ring.does': 'இடுப்பு', 'guide.thumb': 'கட்டைவிரல்', 'guide.thumb.does': 'துள்ளல்', 'guide.pinky': 'சுண்டு விரல்', 'guide.pinky.does': 'தலை', 'guide.pinch': 'கிள்ளுதல்', 'guide.pinch.does': 'சுழற்சி', 'guide.circle': 'கையை 3 முறை திறந்து மூடுங்கள்', 'guide.circle.does': 'இரு பொம்மைகளும் சுற்றும்', 'guide.hands': 'இடது கை ஆணையும், வலது கை பெண்ணையும் இயக்கும்', 'dance.attract': 'கைகளை உயர்த்துங்கள்', 'dance.attract.how': 'கேமராவுக்கு உள்ளங்கையைக் காட்டுங்கள்' },
  pa: { 'start.title.first': 'ਰਾਜਸਥਾਨੀ', 'start.title': 'ਲੋਕ ਕਠਪੁਤਲੀ ਥੀਏਟਰ', 'start.tagline': 'ਆਪਣੇ ਹੱਥਾਂ ਨਾਲ ਕਠਪੁਤਲੀ ਨੂੰ ਨਚਾਓ', 'start.button': 'ਸ਼ੁਰੂ ਕਰੋ', 'footer.language': 'ਭਾਸ਼ਾ ਬਦਲੋ', 'back': 'ਪਿੱਛੇ', 'guide.title': 'ਤੁਹਾਡੀਆਂ ਉਂਗਲਾਂ', 'guide.index': 'ਤਰਜਨੀ ਉਂਗਲ', 'guide.index.does': 'ਇੱਕ ਬਾਂਹ', 'guide.middle': 'ਵਿਚਕਾਰਲੀ ਉਂਗਲ', 'guide.middle.does': 'ਦੂਜੀ ਬਾਂਹ', 'guide.ring': 'ਅਨਾਮਿਕਾ', 'guide.ring.does': 'ਕਮਰ', 'guide.thumb': 'ਅੰਗੂਠਾ', 'guide.thumb.does': 'ਉਛਾਲ', 'guide.pinky': 'ਛੋਟੀ ਉਂਗਲ', 'guide.pinky.does': 'ਸਿਰ', 'guide.pinch': 'ਚੁਟਕੀ', 'guide.pinch.does': 'ਘੁੰਮਣਾ', 'guide.circle': 'ਹੱਥ 3 ਵਾਰ ਖੋਲ੍ਹੋ ਤੇ ਬੰਦ ਕਰੋ', 'guide.circle.does': 'ਦੋਵੇਂ ਕਠਪੁਤਲੀਆਂ ਗੋਲ ਘੁੰਮਦੀਆਂ ਹਨ', 'guide.hands': 'ਖੱਬਾ ਹੱਥ ਆਦਮੀ ਨੂੰ, ਸੱਜਾ ਹੱਥ ਔਰਤ ਨੂੰ ਚਲਾਉਂਦਾ ਹੈ', 'dance.attract': 'ਹੱਥ ਉੱਪਰ ਕਰੋ', 'dance.attract.how': 'ਕੈਮਰੇ ਨੂੰ ਹਥੇਲੀ ਦਿਖਾਓ' },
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
