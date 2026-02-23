
export enum RiskLevel {
  LOW = 'Low',
  MEDIUM = 'Medium',
  HIGH = 'High',
  EMERGENCY = 'Emergency',
  PENDING = 'Pending Analysis'
}

export interface Location {
  latitude: number;
  longitude: number;
}

export interface Patient {
  id: string;
  name: string;
  age: number;
  gender: 'Male' | 'Female' | 'Other';
  village: string;
  surgicalHistory?: string;
  chronicConditions?: string;
  isSynced: boolean;
}

export enum UserRole {
  PATIENT = 'Patient',
  ASHA_WORKER = 'AshaWorker'
}

export interface LoginSession {
  id: string;
  userId: string;
  username: string;
  role: UserRole;
  timestamp: number;
  deviceName?: string;
}

export interface AuthUser {
  id: string;
  username: string;
  fullName: string;
  role: UserRole;
  password?: string;
  failedAttempts?: number;
  age?: number;
  gender?: string;
  surgicalHistory?: string;
  chronicConditions?: string;
  profileCompleted: boolean;
  workerId?: string;
  location?: Location;
}

export interface ChatMessage {
  role: 'user' | 'model';
  text: string;
  timestamp: number;
}

export interface ScreeningResult {
  id: string;
  patientId: string;
  workerId?: string;
  timestamp: number;
  symptoms: string[];
  image?: string;
  followUpData: { question: string; answer: string }[];
  riskLevel: RiskLevel;
  recommendedSpecialist: string;
  suggestedDoctorName?: string;
  summary: string;
  localLanguageSummary?: string;
  dietaryAdvice?: string;
  isSynced: boolean;
  confidenceScore?: number;
  clinicalFeedback?: {
    isCorrect: boolean;
    workerNotes?: string;
    adjustedSpecialist?: string;
  };
  nearbyHospitals?: { title: string; uri: string }[];
}

export type Language = 'en' | 'hi' | 'bn' | 'te' | 'ta';

export interface LanguageConfig {
  code: Language;
  name: string;
  nativeName: string;
}

export const SUPPORTED_LANGUAGES: LanguageConfig[] = [
  { code: 'en', name: 'English', nativeName: 'English' },
  { code: 'hi', name: 'Hindi', nativeName: 'हिन्दी' },
  { code: 'bn', name: 'Bengali', nativeName: 'বাংলা' },
  { code: 'te', name: 'Telugu', nativeName: 'తెలుగు' },
  { code: 'ta', name: 'Tamil', nativeName: 'தமிழ்' }
];
