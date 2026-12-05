/**
 * English and Arabic for the phone setup page.
 *
 * Two kinds of text reach this page and only one of them lives here:
 *
 *  - the page's own chrome - buttons, headings, hints, toasts - below;
 *  - every field label, option name and step title, which the DISPLAY sends in the
 *    schema. Those are translated on the device (SetupConfigSchema for the built-in
 *    settings, `label_ar` / `labels_ar` in tv-settings.json for the layout controls)
 *    and selected by the `lang` this module holds, which rides along on the request.
 *
 * Putting the schema's strings here instead would have meant a dictionary keyed by
 * English text, going stale the moment anyone edited tv-settings.json.
 */
import { computed, ref } from 'vue'

const STORAGE_KEY = 'setupLang'

const STRINGS = {
  en: {
    allLayouts: 'All layouts',
    fewerLayouts: 'Show fewer layouts',
    layoutForHome: 'For home',
    layoutForSharedRoom: 'For shared rooms',
    layoutForMasjid: 'For masjids',
    appTitle: 'Prayer display setup',
    connecting: 'Connecting…',
    connected: 'Connected · app {0}',
    unreachable: 'Could not reach the display',
    display: 'Prayer display',
    loading: 'Loading…',

    mosque: 'Mosque',
    searchMosque: 'Search by name or city',
    typeTwo: 'Type at least 2 characters to search',
    noMosques: 'No mosques found for "{0}"',
    mosqueSet: 'Mosque set to {0}',
    mosqueFailed: 'Could not set the mosque',
    notSet: 'Not set',
    unknown: 'Unknown',

    notListedTitle: "Can't find your mosque?",
    notListedHint: 'Read its times from its website, use calculated times, or ask us to add it.',
    useCalculatedShort: 'Use calculated times',
    requestMosqueShort: 'Ask us to add a mosque',
    decrease: 'Decrease',
    increase: 'Increase',
    useCalculated: 'Use calculated prayer times',
    useCalculatedSub: 'Times worked out for your city. Ready right away.',
    requestMosque: 'Ask us to add your mosque',
    requestMosqueSub: "Send its website and we'll add its real times.",
    calcTitle: 'Calculated times',
    searchCity: 'Search for your city',
    searching: 'Searching…',
    noPlaces: 'No places found. Try the city name only.',
    change: 'Change',
    calcMethod: 'Calculation method',
    asrTime: 'Asr time',
    asrStandard: 'Standard',
    asrHanafi: 'Hanafi (later)',
    iqamah: 'Iqamah',
    iqamahAfterAdhan: 'After the adhan',
    iqamahFixed: 'Fixed times',
    iqamahAfterAdhanSub: 'Minutes after each adhan.',
    iqamahFixedSub: 'The same clock time every day. Maghrib stays minutes after the adhan, since sunset moves through the year.',
    iqamahFixedMissing: 'Enter a time for every prayer',
    minutesShort: 'min',
    fajr: 'Fajr', dhuhr: 'Dhuhr', asr: 'Asr', maghrib: 'Maghrib', isha: 'Isha',
    useTheseTimes: 'Use these times',
    calculatedSet: 'Using calculated times for {0}',
    calculatedFor: 'Calculated times · {0}',
    requestIntro: "We add mosques by reading their published timetable. Tell us where to find it.",
    reqName: 'Mosque name',
    reqWebsite: 'Website with prayer times',
    reqCity: 'City',
    reqContact: 'Your email (optional, to tell you when it is added)',
    sendRequest: 'Send request',
    sending: 'Sending…',
    requestThanks: "Thank you. We'll check the website and add your mosque, usually within a few days. Until then, the display can show calculated times.",
    useCalculatedMeanwhile: 'Use calculated times for now',
    fromWebsiteShort: 'Read times from its website',
    altWebsite: 'From its website',
    altWebsiteSub: 'We read its times every day',
    altCalc: 'Calculated times',
    altCalcSub: 'Worked out for your city, ready now',
    altRequest: 'Ask us to add it',
    altRequestSub: 'We add it, usually within a few days',
    webTitle: 'Mosque website',
    webIntro: "We'll read the prayer times from the mosque's website now, and check it again every night.",
    webCity: 'City of the mosque',
    webRead: 'Read prayer times',
    webReading: 'Reading the website… this can take up to half a minute.',
    webCheck: "Found on {0}. Check today's times:",
    webPickOne: 'The page has more than one timetable. Tap the right one.',
    webExistingTitle: 'We already have this mosque',
    webExistingSub: 'This website belongs to a mosque in our directory, with its prayer times. Tap it to use it.',
    webReadAnyway: 'Read the website anyway',
    webMonthly: 'Monthly timetable',
    webAdhan: 'Adhan',
    webIqamah: 'Iqamah',
    sunrise: 'Sunrise',
    webUnreachable: "Couldn't open that website. Check the address and try again.",
    webUnreadable: "We couldn't read prayer times from that page. Our team has been told and will look at it.",
    webExpired: 'That reading is too old. Read the website again.',
    webTooMany: 'Too many tries. Please try again in an hour.',
    requestFailed: 'Could not send the request',
    requestTooSoon: 'You already sent a request recently. Please try again in an hour.',
    requestBadWebsite: 'That website address does not look right. Check it and try again.',
    requestOffline: 'The display could not reach the internet. Check its Wi-Fi and try again.',

    back: 'Back',
    skip: 'Skip',
    skipAll: 'Skip remaining setup',
    saveContinue: 'Save & continue',
    /** The mosque step's own button. Not "Save & continue": the mosque was saved the
     *  moment it was picked, and this step is only being passed through. */
    continueStep: 'Continue',
    finish: 'Finish',
    saving: 'Saving…',
    saveFailed: 'Could not save',

    play: 'Play on the display',
    stop: 'Stop',
    playFailed: 'Could not play',
    uploadPhoto: 'Upload a photo',
    uploadRecording: 'Upload a recording',
    uploaded: 'Uploaded to this display',
    uploadFailed: 'Upload failed',
    yourPhoto: 'Your photo (this screen)',
    yourAdhan: 'Your adhan (this screen)',

    /** The fold-away block of individual theme colours (ColorSet.vue). "Own" rather
     *  than "custom" or "advanced": it is the one phrasing that says these override
     *  the preset without implying the reader is about to break something. */
    ownColours: 'Set the colours yourself',

    save: 'Save settings',
    discard: 'Discard',
    saved: 'Saved ✓',
    savedToast: 'Saved to the display',
    nothingToSave: 'Nothing to save',
    couldNotSave: 'Could not save',
    discarded: 'Changes discarded',
    deviceControls: 'Device controls',
    deviceControlsSum: 'Volume, silence, updates',
    volume: 'Volume',
    volumeFailed: 'Could not set volume',
    brightness: 'Brightness',
    brightnessFailed: 'Could not set brightness',
    notSupported: 'Not supported',
    adhanNow: 'Adhan playing now',
    adhanNowSum: 'Stops it on the display.',
    silence: 'Silence',
    silenced: 'Silenced',
    silenceFailed: 'Could not silence',
    dashboard: 'Dashboard',
    dashboardSum: 'Reload the board without rebooting.',
    restart: 'Restart',
    restarting: 'Dashboard restarting',
    restartFailed: 'Could not restart',
    displayRow: 'Display',
    displaySum: 'Full reboot. Takes about a minute.',
    reboot: 'Reboot',
    rebootConfirm: 'Reboot the display now? It will be blank for about a minute.',
    rebooting: 'Rebooting…',
    rebootFailed: 'Could not reboot',
    software: 'Software',
    check: 'Check',
    checking: 'Checking…',
    checkFailed: 'Could not check',
    version: 'Version {0}',
    boardEditing: 'Board editing',
    boardEditingSum: 'Shared PIN at the display',
    setUp: 'Set up',
    playing: 'Playing on the display',

    noToken: 'This link is missing its pairing code. Scan the QR code on the display again.',
    expired: 'This pairing code has expired. Tap New code on the display and scan again.',
    loadFailed: 'Could not load settings from the display.',

    langName: 'العربية',
  },

  ar: {
    allLayouts: 'جميع التصاميم',
    fewerLayouts: 'عرض تصاميم أقل',
    layoutForHome: 'للمنزل',
    layoutForSharedRoom: 'للأماكن المشتركة',
    layoutForMasjid: 'للمساجد',
    appTitle: 'إعداد شاشة الصلاة',
    connecting: 'جارٍ الاتصال…',
    connected: 'متصل · التطبيق {0}',
    unreachable: 'تعذّر الوصول إلى الشاشة',
    display: 'شاشة الصلاة',
    loading: 'جارٍ التحميل…',

    mosque: 'المسجد',
    searchMosque: 'ابحث بالاسم أو المدينة',
    typeTwo: 'اكتب حرفين على الأقل للبحث',
    noMosques: 'لا توجد مساجد مطابقة لـ "{0}"',
    mosqueSet: 'تم اختيار {0}',
    mosqueFailed: 'تعذّر تعيين المسجد',
    notSet: 'غير محدد',
    unknown: 'غير معروف',

    notListedTitle: 'لم تجد مسجدك؟',
    notListedHint: 'اقرأ أوقاته من موقعه، أو استخدم الأوقات المحسوبة، أو اطلب منا إضافته.',
    useCalculatedShort: 'استخدم الأوقات المحسوبة',
    requestMosqueShort: 'اطلب إضافة مسجد',
    decrease: 'إنقاص',
    increase: 'زيادة',
    useCalculated: 'استخدم أوقات الصلاة المحسوبة',
    useCalculatedSub: 'أوقات محسوبة لمدينتك، جاهزة فورًا.',
    requestMosque: 'اطلب إضافة مسجدك',
    requestMosqueSub: 'أرسل موقعه الإلكتروني وسنضيف أوقاته الفعلية.',
    calcTitle: 'الأوقات المحسوبة',
    searchCity: 'ابحث عن مدينتك',
    searching: 'جارٍ البحث…',
    noPlaces: 'لم يتم العثور على أماكن. جرّب اسم المدينة فقط.',
    change: 'تغيير',
    calcMethod: 'طريقة الحساب',
    asrTime: 'وقت العصر',
    asrStandard: 'الجمهور',
    asrHanafi: 'الحنفي (متأخر)',
    iqamah: 'الإقامة',
    iqamahAfterAdhan: 'بعد الأذان',
    iqamahFixed: 'أوقات ثابتة',
    iqamahAfterAdhanSub: 'عدد الدقائق بعد كل أذان.',
    iqamahFixedSub: 'نفس الوقت كل يوم. يبقى المغرب بالدقائق بعد الأذان لأن وقت الغروب يتغير خلال السنة.',
    iqamahFixedMissing: 'أدخل وقتًا لكل صلاة',
    minutesShort: 'د',
    fajr: 'الفجر', dhuhr: 'الظهر', asr: 'العصر', maghrib: 'المغرب', isha: 'العشاء',
    useTheseTimes: 'استخدم هذه الأوقات',
    calculatedSet: 'يتم استخدام الأوقات المحسوبة لـ {0}',
    calculatedFor: 'أوقات محسوبة · {0}',
    requestIntro: 'نضيف المساجد بقراءة جدول الصلاة المنشور لديها. أخبرنا أين نجده.',
    reqName: 'اسم المسجد',
    reqWebsite: 'الموقع الذي ينشر أوقات الصلاة',
    reqCity: 'المدينة',
    reqContact: 'بريدك الإلكتروني (اختياري، لنخبرك عند إضافته)',
    sendRequest: 'إرسال الطلب',
    sending: 'جارٍ الإرسال…',
    requestThanks: 'شكرًا لك. سنراجع الموقع ونضيف مسجدك، عادةً خلال أيام قليلة. وحتى ذلك الحين يمكن للشاشة عرض الأوقات المحسوبة.',
    useCalculatedMeanwhile: 'استخدم الأوقات المحسوبة الآن',
    fromWebsiteShort: 'اقرأ الأوقات من موقعه',
    altWebsite: 'من موقعه الإلكتروني',
    altWebsiteSub: 'نقرأ أوقاته كل يوم',
    altCalc: 'أوقات محسوبة',
    altCalcSub: 'محسوبة لمدينتك، جاهزة الآن',
    altRequest: 'اطلب منا إضافته',
    altRequestSub: 'نضيفه عادةً خلال أيام قليلة',
    webTitle: 'موقع المسجد',
    webIntro: 'سنقرأ أوقات الصلاة من موقع المسجد الآن، ونراجعه مرة أخرى كل ليلة.',
    webCity: 'مدينة المسجد',
    webRead: 'اقرأ أوقات الصلاة',
    webReading: 'جارٍ قراءة الموقع… قد يستغرق ذلك نصف دقيقة.',
    webCheck: 'وُجدت على {0}. تحقّق من أوقات اليوم:',
    webPickOne: 'في الصفحة أكثر من جدول. اضغط على الجدول الصحيح.',
    webExistingTitle: 'هذا المسجد موجود لدينا',
    webExistingSub: 'هذا الموقع لمسجد في دليلنا، مع أوقات صلاته. اضغط عليه لاستخدامه.',
    webReadAnyway: 'اقرأ الموقع على أي حال',
    webMonthly: 'جدول شهري',
    webAdhan: 'الأذان',
    webIqamah: 'الإقامة',
    sunrise: 'الشروق',
    webUnreachable: 'تعذّر فتح الموقع. تحقّق من العنوان وحاول مرة أخرى.',
    webUnreadable: 'لم نتمكن من قراءة أوقات الصلاة من تلك الصفحة. أبلغنا فريقنا وسيراجعها.',
    webExpired: 'هذه القراءة قديمة. اقرأ الموقع مرة أخرى.',
    webTooMany: 'محاولات كثيرة. يرجى المحاولة مرة أخرى بعد ساعة.',
    requestFailed: 'تعذّر إرسال الطلب',
    requestTooSoon: 'لقد أرسلت طلبًا مؤخرًا. يرجى المحاولة مرة أخرى بعد ساعة.',
    requestBadWebsite: 'يبدو أن عنوان الموقع غير صحيح. تحقق منه وحاول مرة أخرى.',
    requestOffline: 'تعذّر على الشاشة الوصول إلى الإنترنت. تحقق من اتصال Wi-Fi وحاول مرة أخرى.',

    back: 'رجوع',
    skip: 'تخطٍ',
    skipAll: 'تخطّي بقية الإعداد',
    saveContinue: 'حفظ ومتابعة',
    continueStep: 'متابعة',
    finish: 'إنهاء',
    saving: 'جارٍ الحفظ…',
    saveFailed: 'تعذّر الحفظ',

    play: 'تشغيل على الشاشة',
    stop: 'إيقاف',
    playFailed: 'تعذّر التشغيل',
    uploadPhoto: 'رفع صورة',
    uploadRecording: 'رفع تسجيل',
    uploaded: 'تم الرفع إلى هذه الشاشة',
    uploadFailed: 'فشل الرفع',
    yourPhoto: 'صورتك (هذه الشاشة)',
    yourAdhan: 'أذانك (هذه الشاشة)',

    ownColours: 'اختيار الألوان يدويًا',

    save: 'حفظ الإعدادات',
    discard: 'تراجع',
    saved: 'تم الحفظ ✓',
    savedToast: 'تم الحفظ على الشاشة',
    nothingToSave: 'لا يوجد ما يُحفظ',
    couldNotSave: 'تعذّر الحفظ',
    discarded: 'تم التراجع عن التغييرات',
    deviceControls: 'التحكم بالجهاز',
    deviceControlsSum: 'الصوت، الإسكات، التحديثات',
    volume: 'الصوت',
    volumeFailed: 'تعذّر ضبط الصوت',
    brightness: 'السطوع',
    brightnessFailed: 'تعذّر ضبط السطوع',
    notSupported: 'غير مدعوم',
    adhanNow: 'الأذان يُشغَّل الآن',
    adhanNowSum: 'يوقفه على الشاشة.',
    silence: 'إسكات',
    silenced: 'تم الإسكات',
    silenceFailed: 'تعذّر الإسكات',
    dashboard: 'اللوحة',
    dashboardSum: 'إعادة تحميل اللوحة دون إعادة تشغيل الجهاز.',
    restart: 'إعادة تحميل',
    restarting: 'جارٍ إعادة تحميل اللوحة',
    restartFailed: 'تعذّرت إعادة التحميل',
    displayRow: 'الجهاز',
    displaySum: 'إعادة تشغيل كاملة. تستغرق نحو دقيقة.',
    reboot: 'إعادة تشغيل',
    rebootConfirm: 'إعادة تشغيل الشاشة الآن؟ ستبقى فارغة نحو دقيقة.',
    rebooting: 'جارٍ إعادة التشغيل…',
    rebootFailed: 'تعذّرت إعادة التشغيل',
    software: 'البرنامج',
    check: 'تحقّق',
    checking: 'جارٍ التحقّق…',
    checkFailed: 'تعذّر التحقّق',
    version: 'الإصدار {0}',
    boardEditing: 'تحرير اللوحة',
    boardEditingSum: 'رمز PIN مشترك عند الشاشة',
    setUp: 'إعداد',
    playing: 'يُشغَّل على الشاشة',

    noToken: 'هذا الرابط ينقصه رمز الاقتران. امسح رمز QR على الشاشة مرة أخرى.',
    expired: 'انتهت صلاحية رمز الاقتران. اضغط «رمز جديد» على الشاشة ثم امسحه مرة أخرى.',
    loadFailed: 'تعذّر تحميل الإعدادات من الشاشة.',

    langName: 'English',
  },
}

