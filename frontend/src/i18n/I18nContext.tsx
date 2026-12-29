import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react";
import type { LanguageCode } from "../types/auth";

export type TranslationKey =
  | "appName"
  | "appTagline"
  | "navOverview"
  | "navDonor"
  | "navEligibility"
  | "navRequests"
  | "navInventory"
  | "navExpiry"
  | "navFacilities"
  | "navEducation"
  | "navOrgan"
  | "navAdmin"
  | "navNotifications"
  | "signOut"
  | "assistantTitle"
  | "assistantSubtitle"
  | "assistantPlaceholder"
  | "assistantSend"
  | "assistantConfirm"
  | "assistantCancel"
  | "assistantQuickHint"
  | "voiceStart"
  | "voiceStop"
  | "voiceUnsupported"
  | "freshnessLive"
  | "freshnessRecent"
  | "freshnessStale"
  | "availabilityDisclaimer"
  | "medicalSafetyNotice"
  | "organNotice"
  | "loginBadge"
  | "loginHeadline1"
  | "loginHeadline2"
  | "loginSubtitle"
  | "loginCardTitle"
  | "loginCardSub"
  | "continueWithGoogle"
  | "loginProtectedNote"
  | "dashSubtitle"
  | "nearbyBanks"
  | "emergencyRequestBtn"
  | "kpiActiveRequests"
  | "kpiAvailableUnits"
  | "kpiVerifiedFacilities"
  | "kpiExpiryAlerts"
  | "kpiUnreadAlerts"
  | "stockOverviewTitle"
  | "stockOverviewSub"
  | "liveDataBadge"
  | "recentRequestsTitle"
  | "viewAll"
  | "noRequestsEmpty"
  | "createRequestBtn"
  | "fefoHealthTitle"
  | "donorSetupTitle"
  | "donorSetupSub"
  | "donorSetupBtn"
  | "markAvailable"
  | "setUnavailable"
  | "greetingMorning"
  | "greetingAfternoon"
  | "greetingEvening"
  | "refresh"
  | "donorPortalSub"
  | "bloodGroup"
  | "availabilityLabel"
  | "city"
  | "saveDonorBtn"
  | "historyTitle"
  | "requestsSub"
  | "createReqHeading"
  | "componentLabel"
  | "unitsNeeded"
  | "urgencyLabel"
  | "hospitalName"
  | "submitRequestBtn"
  | "activeRequestsTitle"
  | "inventorySub"
  | "addUnitHeading"
  | "addUnitBtn"
  | "expirySub"
  | "runSweepBtn"
  | "facilitiesSub"
  | "useLiveLocation"
  | "searchBtn"
  | "navigateBtn"
  | "profileTitle"
  | "profileSub"
  | "saveChanges"
  | "organAwarenessOnly"
  | "organSub"
  | "organLinkLabel"
  | "forgotPassword"
  | "resetTitle"
  | "resetSub"
  | "sendResetBtn"
  | "backToSignIn"
  | "resetSentMsg";

