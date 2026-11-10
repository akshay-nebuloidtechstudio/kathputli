// Every word on screen lives here. Elements carry data-i18n="key", so switching language updates the whole page.
// A language may leave keys out; those fall back to English.

export type Lang =
  | 'en' | 'hi' | 'mr' | 'gu' | 'bn' | 'ta' | 'pa'
  | 'es' | 'fr' | 'de' | 'pt' | 'it' | 'ja' | 'ko' | 'zh' | 'ar' | 'ru' | 'th' | 'vi' | 'id' | 'tr' | 'nl' | 'pl' | 'sv';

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
  'howto.head': 'Bend your little finger to bow the head',
  'howto.waist': 'Bend your ring finger to bow the waist',
  'howto.one': 'Bend your index finger to raise the arm. Straighten it to lower it',
  'howto.other': 'Bend your middle finger to raise the other arm. Straighten it to lower it',
  'howto.jump': 'Fold your thumb down, like counting 5 to 4, to hop',
  'howto.spin': 'Touch your thumb tip to your little finger tip to spin',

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
  'howto.head': 'छोटी उंगली मोड़ें, सिर झुकेगा',
  'howto.waist': 'अनामिका मोड़ें, कमर झुकेगी',
  'howto.one': 'तर्जनी मोड़ें, हाथ उठेगा। सीधी रखें, हाथ नीचे आएगा',
  'howto.other': 'बीच की उंगली मोड़ें, दूसरा हाथ उठेगा। सीधी रखें, हाथ नीचे आएगा',
  'howto.jump': 'अंगूठा नीचे मोड़ें, कठपुतली उछलेगी',
  'howto.spin': 'अंगूठे की नोक छोटी उंगली की नोक से छुएं, कठपुतली घूमेगी',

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

