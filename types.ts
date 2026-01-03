export enum Language {
  SPANISH = 'Spanish',
  FRENCH = 'French',
  GERMAN = 'German',
  JAPANESE = 'Japanese',
  MANDARIN = 'Mandarin Chinese',
  ENGLISH = 'English',
  ITALIAN = 'Italian',
  KOREAN = 'Korean'
}

export enum Proficiency {
  BEGINNER = 'Beginner',
  INTERMEDIATE = 'Intermediate',
  ADVANCED = 'Advanced'
}

export interface Message {
  id: string;
  role: 'user' | 'model';
  text: string;
  timestamp: Date;
  isPartial?: boolean;
}

export interface SessionConfig {
  language: Language;
  proficiency: Proficiency;
  voiceName: string;
}

export interface AudioVisualizerData {
  volume: number; // 0 to 1
}