const MESSAGES: Record<LanguageCode, Record<TranslationKey, string>> = {
  en: {
    appName: "HEMO LINK AI",
    appTagline: "BloodLink AI Ecosystem",
    navOverview: "Overview",
    navDonor: "Donor Portal",
    navEligibility: "Eligibility Check",
    navRequests: "Emergency Requests",
    navInventory: "Blood Inventory (FEFO)",
    navExpiry: "Expiry & Wastage",
    navFacilities: "Facilities & Map",
    navEducation: "Donation Education",
    navOrgan: "Organ Awareness",
    navAdmin: "Admin Verification",
    navNotifications: "Notifications",
    signOut: "Sign Out",
    assistantTitle: "HEMO LINK AI Assistant",
    assistantSubtitle: "One unified assistant · Understand • Guide • Act",
    assistantPlaceholder: "Ask or speak in English, Tamil, Tanglish, Hindi, Hinglish...",
    assistantSend: "Send",
    assistantConfirm: "Confirm & Execute",
    assistantCancel: "Cancel Action",
    assistantQuickHint:
      "Try asking in any language: \"Is O+ blood available?\", \"O+ irukka?\", \"O+ chahiye\", or \"How can I register as a donor?\"",
    voiceStart: "Voice input",
    voiceStop: "Stop listening",
    voiceUnsupported: "Voice input is not supported in this browser. Text input remains active.",
    freshnessLive: "Live",
    freshnessRecent: "Recently Updated",
    freshnessStale: "Stale — Verify with bank",
    availabilityDisclaimer:
      "Voluntary availability does not mean medically eligible to donate. Final eligibility must always be assessed by authorized medical personnel.",
    medicalSafetyNotice:
      "Informational support only — does not diagnose, determine transfusion compatibility, or replace medical screening.",
    organNotice:
      "Awareness and official registration guidance only. This platform does not track organ availability, match donors, trade, or allocate organs.",
    loginBadge: "AI-Powered Blood Coordination",
    loginHeadline1: "Faster Matches.",
    loginHeadline2: "Zero Wastage.",
    loginSubtitle:
      "Connect voluntary blood donors, patients, hospitals, and blood banks with live inventory monitoring, expiry prevention, consent-based location sharing, and multilingual AI support.",
    loginCardTitle: "Sign in to HEMO LINK AI",
    loginCardSub: "Continue with your Google account to get started.",
    continueWithGoogle: "Continue with Google",
    loginProtectedNote: "Protected sign-in powered by Google",
    dashSubtitle: "Live overview of verified blood stock, emergency coordination, and nearby facilities.",
    nearbyBanks: "Nearby Banks",
    emergencyRequestBtn: "Emergency Request",
    kpiActiveRequests: "Active Requests",
    kpiAvailableUnits: "Available Blood Units",
    kpiVerifiedFacilities: "Verified Facilities",
    kpiExpiryAlerts: "Expiry Alerts",
    kpiUnreadAlerts: "Unread Alerts",
    stockOverviewTitle: "Blood Group Stock Overview",
    stockOverviewSub: "Real available units reported by blood banks",
    liveDataBadge: "Live Data",
    recentRequestsTitle: "Recent Emergency Requests",
    viewAll: "View all",
    noRequestsEmpty: "No active blood requests right now.",
    createRequestBtn: "Create a Blood Request",
    fefoHealthTitle: "FEFO Shelf-Life Health",
    donorSetupTitle: "Complete your donor profile",
    donorSetupSub: "Set your blood group, city, and consent preferences to receive alerts.",
    donorSetupBtn: "Setup Donor Profile",
    markAvailable: "Mark Available",
    setUnavailable: "Set Unavailable",
    greetingMorning: "Good morning",
    greetingAfternoon: "Good afternoon",
    greetingEvening: "Good evening",
    refresh: "Refresh",
    donorPortalSub: "Manage voluntary availability, explicit consent settings, and response history.",
    bloodGroup: "Blood Group",
    availabilityLabel: "Voluntary Availability",
    city: "City",
    saveDonorBtn: "Save Donor Profile",
    historyTitle: "Donor Response History",
    requestsSub: "Consent-first emergency coordination across 8 tracked lifecycle states.",
    createReqHeading: "Create Emergency Blood Request",
    componentLabel: "Component",
    unitsNeeded: "Units Needed",
    urgencyLabel: "Urgency",
    hospitalName: "Hospital Name",
    submitRequestBtn: "Submit Blood Request",
    activeRequestsTitle: "Active & Recorded Requests",
    inventorySub: "Individual blood unit tracking prioritized automatically by First Expiry, First Out (FEFO).",
    addUnitHeading: "Register Blood Unit",
    addUnitBtn: "Add Unit to Inventory",
    expirySub: "Automated expiry monitoring, wastage risk reports, and reference shelf-life rules.",
    runSweepBtn: "Run Expiry Sweep Now",
    facilitiesSub: "Use live GPS location to view nearby blood banks on the map and inspect stock freshness.",
    useLiveLocation: "Use My Live Location",
    searchBtn: "Search",
    navigateBtn: "Navigate",
    profileTitle: "Account Settings",
    profileSub: "Manage your personal details, phone number, and preferred language.",
    saveChanges: "Save Changes",
    organAwarenessOnly: "Awareness Only",
    organSub: "Educational awareness and official government registration guidance only.",
    organLinkLabel: "Visit Official NOTTO Portal",
    forgotPassword: "Forgot password?",
    resetTitle: "Reset your password",
    resetSub: "Enter your registered email address and we will send you a secure reset link.",
    sendResetBtn: "Send Reset Link",
    backToSignIn: "Back to Sign In",
    resetSentMsg: "If an account exists for that email, a password reset link has been sent. Please check your inbox and spam folder.",
  },
  ta: {
    appName: "ஹீமோ லிங்க் AI",
    appTagline: "இரத்த ஒருங்கிணைப்பு அமைப்பு",
    navOverview: "மேலோட்டம்",
    navDonor: "கொடையாளர் மையம்",
    navEligibility: "தகுதி சரிபார்ப்பு",
    navRequests: "அவசரக் கோரிக்கைகள்",
    navInventory: "இரத்த இருப்பு (FEFO)",
    navExpiry: "காலாவதி & வீணாக்கம்",
    navFacilities: "மருத்துவமனைகள் & வரைபடம்",
    navEducation: "இரத்ததான விழிப்புணர்வு",
    navOrgan: "உறுப்பு தான விழிப்புணர்வு",
    navAdmin: "நிர்வாக சரிபார்ப்பு",
    navNotifications: "அறிவிப்புகள்",
    signOut: "வெளியேறு",
    assistantTitle: "HEMO LINK AI உதவியாளர்",
    assistantSubtitle: "ஒரே ஒருங்கிணைந்த உதவியாளர் · புரிதல் • வழிகாட்டல் • செயல்பாடு",
    assistantPlaceholder: "தமிழ், Tanglish, English அல்லது Hindi-ல் கேட்கவும் / பேசவும்...",
    assistantSend: "அனுப்பு",
    assistantConfirm: "உறுதிப்படுத்திச் செயல்படுத்து",
    assistantCancel: "ரத்து செய்",
    assistantQuickHint:
      "எந்த மொழியிலும் கேளுங்கள்: \"O+ இரத்தம் உள்ளதா?\", \"O+ irukka?\", \"எப்படி பதிவு செய்வது?\"",
    voiceStart: "குரல் உள்ளீடு",
    voiceStop: "நிறுத்து",
    voiceUnsupported: "இந்த உலாவியில் குரல் உள்ளீடு ஆதரிக்கப்படவில்லை. எழுத்து உள்ளீட்டைப் பயன்படுத்தலாம்.",
    freshnessLive: "நேரலை",
    freshnessRecent: "சமீபத்தில் புதுப்பிக்கப்பட்டது",
    freshnessStale: "பழைய தகவல் — வங்கியில் சரிபார்க்கவும்",
    availabilityDisclaimer:
      "தன்னார்வ தயார்நிலை என்பது மருத்துவ தகுதியை உறுதிசெய்யாது. இறுதித் தகுதியை அங்கீகரிக்கப்பட்ட மருத்துவ நிபுணர்களே மதிப்பிடுவார்கள்.",
    medicalSafetyNotice:
      "தகவல் உதவி மட்டுமே — நோய் கண்டறிதல், இரத்தப் பொருத்தம் தீர்மானித்தல் அல்லது மருத்துவ பரிசோதனையை மாற்றாது.",
    organNotice:
      "விழிப்புணர்வு மற்றும் அதிகாரப்பூர்வ பதிவு வழிகாட்டல் மட்டுமே. உறுப்பு இருப்பு கண்காணிப்பு, பொருத்தம் அல்லது ஒதுக்கீடு செய்யப்படாது.",
    loginBadge: "AI இரத்த ஒருங்கிணைப்பு தளம்",
    loginHeadline1: "விரைவான இணைப்பு.",
    loginHeadline2: "பூஜ்ஜிய வீணாக்கம்.",
    loginSubtitle:
      "தன்னார்வ இரத்தக் கொடையாளர்கள், நோயாளிகள், மருத்துவமனைகள் மற்றும் இரத்த வங்கிகளை நேரலை இருப்பு கண்காணிப்பு, காலாவதி தடுப்பு மற்றும் பன்மொழி AI உதவியுடன் இணைக்கிறது.",
    loginCardTitle: "HEMO LINK AI-ல் உள்நுழையவும்",
    loginCardSub: "தொடங்க உங்கள் Google கணக்கைப் பயன்படுத்தவும்.",
    continueWithGoogle: "Google மூலம் தொடரவும்",
    loginProtectedNote: "Google மூலம் பாதுகாப்பான உள்நுழைவு",
    dashSubtitle: "இரத்த இருப்பு, அவசரக் கோரிக்கைகள் மற்றும் அருகிலுள்ள மையங்களின் நேரலை நிலை.",
    nearbyBanks: "அருகிலுள்ள வங்கிகள்",
    emergencyRequestBtn: "அவசரக் கோரிக்கை",
    kpiActiveRequests: "செயலில் உள்ள கோரிக்கைகள்",
    kpiAvailableUnits: "கிடைக்கும் இரத்த அலகுகள்",
    kpiVerifiedFacilities: "அங்கீகரிக்கப்பட்ட மையங்கள்",
    kpiExpiryAlerts: "காலாவதி எச்சரிக்கைகள்",
    kpiUnreadAlerts: "படிக்காத அறிவிப்புகள்",
    stockOverviewTitle: "இரத்த வகை இருப்பு மேலோட்டம்",
    stockOverviewSub: "இரத்த வங்கிகள் பதிவு செய்த நேரலை அலகுகள்",
    liveDataBadge: "நேரலை",
    recentRequestsTitle: "சமீபத்திய அவசரக் கோரிக்கைகள்",
    viewAll: "அனைத்தையும் காண்க",
    noRequestsEmpty: "தற்போது செயலில் உள்ள அவசரக் கோரிக்கைகள் இல்லை.",
    createRequestBtn: "இரத்தக் கோரிக்கை உருவாக்கவும்",
    fefoHealthTitle: "FEFO காலாவதி ஆரோக்கியம்",
    donorSetupTitle: "கொடையாளர் சுயவிவரத்தை நிறைவு செய்யவும்",
    donorSetupSub: "அறிவிப்புகளைப் பெற உங்கள் இரத்த வகை, நகரம் மற்றும் அனுமதிகளை அமைக்கவும்.",
    donorSetupBtn: "கொடையாளர் விவரம் அமை",
    markAvailable: "தயார் என அமை",
    setUnavailable: "கிடைக்கவில்லை என அமை",
    greetingMorning: "காலை வணக்கம்",
    greetingAfternoon: "மதிய வணக்கம்",
    greetingEvening: "மாலை வணக்கம்",
    refresh: "புதுப்பி",
    donorPortalSub: "தன்னார்வ தயார்நிலை, அனுமதிகள் மற்றும் பதிலளிப்பு வரலாற்றை நிர்வகிக்கவும்.",
    bloodGroup: "இரத்த வகை",
    availabilityLabel: "தன்னார்வ தயார்நிலை",
    city: "நகரம்",
    saveDonorBtn: "கொடையாளர் விவரத்தை சேமி",
    historyTitle: "கொடையாளர் பதில் வரலாறு",
    requestsSub: "8 நிலைகளைக் கொண்ட வெளிப்படையான அவசர ஒருங்கிணைப்பு.",
    createReqHeading: "புதிய அவசர இரத்தக் கோரிக்கை",
    componentLabel: "இரத்தக் கூறு",
    unitsNeeded: "தேவைப்படும் அலகுகள்",
    urgencyLabel: "அவசர நிலை",
    hospitalName: "மருத்துவமனை பெயர்",
    submitRequestBtn: "கோரிக்கையை சமர்ப்பி",
    activeRequestsTitle: "செயலில் உள்ள & பதிவு செய்யப்பட்ட கோரிக்கைகள்",
    inventorySub: "FEFO (முதலில் காலாவதியாகுபவை முதலில்) முறையில் அலகு கண்காணிப்பு.",
    addUnitHeading: "இரத்த அலகை சேர்க்கவும்",
    addUnitBtn: "இருப்பில் சேர்",
    expirySub: "தானியங்கி காலாவதி கண்காணிப்பு மற்றும் வீணாக்க தடுப்பு அறிக்கை.",
    runSweepBtn: "காலாவதி ஆய்வை இயக்கு",
    facilitiesSub: "நேரலை GPS இருப்பிடம் மூலம் அருகிலுள்ள இரத்த வங்கிகளை வரைபடத்தில் காண்க.",
    useLiveLocation: "எனது நேரலை இருப்பிடத்தைப் பயன்படுத்து",
    searchBtn: "தேடு",
    navigateBtn: "வழிகாட்டுதல்",
    profileTitle: "கணக்கு அமைப்புகள்",
    profileSub: "உங்கள் பெயர், தொலைபேசி எண் மற்றும் விருப்ப மொழியை மாற்றவும்.",
    saveChanges: "மாற்றங்களை சேமி",
    organAwarenessOnly: "விழிப்புணர்வு மட்டும்",
    organSub: "விழிப்புணர்வு மற்றும் அதிகாரப்பூர்வ அரசு பதிவு வழிகாட்டல் மட்டுமே.",
    organLinkLabel: "அதிகாரப்பூர்வ NOTTO தளம்",
    forgotPassword: "கடவுச்சொல் மறந்துவிட்டதா?",
    resetTitle: "கடவுச்சொல்லை மீட்டமைக்கவும்",
    resetSub: "உங்கள் பதிவு செய்யப்பட்ட மின்னஞ்சலை உள்ளிடவும். பாதுகாப்பான மீட்டமைப்பு இணைப்பு அனுப்பப்படும்.",
    sendResetBtn: "மீட்டமைப்பு இணைப்பை அனுப்பு",
    backToSignIn: "உள்நுழைவுக்குத் திரும்பு",
    resetSentMsg: "அந்த மின்னஞ்சலில் கணக்கு இருந்தால், கடவுச்சொல் மீட்டமைப்பு இணைப்பு அனுப்பப்பட்டுள்ளது. இன்பாக்ஸ் மற்றும் ஸ்பேம் கோப்புறையைப் பார்க்கவும்.",
  },
  hi: {
    appName: "हीमो लिंक AI",
    appTagline: "ब्लडलिंक AI पारिस्थितिकी तंत्र",
    navOverview: "अवलोकन",
    navDonor: "रक्तदाता पोर्टल",
    navEligibility: "पात्रता जांच",
    navRequests: "आपातकालीन अनुरोध",
    navInventory: "रक्त भंडार (FEFO)",
    navExpiry: "समाप्ति और अपव्यय",
    navFacilities: "अस्पताल और मानचित्र",
    navEducation: "रक्तदान शिक्षा",
    navOrgan: "अंगदान जागरूकता",
    navAdmin: "प्रशासनिक सत्यापन",
    navNotifications: "सूचनाएँ",
    signOut: "साइन आउट",
    assistantTitle: "HEMO LINK AI सहायक",
    assistantSubtitle: "एक एकीकृत सहायक · समझें • मार्गदर्शन करें • कार्य करें",
    assistantPlaceholder: "हिंदी, Hinglish, English या Tamil में पूछें / बोलें...",
    assistantSend: "भेजें",
    assistantConfirm: "पुष्टि करें और निष्पादित करें",
    assistantCancel: "रद्द करें",
    assistantQuickHint:
      "किसी भी भाषा में पूछें: \"O+ रक्त उपलब्ध है?\", \"O+ chahiye\", \"रक्तदाता कैसे बनें?\"",
    voiceStart: "वॉइस इनपुट",
    voiceStop: "सुनना बंद करें",
    voiceUnsupported: "इस ब्राउज़र में वॉइस इनपुट समर्थित नहीं है। टेक्स्ट इनपुट सक्रिय है।",
    freshnessLive: "लाइव",
    freshnessRecent: "हाल ही में अपडेटेड",
    freshnessStale: "पुरानी जानकारी — बैंक से पुष्टि करें",
    availabilityDisclaimer:
      "स्वैच्छिक उपलब्धता का अर्थ चिकित्सीय रूप से रक्तदान के योग्य होना नहीं है। अंतिम पात्रता केवल अधिकृत चिकित्सा कर्मी तय करेंगे।",
    medicalSafetyNotice:
      "केवल सूचनात्मक सहायता — यह निदान, रक्त मिलान निर्णय या चिकित्सा जांच का विकल्प नहीं है।",
    organNotice:
      "केवल जागरूकता और आधिकारिक पंजीकरण मार्गदर्शन। यह मंच अंग उपलब्धता ट्रैकिंग, मिलान, व्यापार या आवंटन नहीं करता।",
    loginBadge: "AI आधारित रक्त समन्वय मंच",
    loginHeadline1: "तेज़ मिलान।",
    loginHeadline2: "शून्य अपव्यय।",
    loginSubtitle:
      "स्वैच्छिक रक्तदाताओं, रोगियों, अस्पतालों और ब्लड बैंकों को लाइव स्टॉक निगरानी, समाप्ति रोकथाम और बहुभाषी AI सहायता से जोड़ता है।",
    loginCardTitle: "HEMO LINK AI में साइन इन करें",
    loginCardSub: "शुरू करने के लिए अपने Google खाते से आगे बढ़ें।",
    continueWithGoogle: "Google से जारी रखें",
    loginProtectedNote: "Google द्वारा सुरक्षित साइन-इन",
    dashSubtitle: "सत्यापित रक्त भंडार, आपातकालीन अनुरोधों और निकटतम केंद्रों का लाइव अवलोकन।",
    nearbyBanks: "निकटतम बैंक",
    emergencyRequestBtn: "आपातकालीन अनुरोध",
    kpiActiveRequests: "सक्रिय अनुरोध",
    kpiAvailableUnits: "उपलब्ध रक्त यूनिट",
    kpiVerifiedFacilities: "सत्यापित केंद्र",
    kpiExpiryAlerts: "समाप्ति अलर्ट",
    kpiUnreadAlerts: "अपठित सूचनाएँ",
    stockOverviewTitle: "रक्त समूह स्टॉक अवलोकन",
    stockOverviewSub: "ब्लड बैंकों द्वारा रिपोर्ट की गई वास्तविक यूनिट",
    liveDataBadge: "लाइव डेटा",
    recentRequestsTitle: "हालिया आपातकालीन अनुरोध",
    viewAll: "सभी देखें",
    noRequestsEmpty: "अभी कोई सक्रिय रक्त अनुरोध नहीं है।",
    createRequestBtn: "रक्त अनुरोध बनाएँ",
    fefoHealthTitle: "FEFO शेल्फ-लाइफ स्वास्थ्य",
    donorSetupTitle: "अपनी रक्तदाता प्रोफ़ाइल पूरी करें",
    donorSetupSub: "अलर्ट पाने के लिए अपना रक्त समूह, शहर और सहमति सेट करें।",
    donorSetupBtn: "रक्तदाता प्रोफ़ाइल सेट करें",
    markAvailable: "उपलब्ध चिह्नित करें",
    setUnavailable: "अनुपलब्ध सेट करें",
    greetingMorning: "सुप्रभात",
    greetingAfternoon: "नमस्कार",
    greetingEvening: "शुभ संध्या",
    refresh: "रीफ़्रेश",
    donorPortalSub: "स्वैच्छिक उपलब्धता, सहमति नियंत्रण और इतिहास प्रबंधित करें।",
    bloodGroup: "रक्त समूह",
    availabilityLabel: "स्वैच्छिक उपलब्धता",
    city: "शहर",
    saveDonorBtn: "रक्तदाता प्रोफ़ाइल सहेजें",
    historyTitle: "रक्तदाता प्रतिक्रिया इतिहास",
    requestsSub: "8 चरणों में सहमति-आधारित आपातकालीन समन्वय।",
    createReqHeading: "नया आपातकालीन रक्त अनुरोध",
    componentLabel: "रक्त घटक",
    unitsNeeded: "आवश्यक यूनिट",
    urgencyLabel: "तात्कालिकता",
    hospitalName: "अस्पताल का नाम",
    submitRequestBtn: "अनुरोध सबमिट करें",
    activeRequestsTitle: "सक्रिय और दर्ज अनुरोध",
    inventorySub: "FEFO (पहले समाप्ति, पहले उपयोग) क्रम में यूनिट ट्रैकिंग।",
    addUnitHeading: "रक्त यूनिट जोड़ें",
    addUnitBtn: "स्टॉक में जोड़ें",
    expirySub: "स्वचालित समाप्ति निगरानी और अपव्यय जोखिम रिपोर्ट।",
    runSweepBtn: "समाप्ति जांच चलाएँ",
    facilitiesSub: "लाइव GPS से निकटतम ब्लड बैंक मानचित्र पर देखें।",
    useLiveLocation: "मेरी लाइव लोकेशन उपयोग करें",
    searchBtn: "खोजें",
    navigateBtn: "दिशा-निर्देश",
    profileTitle: "खाता सेटिंग्स",
    profileSub: "अपना नाम, फ़ोन नंबर और पसंदीदा भाषा बदलें।",
    saveChanges: "परिवर्तन सहेजें",
    organAwarenessOnly: "केवल जागरूकता",
    organSub: "केवल शैक्षिक जागरूकता और आधिकारिक पंजीकरण मार्गदर्शन।",
    organLinkLabel: "आधिकारिक NOTTO पोर्टल खोलें",
    forgotPassword: "पासवर्ड भूल गए?",
    resetTitle: "पासवर्ड रीसेट करें",
    resetSub: "अपना पंजीकृत ईमेल दर्ज करें। हम आपको एक सुरक्षित रीसेट लिंक भेजेंगे।",
    sendResetBtn: "रीसेट लिंक भेजें",
    backToSignIn: "साइन इन पर वापस जाएँ",
    resetSentMsg: "यदि उस ईमेल से कोई खाता है, तो पासवर्ड रीसेट लिंक भेज दिया गया है। कृपया अपना इनबॉक्स और स्पैम फ़ोल्डर जांचें।",
  },
};