// Partly translated; missing keys show in English. The Indian languages also cover the finger guide and the
// raise-your-hands hint and How-to-play cards; the international ones (fr to sv) cover only the start screen, language label and Back.
const PARTIAL: Record<Exclude<Lang, 'en' | 'hi'>, Partial<Record<Key, string>>> = {
  mr: { 'howto.head': 'करंगळी वाकवा, डोके झुकेल', 'howto.waist': 'अनामिका वाकवा, कंबर झुकेल', 'howto.one': 'तर्जनी वाकवा, हात वर जाईल. सरळ ठेवा, हात खाली येईल', 'howto.other': 'मधले बोट वाकवा, दुसरा हात वर जाईल. सरळ ठेवा, हात खाली येईल', 'howto.jump': 'अंगठा खाली वाकवा, कठपुतळी उडी मारेल', 'howto.spin': 'अंगठ्याचे टोक करंगळीच्या टोकाला लावा, कठपुतळी फिरेल', 'start.title.first':'राजस्थानी', 'start.title': 'लोक कठपुतली रंगमंच', 'start.tagline': 'तुमच्या हातांनी कठपुतलीला नाचवा', 'start.button': 'सुरू करा', 'footer.language': 'भाषा बदला', 'back': 'मागे', 'guide.title': 'तुमची बोटे', 'guide.index': 'तर्जनी बोट', 'guide.index.does': 'एक हात', 'guide.middle': 'मधले बोट', 'guide.middle.does': 'दुसरा हात', 'guide.ring': 'अनामिका', 'guide.ring.does': 'कंबर', 'guide.thumb': 'अंगठा', 'guide.thumb.does': 'उसळी', 'guide.pinky': 'करंगळी', 'guide.pinky.does': 'डोके', 'guide.pinch': 'चिमूट', 'guide.pinch.does': 'गिरकी', 'guide.circle': 'हात ३ वेळा उघडा आणि बंद करा', 'guide.circle.does': 'दोन्ही कठपुतळ्या फेर धरतात', 'guide.hands': 'डावा हात पुरुषाला, उजवा हात स्त्रीला चालवतो', 'dance.attract': 'हात वर करा', 'dance.attract.how': 'कॅमेऱ्याला तळहात दाखवा' },
  gu: { 'howto.head': 'ટચલી આંગળી વાળો, માથું નમશે', 'howto.waist': 'અનામિકા વાળો, કમર નમશે', 'howto.one': 'તર્જની વાળો, હાથ ઊંચો થશે. સીધી રાખો, હાથ નીચે આવશે', 'howto.other': 'વચલી આંગળી વાળો, બીજો હાથ ઊંચો થશે. સીધી રાખો, હાથ નીચે આવશે', 'howto.jump': 'અંગૂઠો નીચે વાળો, કઠપૂતળી ઉછળશે', 'howto.spin': 'અંગૂઠાનો ટેરવો ટચલી આંગળીના ટેરવાને અડાડો, કઠપૂતળી ગોળ ફરશે', 'start.title.first':'રાજસ્થાની', 'start.title': 'લોક કઠપૂતળી થિયેટર', 'start.tagline': 'તમારા હાથથી કઠપૂતળીને નચાવો', 'start.button': 'શરૂ કરો', 'footer.language': 'ભાષા બદલો', 'back': 'પાછળ', 'guide.title': 'તમારી આંગળીઓ', 'guide.index': 'તર્જની આંગળી', 'guide.index.does': 'એક હાથ', 'guide.middle': 'વચલી આંગળી', 'guide.middle.does': 'બીજો હાથ', 'guide.ring': 'અનામિકા', 'guide.ring.does': 'કમર', 'guide.thumb': 'અંગૂઠો', 'guide.thumb.does': 'ઉછાળ', 'guide.pinky': 'ટચલી આંગળી', 'guide.pinky.does': 'માથું', 'guide.pinch': 'ચપટી', 'guide.pinch.does': 'ગોળ ફરવું', 'guide.circle': 'હાથ ૩ વાર ખોલો અને બંધ કરો', 'guide.circle.does': 'બંને કઠપૂતળીઓ ગોળ ફરે', 'guide.hands': 'ડાબો હાથ પુરુષને, જમણો હાથ સ્ત્રીને ચલાવે છે', 'dance.attract': 'હાથ ઉપર કરો', 'dance.attract.how': 'કેમેરાને હથેળી બતાવો' },
  bn: { 'howto.head': 'কড়ে আঙুল মুড়ুন, মাথা নত হবে', 'howto.waist': 'অনামিকা মুড়ুন, কোমর নত হবে', 'howto.one': 'তর্জনী মুড়ুন, হাত উঠবে। সোজা রাখুন, হাত নামবে', 'howto.other': 'মধ্যমা মুড়ুন, অন্য হাত উঠবে। সোজা রাখুন, হাত নামবে', 'howto.jump': 'বুড়ো আঙুল নিচে মুড়ুন, পুতুল লাফাবে', 'howto.spin': 'বুড়ো আঙুলের ডগা কড়ে আঙুলের ডগায় ছোঁয়ান, পুতুল ঘুরবে', 'start.title.first':'রাজস্থানী', 'start.title': 'লোক পুতুল নাট্যমঞ্চ', 'start.tagline': 'আপনার হাত দিয়ে পুতুলকে নাচান', 'start.button': 'শুরু করুন', 'footer.language': 'ভাষা পরিবর্তন করুন', 'back': 'ফিরে যান', 'guide.title': 'আপনার আঙুল', 'guide.index': 'তর্জনী', 'guide.index.does': 'এক হাত', 'guide.middle': 'মধ্যমা', 'guide.middle.does': 'অন্য হাত', 'guide.ring': 'অনামিকা', 'guide.ring.does': 'কোমর', 'guide.thumb': 'বুড়ো আঙুল', 'guide.thumb.does': 'লাফ', 'guide.pinky': 'কড়ে আঙুল', 'guide.pinky.does': 'মাথা', 'guide.pinch': 'চিমটি', 'guide.pinch.does': 'ঘোরা', 'guide.circle': 'হাত ৩ বার খুলুন ও বন্ধ করুন', 'guide.circle.does': 'দুই পুতুল ঘুরে নাচে', 'guide.hands': 'বাঁ হাতে পুরুষ, ডান হাতে নারী পুতুল চলে', 'dance.attract': 'হাত তুলুন', 'dance.attract.how': 'ক্যামেরায় হাতের তালু দেখান' },
  ta: { 'howto.head': 'சுண்டு விரலை மடக்குங்கள், தலை குனியும்', 'howto.waist': 'மோதிர விரலை மடக்குங்கள், இடுப்பு குனியும்', 'howto.one': 'சுட்டுவிரலை மடக்குங்கள், கை உயரும். நேராக வையுங்கள், கை இறங்கும்', 'howto.other': 'நடுவிரலை மடக்குங்கள், மற்றொரு கை உயரும். நேராக வையுங்கள், கை இறங்கும்', 'howto.jump': 'கட்டைவிரலை கீழே மடக்குங்கள், பொம்மை குதிக்கும்', 'howto.spin': 'கட்டைவிரல் நுனியை சுண்டு விரல் நுனியில் தொடுங்கள், பொம்மை சுழலும்', 'start.title.first':'ராஜஸ்தான்', 'start.title': 'நாட்டுப்புற பொம்மலாட்ட அரங்கம்', 'start.tagline': 'உங்கள் கைகளால் பொம்மையை ஆட வையுங்கள்', 'start.button': 'தொடங்கு', 'footer.language': 'மொழியை மாற்று', 'back': 'பின்செல்', 'guide.title': 'உங்கள் விரல்கள்', 'guide.index': 'சுட்டுவிரல்', 'guide.index.does': 'ஒரு கை', 'guide.middle': 'நடுவிரல்', 'guide.middle.does': 'மற்றொரு கை', 'guide.ring': 'மோதிர விரல்', 'guide.ring.does': 'இடுப்பு', 'guide.thumb': 'கட்டைவிரல்', 'guide.thumb.does': 'துள்ளல்', 'guide.pinky': 'சுண்டு விரல்', 'guide.pinky.does': 'தலை', 'guide.pinch': 'கிள்ளுதல்', 'guide.pinch.does': 'சுழற்சி', 'guide.circle': 'கையை 3 முறை திறந்து மூடுங்கள்', 'guide.circle.does': 'இரு பொம்மைகளும் சுற்றும்', 'guide.hands': 'இடது கை ஆணையும், வலது கை பெண்ணையும் இயக்கும்', 'dance.attract': 'கைகளை உயர்த்துங்கள்', 'dance.attract.how': 'கேமராவுக்கு உள்ளங்கையைக் காட்டுங்கள்' },
  pa: { 'howto.head': 'ਛੋਟੀ ਉਂਗਲ ਮੋੜੋ, ਸਿਰ ਝੁਕੇਗਾ', 'howto.waist': 'ਅਨਾਮਿਕਾ ਮੋੜੋ, ਕਮਰ ਝੁਕੇਗੀ', 'howto.one': 'ਤਰਜਨੀ ਮੋੜੋ, ਬਾਂਹ ਉੱਪਰ ਜਾਵੇਗੀ। ਸਿੱਧੀ ਰੱਖੋ, ਬਾਂਹ ਹੇਠਾਂ ਆਵੇਗੀ', 'howto.other': 'ਵਿਚਕਾਰਲੀ ਉਂਗਲ ਮੋੜੋ, ਦੂਜੀ ਬਾਂਹ ਉੱਪਰ ਜਾਵੇਗੀ। ਸਿੱਧੀ ਰੱਖੋ, ਬਾਂਹ ਹੇਠਾਂ ਆਵੇਗੀ', 'howto.jump': 'ਅੰਗੂਠਾ ਹੇਠਾਂ ਮੋੜੋ, ਕਠਪੁਤਲੀ ਉਛਲੇਗੀ', 'howto.spin': 'ਅੰਗੂਠੇ ਦਾ ਸਿਰਾ ਛੋਟੀ ਉਂਗਲ ਦੇ ਸਿਰੇ ਨਾਲ ਛੂਹੋ, ਕਠਪੁਤਲੀ ਘੁੰਮੇਗੀ', 'start.title.first':'ਰਾਜਸਥਾਨੀ', 'start.title': 'ਲੋਕ ਕਠਪੁਤਲੀ ਥੀਏਟਰ', 'start.tagline': 'ਆਪਣੇ ਹੱਥਾਂ ਨਾਲ ਕਠਪੁਤਲੀ ਨੂੰ ਨਚਾਓ', 'start.button': 'ਸ਼ੁਰੂ ਕਰੋ', 'footer.language': 'ਭਾਸ਼ਾ ਬਦਲੋ', 'back': 'ਪਿੱਛੇ', 'guide.title': 'ਤੁਹਾਡੀਆਂ ਉਂਗਲਾਂ', 'guide.index': 'ਤਰਜਨੀ ਉਂਗਲ', 'guide.index.does': 'ਇੱਕ ਬਾਂਹ', 'guide.middle': 'ਵਿਚਕਾਰਲੀ ਉਂਗਲ', 'guide.middle.does': 'ਦੂਜੀ ਬਾਂਹ', 'guide.ring': 'ਅਨਾਮਿਕਾ', 'guide.ring.does': 'ਕਮਰ', 'guide.thumb': 'ਅੰਗੂਠਾ', 'guide.thumb.does': 'ਉਛਾਲ', 'guide.pinky': 'ਛੋਟੀ ਉਂਗਲ', 'guide.pinky.does': 'ਸਿਰ', 'guide.pinch': 'ਚੁਟਕੀ', 'guide.pinch.does': 'ਘੁੰਮਣਾ', 'guide.circle': 'ਹੱਥ 3 ਵਾਰ ਖੋਲ੍ਹੋ ਤੇ ਬੰਦ ਕਰੋ', 'guide.circle.does': 'ਦੋਵੇਂ ਕਠਪੁਤਲੀਆਂ ਗੋਲ ਘੁੰਮਦੀਆਂ ਹਨ', 'guide.hands': 'ਖੱਬਾ ਹੱਥ ਆਦਮੀ ਨੂੰ, ਸੱਜਾ ਹੱਥ ਔਰਤ ਨੂੰ ਚਲਾਉਂਦਾ ਹੈ', 'dance.attract': 'ਹੱਥ ਉੱਪਰ ਕਰੋ', 'dance.attract.how': 'ਕੈਮਰੇ ਨੂੰ ਹਥੇਲੀ ਦਿਖਾਓ' },
  fr: { 'start.title.first': 'Rajasthan', 'start.title': 'Théâtre de marionnettes folkloriques', 'start.tagline': 'Faites danser la marionnette avec vos mains', 'start.button': 'Lancer le spectacle', 'footer.language': 'Changer de langue', 'back': 'Retour' },
  es: { 'start.title.first': 'Rajastán', 'start.title': 'Teatro de títeres folclórico', 'start.tagline': 'Haz bailar al títere con tus manos', 'start.button': 'Iniciar el espectáculo', 'footer.language': 'Cambiar idioma', 'back': 'Atrás' },
  de: { 'start.title.first': 'Rajasthan', 'start.title': 'Volkspuppentheater', 'start.tagline': 'Lass die Puppe mit deinen Händen tanzen', 'start.button': 'Show starten', 'footer.language': 'Sprache ändern', 'back': 'Zurück' },
  it: { 'start.title.first': 'Rajasthan', 'start.title': 'Teatro dei burattini popolare', 'start.tagline': 'Fai ballare il burattino con le mani', 'start.button': 'Inizia lo spettacolo', 'footer.language': 'Cambia lingua', 'back': 'Indietro' },
  pt: { 'start.title.first': 'Rajastão', 'start.title': 'Teatro de fantoches popular', 'start.tagline': 'Faça a marionete dançar com as mãos', 'start.button': 'Iniciar o espetáculo', 'footer.language': 'Mudar idioma', 'back': 'Voltar' },
  ru: { 'start.title.first': 'Раджастхан', 'start.title': 'Народный театр кукол', 'start.tagline': 'Заставьте куклу танцевать руками', 'start.button': 'Начать шоу', 'footer.language': 'Сменить язык', 'back': 'Назад' },
  ja: { 'start.title.first': 'ラジャスタン', 'start.title': '民族人形劇場', 'start.tagline': '手で人形を踊らせよう', 'start.button': 'ショーを始める', 'footer.language': '言語を変更', 'back': '戻る' },
  zh: { 'start.title.first': '拉贾斯坦', 'start.title': '民间木偶剧场', 'start.tagline': '用你的双手让木偶跳舞', 'start.button': '开始表演', 'footer.language': '更改语言', 'back': '返回' },
  ko: { 'start.title.first': '라자스탄', 'start.title': '민속 인형극장', 'start.tagline': '손으로 인형을 춤추게 하세요', 'start.button': '공연 시작', 'footer.language': '언어 변경', 'back': '뒤로' },
  ar: { 'start.title.first': 'راجستان', 'start.title': 'مسرح الدمى الشعبي', 'start.tagline': 'اجعل الدمية ترقص بيديك', 'start.button': 'ابدأ العرض', 'footer.language': 'تغيير اللغة', 'back': 'رجوع' },
  th: { 'start.title.first': 'ราชสถาน', 'start.title': 'โรงละครหุ่นพื้นบ้าน', 'start.tagline': 'ทำให้หุ่นเต้นด้วยมือของคุณ', 'start.button': 'เริ่มการแสดง', 'footer.language': 'เปลี่ยนภาษา', 'back': 'ย้อนกลับ' },
  vi: { 'start.title.first': 'Rajasthan', 'start.title': 'Nhà hát múa rối dân gian', 'start.tagline': 'Điều khiển con rối nhảy múa bằng đôi tay', 'start.button': 'Bắt đầu biểu diễn', 'footer.language': 'Đổi ngôn ngữ', 'back': 'Quay lại' },
  id: { 'start.title.first': 'Rajasthan', 'start.title': 'Teater Boneka Rakyat', 'start.tagline': 'Buat boneka menari dengan tanganmu', 'start.button': 'Mulai Pertunjukan', 'footer.language': 'Ganti bahasa', 'back': 'Kembali' },
  tr: { 'start.title.first': 'Racastan', 'start.title': 'Halk Kukla Tiyatrosu', 'start.tagline': 'Kuklayı ellerinle dans ettir', 'start.button': 'Gösteriyi Başlat', 'footer.language': 'Dili değiştir', 'back': 'Geri' },
  nl: { 'start.title.first': 'Rajasthan', 'start.title': 'Volkspoppentheater', 'start.tagline': 'Laat de pop dansen met je handen', 'start.button': 'Start de show', 'footer.language': 'Taal wijzigen', 'back': 'Terug' },
  pl: { 'start.title.first': 'Radżastan', 'start.title': 'Ludowy teatr lalek', 'start.tagline': 'Spraw, by lalka tańczyła dzięki twoim dłoniom', 'start.button': 'Rozpocznij pokaz', 'footer.language': 'Zmień język', 'back': 'Wstecz' },
  sv: { 'start.title.first': 'Rajasthan', 'start.title': 'Folklig dockteater', 'start.tagline': 'Få dockan att dansa med dina händer', 'start.button': 'Starta showen', 'footer.language': 'Byt språk', 'back': 'Tillbaka' },
};

