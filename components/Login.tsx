
import React, { useState } from 'react';
import { AuthUser, UserRole, Language, SUPPORTED_LANGUAGES, Location } from '../types';
import { storageService } from '../services/storageService';

interface LoginProps {
  onLogin: (user: AuthUser, lang: Language) => void;
}

const translations: Record<Language, any> = {
  en: {
    title: "MEDGO",
    subtitle: "HEALTH CARE SERVICE",
    selectLang: "Select Language",
    patient: "Patient",
    worker: "Health Worker",
    username: "Username / Mobile",
    workerEmail: "Corporate Email (@medgo.com)",
    password: "Password / PIN",
    fullName: "Full Name",
    mobile: "Mobile Number",
    enter: "Sign In",
    register: "Create Account",
    loading: "Verifying...",
    locating: "Requesting Location...",
    haveAccount: "Already have an account? Login",
    noAccount: "New to MedGo? Register",
    invalidWorkerEmail: "Health Workers must use an @medgo.com email.",
    invalidLogin: "Invalid credentials. Please try again.",
    userExists: "User already registered. Please login or check password.",
    autoLogin: "Account found. Logging you in...",
    locationDenied: "Location access is needed to find nearby hospitals.",
    passwordRequirement: "Password must be at least 8 characters, include an uppercase letter, a lowercase letter, and a number."
  },
  hi: {
    title: "MEDGO",
    subtitle: "स्वास्थ्य सेवा",
    selectLang: "भाषा चुनें",
    patient: "मरीज",
    worker: "स्वास्थ्य कर्मी",
    username: "नाम / मोबाइल",
    workerEmail: "कॉर्पोरेट ईमेल (@medgo.com)",
    password: "पासवर्ड / पिन",
    fullName: "पूरा नाम",
    mobile: "मोबाइल नंबर",
    enter: "साइन इन करें",
    register: "खाता बनाएं",
    loading: "जांच हो रही है...",
    locating: "स्थान खोजा जा रहा है...",
    haveAccount: "पहले से खाता है? लॉगिन करें",
    noAccount: "मेडगो में नए हैं? रजिस्टर करें",
    invalidWorkerEmail: "स्वास्थ्य कर्मियों को @medgo.com ईमेल का उपयोग करना चाहिए।",
    invalidLogin: "गलत विवरण। फिर से प्रयास करें।",
    userExists: "उपयोगकर्ता पहले से पंजीकृत है। कृपया लॉगिन करें।",
    autoLogin: "खाता मिल गया। लॉगिन किया जा रहा है...",
    locationDenied: "पास के अस्पतालों को खोजने के लिए स्थान की अनुमति आवश्यक है।",
    passwordRequirement: "पासवर्ड कम से कम 8 वर्णों का होना चाहिए, इसमें एक बड़ा अक्षर, एक छोटा अक्षर और एक नंबर होना चाहिए।"
  },
  bn: {
    title: "MEDGO",
    subtitle: "স্বাস্থ্য সেবা",
    selectLang: "ভাষা নির্বাচন করুন",
    patient: "রোগী",
    worker: "স্বাস্থ্য কর্মী",
    username: "ব্যবহারকারীর নাম / মোবাইল",
    workerEmail: "কর্পোরেট ইমেল (@medgo.com)",
    password: "পাসওয়ার্ড / পিন",
    fullName: "পুরো নাম",
    mobile: "মোবাইল নম্বর",
    enter: "সাইন ইন করুন",
    register: "অ্যাকাউন্ট তৈরি করুন",
    loading: "যাচাই করা হচ্ছে...",
    locating: "অবস্থান খোঁজা হচ্ছে...",
    haveAccount: "ইতিমধ্যে অ্যাকাউন্ট আছে? লগইন করুন",
    noAccount: "মেডগোতে নতুন? রেজিস্টার করুন",
    invalidWorkerEmail: "স্বাস্থ্য কর্মীদের অবশ্যই @medgo.com ইমেল ব্যবহার করতে হবে।",
    invalidLogin: "অবৈধ শংসাপত্র। আবার চেষ্টা করুন।",
    userExists: "ব্যবহারকারী ইতিমধ্যে নিবন্ধিত। অনুগ্রহ করে লগইন করুন।",
    autoLogin: "অ্যাকাউন্ট পাওয়া গেছে। লগইন করা হচ্ছে...",
    locationDenied: "কাছের হাসপাতাল খুঁজে পেতে লোকেশন অ্যাক্সেস প্রয়োজন।",
    passwordRequirement: "পাসওয়ার্ড অন্তত ৮ অক্ষরের হতে হবে, একটি বড় হাতের অক্ষর, একটি ছোট হাতের অক্ষর এবং একটি সংখ্যা থাকতে হবে।"
  },
  te: {
    title: "MEDGO",
    subtitle: "ఆరోగ్య సేవ",
    selectLang: "భాషను ఎంచుకోండి",
    patient: "రోగి",
    worker: "ఆరోగ్య కార్యకర్త",
    username: "వినియోగదారు పేరు / మొబైల్",
    workerEmail: "కార్పొరేట్ ఇమెయిల్ (@medgo.com)",
    password: "పాస్‌వర్డ్ / పిన్",
    fullName: "పూర్తి పేరు",
    mobile: "మొబైల్ సంఖ్య",
    enter: "సైన్ ఇన్ చేయండి",
    register: "ఖాతా సృష్టించండి",
    loading: "ధృవీకరిస్తోంది...",
    locating: "స్థానాన్ని అభ్యర్థిస్తోంది...",
    haveAccount: "ఇప్పటికే ఖాతా ఉందా? లాగిన్ చేయండి",
    noAccount: "మెడ్గోకు కొత్తా? రిజిస్టర్ చేసుకోండి",
    invalidWorkerEmail: "ఆరోగ్య కార్యకర్తలు తప్పనిసరిగా @medgo.com ఇమెయిల్ ఉపయోగించాలి.",
    invalidLogin: "చెల్లని ఆధారాలు. మళ్ళీ ప్రయత్నించండి.",
    userExists: "వినియోగదారు ఇప్పటికే నమోదయ్యారు. దయచేసి లాగిన్ చేయండి.",
    autoLogin: "ఖాతా కనుగొనబడింది. లాగిన్ అవుతోంది...",
    locationDenied: "సమీప ఆసుపత్రులను కనుగొనడానికి స్థాన అనుమతి అవసరం.",
    passwordRequirement: "పాస్‌వర్డ్ కనీసం 8 అక్షరాల పొడవు ఉండాలి, ఒక పెద్ద అక్షరం, ఒక చిన్న అక్షరం మరియు ఒక సంఖ్యను కలిగి ఉండాలి."
  },
  ta: {
    title: "MEDGO",
    subtitle: "சுகாதார சேவை",
    selectLang: "மொழியைத் தேர்ந்தெடுக்கவும்",
    patient: "நோயாளி",
    worker: "சுகாதார ஊழியர்",
    username: "பயனர் பெயர் / மொபைல்",
    workerEmail: "கார்ப்பரேட் மின்னஞ்சல் (@medgo.com)",
    password: "கடவுச்சொல் / பின்",
    fullName: "முழு பெயர்",
    mobile: "மொபைல் எண்",
    enter: "உள்நுழைக",
    register: "கணக்கை உருவாக்கு",
    loading: "சரிபார்க்கிறது...",
    locating: "இருப்பிடத்தைக் கோருகிறது...",
    haveAccount: "ஏற்கனவே கணக்கு உள்ளதா? உள்நுழைக",
    noAccount: "மெட்கோவிற்கு புதியவரா? பதிவு செய்யுங்கள்",
    invalidWorkerEmail: "சுகாதார ஊழியர்கள் @medgo.com மின்னஞ்சலைப் பயன்படுத்த வேண்டும்.",
    invalidLogin: "தவறான நற்சான்றிதழ்கள். மீண்டும் முயற்சிக்கவும்.",
    userExists: "பயனர் ஏற்கனவே பதிவு செய்யப்பட்டுள்ளார். உள்நுழையவும்.",
    autoLogin: "கணக்கு கண்டறியப்பட்டது. உள்நுழைகிறது...",
    locationDenied: "அருகிலுள்ள மருத்துவமனைகளைக் கண்டறிய இருப்பிட அனுமதி தேவை.",
    passwordRequirement: "கடவுச்சொல் குறைந்தது 8 எழுத்துக்கள் நீளமாக இருக்க வேண்டும், ஒரு பெரிய எழுத்து, ஒரு சிறிய எழுத்து மற்றும் ஒரு எண்ணைக் கொண்டிருக்க வேண்டும்."
  }
};