export const LANGUAGE_OPTIONS: Array<{ code: LanguageCode; label: string; speechLang: string }> = [
  { code: "en", label: "English", speechLang: "en-IN" },
  { code: "ta", label: "தமிழ் (Tamil)", speechLang: "ta-IN" },
  { code: "hi", label: "हिन्दी (Hindi)", speechLang: "hi-IN" },
];

interface I18nContextValue {
  language: LanguageCode;
  setLanguage: (lang: LanguageCode) => void;
  t: (key: TranslationKey) => string;
  speechLang: string;
}

const I18nContext = createContext<I18nContextValue | null>(null);

export function I18nProvider({
  children,
  initialLanguage = "en",
}: {
  children: ReactNode;
  initialLanguage?: LanguageCode;
}) {
  const [language, setLanguageState] = useState<LanguageCode>(() => {
    try {
      const saved = window.localStorage.getItem("hemolink_lang");
      if (saved === "en" || saved === "ta" || saved === "hi") return saved;
    } catch {
      // Ignore storage restrictions
    }
    return initialLanguage;
  });

  const setLanguage = useCallback((lang: LanguageCode) => {
    setLanguageState(lang);
    try {
      window.localStorage.setItem("hemolink_lang", lang);
    } catch {
      // Ignore storage restrictions
    }
    document.documentElement.lang = lang;
  }, []);

  const t = useCallback((key: TranslationKey): string => MESSAGES[language][key], [language]);

  const speechLang = useMemo(
    () => LANGUAGE_OPTIONS.find((opt) => opt.code === language)?.speechLang ?? "en-IN",
    [language]
  );

  const value = useMemo(
    () => ({ language, setLanguage, t, speechLang }),
    [language, setLanguage, t, speechLang]
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nContextValue {
  const ctx = useContext(I18nContext);
  if (!ctx) {
    throw new Error("useI18n must be used inside <I18nProvider>");
  }
  return ctx;
}
