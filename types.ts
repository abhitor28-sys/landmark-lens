import { Modality } from "@google/genai";

export enum AppState {
  IDLE = 'IDLE',
  ANALYZING_IMAGE = 'ANALYZING_IMAGE',
  FETCHING_HISTORY = 'FETCHING_HISTORY',
  GENERATING_AUDIO = 'GENERATING_AUDIO',
  SHOWING_RESULT = 'SHOWING_RESULT',
  ERROR = 'ERROR'
}

export interface SearchSource {
  uri: string;
  title: string;
}

export type Language = 'en' | 'hi' | 'mr';

export interface LandmarkData {
  id: string;
  timestamp: number;
  name: string;
  description: string;
  sources: SearchSource[];
  audioBuffer?: AudioBuffer; // Optional because history items might not load audio immediately
  generatedImage?: string;
  originalImage?: string; // Save the base64 of the captured image
  language?: Language;
}

export interface ProcessingStep {
  label: string;
  status: 'pending' | 'loading' | 'complete';
}