const STRINGS: Record<Lang, Partial<Record<Key, string>>> = { en: EN, hi: HI, ...PARTIAL };

// The language menu (src/footer.ts) shows two groups in a two-column grid, filled row by row in this order
export type LangGroup = 'world' | 'india';
export const LANGUAGES: { id: Lang; name: string; group: LangGroup }[] = [
  { id: 'en', name: 'English', group: 'world' },
  { id: 'es', name: 'Español', group: 'world' },
  { id: 'fr', name: 'Français', group: 'world' },
  { id: 'de', name: 'Deutsch', group: 'world' },
  { id: 'pt', name: 'Português', group: 'world' },
  { id: 'it', name: 'Italiano', group: 'world' },
  { id: 'ja', name: '日本語', group: 'world' },
  { id: 'ko', name: '한국어', group: 'world' },
  { id: 'zh', name: '中文（简体）', group: 'world' },
  { id: 'ar', name: 'العربية', group: 'world' },
  { id: 'ru', name: 'Русский', group: 'world' },
  { id: 'th', name: 'ไทย', group: 'world' },
  { id: 'vi', name: 'Tiếng Việt', group: 'world' },
  { id: 'id', name: 'Bahasa Indonesia', group: 'world' },
  { id: 'tr', name: 'Türkçe', group: 'world' },
  { id: 'nl', name: 'Nederlands', group: 'world' },
  { id: 'pl', name: 'Polski', group: 'world' },
  { id: 'sv', name: 'Svenska', group: 'world' },
  { id: 'hi', name: 'हिन्दी', group: 'india' },
  { id: 'mr', name: 'मराठी', group: 'india' },
  { id: 'gu', name: 'ગુજરાતી', group: 'india' },
  { id: 'bn', name: 'বাংলা', group: 'india' },
  { id: 'ta', name: 'தமிழ்', group: 'india' },
  { id: 'pa', name: 'ਪੰਜਾਬੀ', group: 'india' },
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
