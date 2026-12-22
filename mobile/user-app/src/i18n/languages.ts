/** The app's languages. `letter` is the first vowel of each script, used to draw the picker. */
export const APP_LANGUAGES = [
  { code: 'en', label: 'English', native: 'English', letter: 'A' },
  { code: 'hi', label: 'Hindi', native: 'हिन्दी', letter: 'अ' },
  { code: 'bn', label: 'Bengali', native: 'বাংলা', letter: 'অ' },
  { code: 'ta', label: 'Tamil', native: 'தமிழ்', letter: 'அ' },
  { code: 'te', label: 'Telugu', native: 'తెలుగు', letter: 'అ' },
  { code: 'mr', label: 'Marathi', native: 'मराठी', letter: 'आ' },
  { code: 'gu', label: 'Gujarati', native: 'ગુજરાતી', letter: 'અ' },
  { code: 'kn', label: 'Kannada', native: 'ಕನ್ನಡ', letter: 'ಅ' },
  { code: 'ml', label: 'Malayalam', native: 'മലയാളം', letter: 'അ' },
  { code: 'pa', label: 'Punjabi', native: 'ਪੰਜਾਬੀ', letter: 'ੳ' },
  { code: 'or', label: 'Odia', native: 'ଓଡ଼ିଆ', letter: 'ଅ' },
  { code: 'as', label: 'Assamese', native: 'অসমীয়া', letter: 'ৰ' },
] as const;

export const languageName = (code: string) =>
  APP_LANGUAGES.find((language) => language.code === code.split('-')[0])?.native ?? 'English';
