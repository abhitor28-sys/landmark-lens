import { LandmarkData } from '../types';

const STORAGE_KEY = 'landmark_lens_history_v1';

/**
 * Saves a landmark to local history.
 * Note: We strip the audioBuffer and large images to avoid hitting LocalStorage quotas (5MB).
 * In a real production app, images would go to cloud storage/IndexedDB.
 */
export const saveLandmark = (data: LandmarkData): void => {
  try {
    const existing = getHistory();
    
    // Create a "light" version for storage
    const toSave = {
      ...data,
      audioBuffer: undefined, // Cannot serialize AudioBuffer
      // We keep generatedImage if it's small enough, otherwise consider stripping for prod
    };

    // Add to top of list, limit to 20 items
    const updated = [toSave, ...existing].slice(0, 20);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  } catch (e) {
    console.warn("Failed to save history (likely quota exceeded):", e);
  }
};

export const getHistory = (): LandmarkData[] => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch (e) {
    return [];
  }
};

export const clearHistory = (): void => {
  localStorage.removeItem(STORAGE_KEY);
};

export const deleteLandmark = (id: string): void => {
    const existing = getHistory();
    const updated = existing.filter(item => item.id !== id);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
};