export const Logo = ({ className }: { className?: string }) => (
  <div className={className}>
    <svg viewBox="0 0 200 200" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M75 25C73 25 71 27 71 30" stroke="#004d55" strokeWidth="2.5" strokeLinecap="round" opacity="0.8"/>
      <circle cx="71" cy="42" r="1.5" fill="#004d55"/>
      <path d="M115 82L125 75" stroke="#004d55" strokeWidth="3" strokeLinecap="round" opacity="0.8"/>
      <circle cx="125" cy="70" r="1.8" fill="#004d55"/>
      <path d="M100 78C100 78 128 62 128 44C128 35 120 28 112 28C106 28 102 32 100 35C98 32 94 28 88 28C80 28 72 35 72 44C72 62 100 78 100 78Z" fill="#004d55" />
      <path d="M100 38V52M93 45H107" stroke="white" strokeWidth="3.5" strokeLinecap="round" />
      <path d="M68 60V110C68 115 72 120 78 120H92C92 120 92 110 84 105C78 100 72 85 72 75V60H68Z" fill="#004d55" />
      <rect x="68" y="122" width="24" height="12" rx="2" fill="#004d55" />
      <path d="M132 60V110C132 115 128 120 122 120H108C108 120 108 110 116 105C122 100 128 85 128 75V60H132Z" fill="#004d55" />
      <rect x="108" y="122" width="24" height="12" rx="2" fill="#004d55" />
    </svg>
  </div>
);

