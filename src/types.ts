export type BabyGender = 'boy' | 'girl';

export interface BabyInfo {
  name: string;
  birthdate: string;
  gender: BabyGender;
  avatarIcon: string;
}

export interface GrowthRecord {
  id: string;
  date: string;
  ageMonths: number;
  weight: number; // in kg
  length: number; // in cm
  headCirc: number; // in cm
  notes?: string;
}

export interface VaccineItem {
  id: string;
  name: string;
  ageMonths: number;
  description: string;
  type: 'compulsory' | 'recommended';
  completed: boolean;
  completedDate?: string;
}

export interface MilestoneItem {
  id: string;
  ageMonths: number;
  category: 'gross_motor' | 'fine_motor' | 'language' | 'social';
  title: string;
  description: string;
  completed: boolean;
}

export interface CommonIssue {
  id: string;
  title: string;
  category: 'fever' | 'cough' | 'stomach' | 'skin' | 'emergency';
  symptoms: string;
  remedy: string;
  redFlags: string;
}

export interface GameStats {
  exp: number;
  level: number;
  health: number; // 0 to 100
  happiness: number; // 0 to 100
  lastInteraction: string; // ISO string
}

export interface ChatMessage {
  id: string;
  sender: 'user' | 'bot' | 'system';
  text: string;
  timestamp: string;
}

export interface MilkIntake {
  id: string;
  date: string; // YYYY-MM-DD
  time: string; // HH:MM
  type: 'breast_milk' | 'formula' | 'pumped_milk';
  amount?: number; // in ml
  duration?: number; // in mins
  side?: 'left' | 'right' | 'both';
}

export interface MPASIRecipe {
  id: string;
  name: string;
  ageMonths: number; // e.g., 6, 8, 9, 12
  texture: string; // "Saring (Puree)", "Cincang Halus (Mashed)"
  ingredients: string[];
  instructions: string[];
  nutritionValue: string; // nutrition highlights e.g., "Kaya Zat Besi & Protein"
  isCustom?: boolean;
}

