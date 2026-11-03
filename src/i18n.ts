// Every word on screen lives here. Elements carry data-i18n="key", so switching language updates the whole page.

export type Lang = 'en' | 'hi';

const EN = {
  'start.status': 'Kiosk Interactive Display · 55″ · Sensor Range 2.0 m',
  'start.theatre': 'Rajasthani Folk Puppet Theatre',
  'start.vision': 'Touchless AI Vision',
  'start.title': 'Kathputli',
  'start.subtitle': 'String Puppets of Rajasthan',
  'start.tagline': 'Make the puppets dance with your hands',
  'start.button': 'Start',
  'start.hint': 'Hold your palm over the button',

  'footer.privacy': 'Camera reads hand positions only. Nothing is recorded.',
  'footer.event': 'IITF 2026 · Pragati Maidan',
  'footer.language': 'Change language',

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
  'start.status': 'कियोस्क इंटरैक्टिव डिस्प्ले · 55″ · सेंसर रेंज 2.0 मी',
  'start.theatre': 'राजस्थानी लोक कठपुतली रंगमंच',
  'start.vision': 'टचलेस एआई विज़न',
  'start.title': 'कठपुतली',
  'start.subtitle': 'राजस्थान की कठपुतलियाँ',
  'start.tagline': 'अपने हाथों से कठपुतली नचाइए',
  'start.button': 'शुरू करें',
  'start.hint': 'हथेली को बटन पर रखिए',

  'footer.privacy': 'कैमरा केवल हाथों की स्थिति पढ़ता है। कुछ भी रिकॉर्ड नहीं होता।',
  'footer.event': 'आईआईटीएफ 2026 · प्रगति मैदान',
  'footer.language': 'भाषा बदलें',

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

const STRINGS: Record<Lang, Record<Key, string>> = { en: EN, hi: HI };

export const LANGUAGES: { id: Lang; name: string }[] = [
  { id: 'en', name: 'English' },
  { id: 'hi', name: 'हिन्दी' },
];

let current: Lang = 'en';

export const getLang = (): Lang => current;
export const t = (key: Key): string => STRINGS[current][key];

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