const Login: React.FC<LoginProps> = ({ onLogin }) => {
  const [isRegisterMode, setIsRegisterMode] = useState(false);
  const [role, setRole] = useState<UserRole>(UserRole.PATIENT);
  const [language, setLanguage] = useState<Language>('en');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [statusText, setStatusText] = useState("");

  const t = translations[language] || translations.en;

  const validateWorkerEmail = (email: string) => {
    return email.toLowerCase().endsWith('@medgo.com');
  };

  const validatePasswordStrength = (pwd: string) => {
    const minLength = 8;
    const hasUpper = /[A-Z]/.test(pwd);
    const hasLower = /[a-z]/.test(pwd);
    const hasNumber = /[0-9]/.test(pwd);
    return pwd.length >= minLength && hasUpper && hasLower && hasNumber;
  };

  const requestLocationAndFinish = (user: AuthUser) => {
    setIsLoading(true);
    setError(null);
    setStatusText(t.locating);

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const location: Location = {
          latitude: position.coords.latitude,
          longitude: position.coords.longitude
        };
        const updatedUser = { ...user, location };
        onLogin(updatedUser, language);
        setIsLoading(false);
      },
      (err) => {
        console.warn("Location denied:", err);
        onLogin(user, language);
        setIsLoading(false);
      },
      { timeout: 10000 }
    );
  };

  const handleSwitchMode = () => {
    setIsRegisterMode(!isRegisterMode);
    setError(null);
    setUsername('');
    setPassword('');
    setFullName('');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    
    // Role-based validation for Health Workers
    if (role === UserRole.ASHA_WORKER && !validateWorkerEmail(username)) {
      setError(t.invalidWorkerEmail);
      return;
    }

    // Password complexity validation for Registration
    if (isRegisterMode && !validatePasswordStrength(password)) {
      setError(t.passwordRequirement);
      return;
    }

    setIsLoading(true);
    setStatusText(t.loading);

    setTimeout(() => {
      // Find user regardless of current mode to enable "Smart-Switch"
      const existingUser = storageService.findUserByUsername(username);

      if (isRegisterMode) {
        if (!fullName || !username || !password) {
          setError("All fields are required.");
          setIsLoading(false);
          return;
        }

        // SMART-SWITCH LOGIC: 
        // If user tries to register but they already exist
        if (existingUser) {
          // If password matches, just log them in instead of failing
          if (existingUser.password === password) {
            if (existingUser.role === role) {
              setStatusText(t.autoLogin);
              requestLocationAndFinish(existingUser);
              return;
            } else {
              setError(`This account is already registered as a ${existingUser.role}. Please switch roles above.`);
              setIsLoading(false);
              return;
            }
          }
          // If password doesn't match, give existence error
          setError(t.userExists);
          setIsLoading(false);
          return;
        }

        // Proceed with new registration
        const newUser: AuthUser = {
          id: `U-${Date.now()}`,
          username: username.toLowerCase(),
          fullName: fullName,
          password: password,
          role: role,
          failedAttempts: 0,
          profileCompleted: false
        };
        storageService.saveUser(newUser);
        requestLocationAndFinish(newUser);
      } else {
        // Standard Login Logic
        if (!existingUser || existingUser.password !== password) {
          setError(t.invalidLogin);
          setIsLoading(false);
        } else if (existingUser.role !== role) {
          setError(`This account is registered as a ${existingUser.role}. Please switch roles.`);
          setIsLoading(false);
        } else {
          requestLocationAndFinish(existingUser);
        }
      }
    }, 1200);
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-6 bg-slate-50/50">
      <div className="glass-panel max-w-xl w-full rounded-[48px] p-8 md:p-12 border border-white shadow-2xl animate-[fadeIn_0.5s_ease-out]">
        
        <div className="text-center mb-8">
          <Logo className="w-24 h-24 mx-auto mb-2" />
          <h1 className="text-3xl font-black text-[#004d55] tracking-tight uppercase leading-none">{t.title}</h1>
          <p className="text-slate-400 font-bold tracking-[0.2em] text-[9px] uppercase mt-1">{t.subtitle}</p>
        </div>

        <div className="flex justify-center gap-1.5 mb-8">
          {SUPPORTED_LANGUAGES.map(l => (
            <button 
              key={l.code} 
              onClick={() => setLanguage(l.code)}
              className={`px-3 py-1.5 rounded-lg text-[9px] font-black uppercase tracking-widest transition-all border ${language === l.code ? 'bg-[#004d55] text-white border-[#004d55]' : 'bg-white text-slate-400 border-slate-100 hover:bg-slate-50'}`}
            >
              {l.nativeName}
            </button>
          ))}
        </div>

        <div className="flex p-1 bg-slate-100 rounded-2xl mb-8">
          <button 
            onClick={() => setRole(UserRole.PATIENT)}
            className={`flex-1 py-3 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${role === UserRole.PATIENT ? 'bg-white text-[#004d55] shadow-sm' : 'text-slate-400 hover:text-slate-600'}`}
          >
            {t.patient}
          </button>
          <button 
            onClick={() => setRole(UserRole.ASHA_WORKER)}
            className={`flex-1 py-3 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${role === UserRole.ASHA_WORKER ? 'bg-white text-[#004d55] shadow-sm' : 'text-slate-400 hover:text-slate-600'}`}
          >
            {t.worker}
          </button>
        </div>

        {error && (
          <div className="mb-6 p-4 bg-red-50 border border-red-100 rounded-2xl text-red-600 text-[11px] font-bold animate-[shake_0.4s_ease-in-out] text-center">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-3">
            {isRegisterMode && (
              <input 
                className="w-full p-4 bg-white border border-slate-100 rounded-2xl outline-none focus:border-[#004d55] font-medium text-sm transition-all shadow-sm" 
                placeholder={t.fullName} 
                value={fullName} 
                onChange={e => setFullName(e.target.value)} 
                required 
              />
            )}
            
            <input 
              className="w-full p-4 bg-white border border-slate-100 rounded-2xl outline-none focus:border-[#004d55] font-medium text-sm transition-all shadow-sm" 
              placeholder={role === UserRole.ASHA_WORKER ? t.workerEmail : t.username} 
              type={role === UserRole.ASHA_WORKER ? "email" : "text"}
              value={username} 
              onChange={e => setUsername(e.target.value)} 
              required 
            />
            
            <div className="relative">
              <input 
                type={showPassword ? "text" : "password"} 
                className="w-full p-4 bg-white border border-slate-100 rounded-2xl outline-none focus:border-[#004d55] font-medium text-sm pr-12 transition-all shadow-sm" 
                placeholder={t.password} 
                value={password} 
                onChange={e => setPassword(e.target.value)} 
                required 
              />
              <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-300">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d={showPassword ? "M15 12a3 3 0 11-6 0 3 3 0 016 0z M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542 7-4.477 0-8.268-2.943-9.542-7z" : "M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l18 18"} /></svg>
              </button>
            </div>
          </div>

          <button 
            type="submit" 
            disabled={isLoading} 
            className="w-full py-5 bg-[#004d55] text-white font-black rounded-3xl shadow-xl uppercase tracking-widest text-[11px] hover:bg-[#003840] disabled:opacity-50 transition-all mt-4"
          >
            {isLoading ? statusText : (isRegisterMode ? t.register : t.enter)}
          </button>
        </form>

        <div className="mt-8 text-center">
          <button 
            onClick={handleSwitchMode}
            className="text-[10px] font-black text-slate-400 uppercase tracking-widest hover:text-[#004d55] transition-colors"
          >
            {isRegisterMode ? t.haveAccount : t.noAccount}
          </button>
        </div>
      </div>

      <style>{`
        @keyframes shake {
          0%, 100% { transform: translateX(0); }
          25% { transform: translateX(-4px); }
          75% { transform: translateX(4px); }
        }
      `}</style>
    </div>
  );
};

export default Login;
