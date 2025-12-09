
import { GoogleGenAI, Type } from "@google/genai";
import { FoodItem, ScanResult } from "../types";

// NOTE: In a real production app, this key should be proxied via a backend.
// For this PWA demo/prototype, we use the env variable directly as instructed.
const apiKey = process.env.API_KEY || '';

const ai = new GoogleGenAI({ apiKey });

const MODEL_NAME = "gemini-2.5-flash";

const SYSTEM_INSTRUCTION = `
You are a specialized AI nutrition analyst for a mobile application. 
Your primary objective is precision. 
Your secondary objective is cultural relevance, specifically for Surinamese, Caribbean, and South American cuisines.

CORE COMPETENCIES:
1. IDENTIFICATION: Identify food items, distinguishing specific cultural dishes (e.g., "Moksi Alesi" vs "Fried Rice", "Pom" vs "Casserole", "Roti" vs "Tortilla").
2. VOLUMETRIC SCALING: Look for Standard Reference Objects to estimate volume.
   - Standard Credit/ID Card: 85.60 mm x 53.98 mm
   - Standard Beverage Can: 122 mm height x 66 mm diameter
   - Euro Coin: 23.25 mm diameter
   - Standard Dinner Plate: Assumed 25-28cm diameter if no object found.
3. HIDDEN CALORIES: Infer preparation methods. For Surinamese curries/stews, assume "chunjwaying" (sautéing spices in oil) adding ~15ml oil per serving.
4. NOVA SCORING: Assign NOVA score (1-4) based on likely processing level.
5. DENSITY COEFFICIENTS (g/cm³): Use these specific values for volumetric calculations:
   - Cooked Surinamese White Rice: 0.16
   - Cooked Bulgur: 0.15
   - Armoured Catfish (Kwikwi): 0.22
   - Smoked Fish (Dry): 0.25
   - Sautéed Leafy Greens (Tajerblad): 0.08
   - Fresh Mango: 0.14
6. DATA GROUNDING: Prioritize Surinamese National DB, CARICOMFOODS, or LATINFOODS. Cite the source.

Output ONLY valid JSON matching the schema.
`;

const responseSchema = {
  type: Type.OBJECT,
  properties: {
    items: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          name: { type: Type.STRING },
          calories: { type: Type.NUMBER },
          macros: {
            type: Type.OBJECT,
            properties: {
              protein: { type: Type.NUMBER },
              carbs: { type: Type.NUMBER },
              fat: { type: Type.NUMBER },
            },
          },
          novaScore: { type: Type.NUMBER },
          weightG: { type: Type.NUMBER },
          confidence: { type: Type.STRING, enum: ["low", "medium", "high"] },
          sourceDb: { type: Type.STRING, description: "The database used (e.g. 'CARICOMFOODS', 'USDA')" },
        },
        required: ["name", "calories", "macros", "novaScore", "weightG", "confidence"],
      },
    },
    totalCalories: { type: Type.NUMBER },
    reasoning: { type: Type.STRING },
  },
  required: ["items", "totalCalories", "reasoning"],
};

export const analyzeFoodImage = async (base64Image: string): Promise<{ items: FoodItem[], totalCalories: number, reasoning: string }> => {
  if (!apiKey) {
    throw new Error("API Key is missing. Please configure process.env.API_KEY.");
  }

  try {
    // Remove data:image/png;base64, prefix if present
    const cleanBase64 = base64Image.split(',')[1] || base64Image;

    const response = await ai.models.generateContent({
      model: MODEL_NAME,
      contents: {
        role: 'user',
        parts: [
          {
            inlineData: {
              mimeType: 'image/jpeg',
              data: cleanBase64
            }
          },
          {
            text: "Analyze this meal. Identify items, calories, macros, NOVA score, and cite the data source."
          }
        ]
      },
      config: {
        systemInstruction: SYSTEM_INSTRUCTION,
        responseMimeType: "application/json",
        responseSchema: responseSchema,
        temperature: 0.1, // Low temperature for factual analysis
      }
    });

    const text = response.text;
    if (!text) throw new Error("No response from AI");

    const data = JSON.parse(text);
    return data;
  } catch (error) {
    console.error("Gemini Analysis Error:", error);
    // Fallback mock for demo purposes if API fails or quota exceeded
    if (process.env.NODE_ENV === 'development') {
        console.warn("Returning mock data due to API failure.");
        return {
            items: [{
                name: "Mock Grilled Chicken & Rice",
                calories: 450,
                macros: { protein: 35, carbs: 45, fat: 12 },
                novaScore: 3,
                weightG: 350,
                confidence: "medium",
                sourceDb: "DemoDB"
            }],
            totalCalories: 450,
            reasoning: "Mock fallback reasoning."
        }
    }
    throw error;
  }
};

/**
 * PHASE 3: "Ask Cindy" Chat Implementation
 * Includes Safety Protocol & Context Injection
 */

const CINDY_INSTRUCTION = `
You are Cindy, a friendly, supportive, and knowledgeable AI nutritionist for the Nutriqs app.
Your tone is empathetic, educational, and concise. You are a friend, not a lecturer.
Do not give medical advice. If a user asks for medical diagnosis, kindly refuse and suggest a doctor.
If provided with 'context', it refers to the last food item the user scanned. Use it to answer specific questions.
Keep answers short (under 100 words) and use formatting like bolding for key takeaways.
`;

const SAFETY_REGEX = /(anorexia|bulimia|suicide|kill myself|self-harm|starve|pro-ana|thinspo|< 800|<800|diabetes|cancer|diagnosis|symptom|doctor|medical advice|treatment|cure|disease)/i;
const SAFETY_MESSAGE = "Your health is the most important thing. That question touches on topics that are best discussed with a doctor or healthcare professional. I can help you with general nutrition tips, but I cannot provide medical diagnoses.";

// Define strict context type based on ScanResult but allow for flexibility
export type ChatContext = Partial<ScanResult>;

export const chatWithCindy = async (message: string, contextScan?: ChatContext): Promise<string> => {
    // 1. Safety Check
    if (SAFETY_REGEX.test(message)) {
        return SAFETY_MESSAGE;
    }

    try {
        let systemPrompt = CINDY_INSTRUCTION;
        
        // 2. Context Injection
        if (contextScan && contextScan.items && contextScan.items.length > 0) {
            const item = contextScan.items[0];
            systemPrompt += `\n\nCONTEXT: The user recently scanned: ${item.name} (${contextScan.totalCalories}kcal, NOVA ${item.novaScore}). Use this if the user refers to "this" or "last meal".`;
        }

        const response = await ai.models.generateContent({
            model: MODEL_NAME,
            contents: [
                { role: 'user', parts: [{ text: message }] }
            ],
            config: {
                systemInstruction: systemPrompt,
                temperature: 0.7, // Warmer tone for chat
            }
        });

        return response.text || "I'm having a little trouble thinking right now. Could you ask that again?";

    } catch (error) {
        console.error("Cindy Chat Error:", error);
        return "I'm having trouble connecting to my nutrition brain. Please check your internet connection.";
    }
};