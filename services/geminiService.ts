import { GoogleGenAI, Type } from "@google/genai";
import { UserPreferences, Vector, AlgoliaHit } from "../types";

export const analyzePreferences = async (
  prefs: UserPreferences
): Promise<string> => {
  if (prefs.swipeCount < 5)
    return "We need a few more swipes to calibrate your persona!";

  const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
  const vectorStr = JSON.stringify(prefs.vector);
  const likesStr = prefs.likedItems
    .slice(0, 10)
    .map((i) => `${i.ObjectTitle} (${i.Category})`)
    .join(", ");

  const prompt = `
    Analyze this user's preference profile based on these specific marketplace dimensions:
    Vector: ${vectorStr}
    Recent Likes: ${likesStr}
    
    The dimensions are:
    - utilitarian/durability/professionalGrade: Focus on work, heavy machinery, and reliability.
    - statusSignaling/brandRecognition/collectibility: Focus on luxury, investment, and social standing.
    - affordability/novelty/trendiness: Focus on bargains and the latest tech.
    - playfulness/recreation/giftingPotential: Focus on leisure, hobbies, and social life.

    Describe the user's "Auction Persona" in 2-3 punchy, high-energy sentences. Are they a 'High-Value Investor', a 'Hard-Working Operator', a 'Social Enthusiast', or a 'Tech Bargain Hunter'? Be creative and modern.
  `;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: prompt,
      config: {
        temperature: 0.8,
      },
    });
    return (
      response.text ||
      "You have an eye for quality and value. Your collection reflects a sophisticated marketplace strategy."
    );
  } catch (error) {
    console.error("Gemini analyzePreferences Error:", error);
    return "Your auction profile is currently too complex for AI. Keep swiping!";
  }
};

/**
 * Uses Gemini to generate highly accurate preference vectors for a batch of items.
 * Uses an Array-based schema for better reliability across different model versions.
 */
export const vectorizeHits = async (
  items: AlgoliaHit[]
): Promise<Record<string, Vector>> => {
  if (items.length === 0) return {};

  const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

  const itemsData = items.map((item) => ({
    id: item.objectID,
    title: item.ObjectTitle,
    desc: item.SALE_SHRT_DESC,
    cat: item.Category,
  }));

  const prompt = `
    Analyze the following auction items and assign values (0.0 to 1.0) for each dimension in the preference vector.
    
    Dimensions to score: 
    utilitarian, durability, statusSignaling, affordability, novelty, trendiness, playfulness, giftingPotential, recreation, brandRecognition, collectibility, professionalGrade.
    
    Items:
    ${JSON.stringify(itemsData)}
  `;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              id: {
                type: Type.STRING,
                description: "The objectID of the item",
              },
              utilitarian: { type: Type.NUMBER },
              durability: { type: Type.NUMBER },
              statusSignaling: { type: Type.NUMBER },
              affordability: { type: Type.NUMBER },
              novelty: { type: Type.NUMBER },
              trendiness: { type: Type.NUMBER },
              playfulness: { type: Type.NUMBER },
              giftingPotential: { type: Type.NUMBER },
              recreation: { type: Type.NUMBER },
              brandRecognition: { type: Type.NUMBER },
              collectibility: { type: Type.NUMBER },
              professionalGrade: { type: Type.NUMBER },
            },
            required: [
              "id",
              "utilitarian",
              "durability",
              "statusSignaling",
              "affordability",
              "novelty",
              "trendiness",
              "playfulness",
              "giftingPotential",
              "recreation",
              "brandRecognition",
              "collectibility",
              "professionalGrade",
            ],
          },
        },
      },
    });

    const text = response.text || "[]";
    const resultsArray = JSON.parse(text);
    const result: Record<string, Vector> = {};

    if (Array.isArray(resultsArray)) {
      resultsArray.forEach((item: any) => {
        if (item && item.id) {
          const { id, ...vector } = item;
          result[id] = vector as Vector;
        }
      });
    }

    return result;
  } catch (error) {
    console.error("Gemini vectorizeHits Error:", error);
    return {};
  }
};
