
import React from 'react';
import { SUPPORTED_LANGUAGES, Language } from '../types';

interface LanguageSelectorProps {
  currentLanguage: Language;
  onLanguageChange: (lang: Language) => void;
}

const LanguageSelector: React.FC<LanguageSelectorProps> = ({ currentLanguage, onLanguageChange }) => {
  return (
    <div className="flex flex-wrap gap-2 mb-6">
      {SUPPORTED_LANGUAGES.map((lang) => (
        <button
          key={lang.code}
          onClick={() => onLanguageChange(lang.code)}
          className={`px-4 py-2 rounded-full text-sm font-medium transition-colors border-2 ${
            currentLanguage === lang.code
              ? 'bg-blue-600 text-white border-blue-600 shadow-md'
              : 'bg-white text-slate-600 border-slate-200 hover:border-blue-300'
          }`}
        >
          <span className="block text-xs opacity-75">{lang.name}</span>
          <span>{lang.nativeName}</span>
        </button>
      ))}
    </div>
  );
};

export default LanguageSelector;