/** Remembered per phone, not per pairing: the installer who reads Arabic reads it
 *  on the next frame too. Falls back to the browser's own language on a first visit. */
function initialLang() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY)
    if (saved === 'ar' || saved === 'en') return saved
  } catch (e) {
    // Private mode: the choice simply will not persist.
  }
  return (navigator.language || '').toLowerCase().startsWith('ar') ? 'ar' : 'en'
}

export const lang = ref(initialLang())
export const dir = computed(() => (lang.value === 'ar' ? 'rtl' : 'ltr'))
export const isArabic = computed(() => lang.value === 'ar')

/** `t('connected', '1.5.11')` - positional {0}, {1}… so Arabic can reorder them. */
export function t(key, ...args) {
  const table = STRINGS[lang.value] || STRINGS.en
  const value = table[key] ?? STRINGS.en[key] ?? key
  return args.length
    ? value.replace(/\{(\d+)\}/g, (m, i) => (args[i] === undefined ? m : args[i]))
    : value
}

export function setLang(next) {
  lang.value = next === 'ar' ? 'ar' : 'en'
  try { localStorage.setItem(STORAGE_KEY, lang.value) } catch (e) {}
  applyDocumentLang()
}

/** The page is one document: the <html> element carries the direction, so native
 *  controls (the select's own dropdown, the search field's clear button) flip too. */
export function applyDocumentLang() {
  const el = document.documentElement
  el.setAttribute('lang', lang.value)
  el.setAttribute('dir', dir.value)
}

export function toggleLang() {
  setLang(lang.value === 'ar' ? 'en' : 'ar')
}
