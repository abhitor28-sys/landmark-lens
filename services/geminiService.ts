import { GoogleGenAI, Modality, Type } from "@google/genai";
import { decodeBase64, decodeAudioData } from "./audioUtils";
import { Language } from "../types";

// Initialize the client
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

/**
 * Step 1: Identify the landmark from an image using gemini-3-pro-preview.
 */
export async function identifyLandmark(base64Image: string, mimeType: string): Promise<string> {
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-pro-preview',
      contents: {
        parts: [
          {
            inlineData: {
              data: base64Image,
              mimeType: mimeType,
            },
          },
          {
            text: "Identify this landmark or building. Return ONLY the name. If it is not a specific famous landmark, give it a descriptive short name (e.g. 'Modern Office Building', 'Street Art Mural'). Do not add any conversational filler."
          },
        ],
      },
    });

    const text = response.text;
    if (!text) throw new Error("No identification returned.");
    return text.trim();
  } catch (error) {
    console.error("Error identifying landmark:", error);
    throw error;
  }
}

/**
 * Step 2: Fetch history and facts using gemini-2.5-flash with Google Search grounding.
 * Now supports multiple languages.
 */
export async function getLandmarkHistory(landmarkName: string, language: Language = 'en'): Promise<{ description: string; sources: any[] }> {
  try {
    const langMap: Record<Language, string> = {
      en: "English",
      hi: "Hindi",
      mr: "Marathi"
    };
    const targetLang = langMap[language];

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: `Provide a fascinating, tourist-friendly summary of ${landmarkName}. Focus on history, architecture, and fun facts. Limit to 100 words for a quick read. IMPORTANT: Write the response completely in ${targetLang}.`,
      config: {
        tools: [{ googleSearch: {} }],
      },
    });

    const description = response.text || "No description available.";
    
    // Extract grounding chunks for sources
    const sources = response.candidates?.[0]?.groundingMetadata?.groundingChunks
      ?.map((chunk: any) => chunk.web)
      .filter((web: any) => web && web.uri && web.title) || [];

    return { description, sources };
  } catch (error) {
    console.error("Error fetching history:", error);
    throw error;
  }
}

/**
 * Step 3: Generate speech from text using gemini-2.5-flash-preview-tts.
 */
export async function generateNarration(text: string): Promise<AudioBuffer> {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash-preview-tts",
      contents: [{ parts: [{ text: text }] }],
      config: {
        responseModalities: [Modality.AUDIO],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName: 'Kore' },
          },
        },
      },
    });

    const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
    if (!base64Audio) {
      throw new Error("No audio data generated.");
    }

    // Decode audio for playback
    const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
    const audioBytes = decodeBase64(base64Audio);
    const audioBuffer = await decodeAudioData(audioBytes, audioContext);

    return audioBuffer;
  } catch (error) {
    console.error("Error generating narration:", error);
    throw error;
  }
}

/**
 * Step 4: Generate a high-quality visualization of the landmark.
 * This satisfies the "give some pics" requirement by creating an AI visualization.
 */
export async function generateLandmarkVisualization(landmarkName: string): Promise<string | undefined> {
  try {
    // Check if the user has selected an API key (required for image generation models mostly in Veo, but good practice)
    // For gemini-3-pro-image-preview, standard API key is fine if not using search tool inside it.
    
    const response = await ai.models.generateContent({
      model: 'gemini-3-pro-image-preview',
      contents: {
        parts: [
          {
            text: `A professional, cinematic, golden-hour photograph of ${landmarkName}. High resolution, travel photography style.`,
          },
        ],
      },
      config: {
        imageConfig: {
          aspectRatio: "4:3",
          imageSize: "1K"
        }
      },
    });

    for (const part of response.candidates?.[0]?.content?.parts || []) {
      if (part.inlineData) {
        const base64EncodeString = part.inlineData.data;
        return `data:image/png;base64,${base64EncodeString}`;
      }
    }
    return undefined;
  } catch (error) {
    console.warn("Image generation failed:", error);
    return undefined; // Fail silently for this optional feature
  }
}