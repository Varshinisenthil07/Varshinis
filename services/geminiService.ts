
import { GoogleGenAI, Type, Modality, GenerateContentResponse } from "@google/genai";
import { RiskLevel, ScreeningResult, AuthUser, ChatMessage, Location } from "../types";

// CLINICAL TRAINING CORPUS
const CLINICAL_TRAINING_EXAMPLES = `
CASE ALPHA (PEDIATRIC/VECTOR):
Input: "6y Male. High fever, rash, bleeding gums. Village has stagnant water."
Output: { "riskLevel": "Emergency", "recommendedSpecialist": "Pediatrician / Infectious Disease Specialist", "suggestedDoctorName": "Dr. Ramesh Iyer", "confidenceScore": 96 }

CASE BETA (GERIATRIC/CHRONIC):
Input: "65y Female. Sudden confusion, weakness in right arm, slurred speech."
Output: { "riskLevel": "Emergency", "recommendedSpecialist": "Neurologist", "suggestedDoctorName": "Dr. Anjali Verma", "confidenceScore": 98 }

CASE GAMMA (DERMATOLOGICAL):
Input: "30y Male. Itchy red patches with silver scales on elbows and knees."
Output: { "riskLevel": "Low", "recommendedSpecialist": "Dermatologist", "suggestedDoctorName": "Dr. Sameer Khan", "confidenceScore": 88 }
`;

export async function generateNextQuestion(
  initialSymptoms: string,
  history: { question: string; answer: string }[],
  languageName: string,
  pastSummary?: string
): Promise<{ question: string; isComplete: boolean }> {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  const conversationContext = history.map(h => `Q: ${h.question}\nA: ${h.answer}`).join("\n\n");
  
  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: {
      role: 'user',
      parts: [{
        text: `CRITICAL: ALL OUTPUT MUST BE IN ${languageName.toUpperCase()}. DO NOT USE ANY OTHER LANGUAGE.
        
        You are a medical triage expert.
        CORE TRAINING: ${CLINICAL_TRAINING_EXAMPLES}
        PATIENT CONTEXT: ${pastSummary || "New patient."}
        INPUT: "${initialSymptoms}"
        HISTORY: ${conversationContext || "Start."}
        
        TASK: Ask the single most important follow-up question to clarify the diagnosis.`
      }]
    },
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          question: { type: Type.STRING },
          isComplete: { type: Type.BOOLEAN }
        },
        required: ["question", "isComplete"]
      }
    }
  });

  try {
    const text = response.text || "{}";
    return JSON.parse(text);
  } catch (e) {
    return { question: "Could you describe the severity of the symptoms?", isComplete: history.length >= 3 };
  }
}

export async function analyzeSymptoms(
  symptoms: string,
  user: AuthUser,
  followUpData: { question: string; answer: string }[],
  languageName: string,
  imageBytes?: string,
  priorCorrections?: string 
): Promise<Partial<ScreeningResult> & { logicInsight?: string }> {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  const followUpContext = followUpData.map(fd => `Q: ${fd.question} A: ${fd.answer}`).join("\n");
  
  const promptText = `
    CRITICAL LANGUAGE INSTRUCTION: EVERYTHING MUST BE IN ${languageName.toUpperCase()}. DO NOT USE HINDI IF ENGLISH IS SELECTED.
    
    SYSTEM: Advanced Clinical Diagnostic Model for Rural Health.
    TRAINING: ${CLINICAL_TRAINING_EXAMPLES}
    PRIOR FEEDBACK: ${priorCorrections || "None."}
    PATIENT: Age ${user.age}, ${user.gender}. Hx: ${user.surgicalHistory || 'None'}, ${user.chronicConditions || 'None'}.
    EVIDENCE: Symptoms: "${symptoms}". Follow-up Data: ${followUpContext}.
    
    OUTPUT SCHEMA:
    1. "riskLevel": Emergency/High/Medium/Low
    2. "recommendedSpecialist": Translated strictly to ${languageName}
    3. "suggestedDoctorName": A realistic representative name of a leading doctor for this condition.
    4. "summary": Concise technical clinical summary in English.
    5. "localLanguageSummary": Empathetic patient-facing summary translated strictly to ${languageName}.
    6. "dietaryAdvice": Supportive care advice translated strictly to ${languageName}.
    7. "confidenceScore": 0-100
    8. "logicInsight": Reasoning in English.
  `;

  const parts: any[] = [{ text: promptText }];
  if (imageBytes) {
    parts.push({
      inlineData: { mimeType: 'image/jpeg', data: imageBytes }
    });
  }
  
  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: { role: 'user', parts },
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            riskLevel: { type: Type.STRING },
            recommendedSpecialist: { type: Type.STRING },
            suggestedDoctorName: { type: Type.STRING },
            summary: { type: Type.STRING },
            localLanguageSummary: { type: Type.STRING },
            dietaryAdvice: { type: Type.STRING },
            confidenceScore: { type: Type.NUMBER },
            logicInsight: { type: Type.STRING }
          },
          required: ["riskLevel", "recommendedSpecialist", "suggestedDoctorName", "summary", "localLanguageSummary", "dietaryAdvice", "confidenceScore", "logicInsight"]
        }
      }
    });

    const result = JSON.parse(response.text || "{}");
    const risk = (result.riskLevel || "low").toLowerCase();
    
    return {
      ...result,
      riskLevel: risk.includes('emergency') ? RiskLevel.EMERGENCY : 
                 risk.includes('high') ? RiskLevel.HIGH :
                 risk.includes('medium') ? RiskLevel.MEDIUM : RiskLevel.LOW
    };
  } catch (e) {
    console.error("AI Analysis Error:", e);
    throw e;
  }
}

export async function findNearbyHospitals(specialist: string, location: Location, languageName: string): Promise<{ text: string, links: { title: string, uri: string, distance?: string, time?: string }[] }> {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  
  // Enhanced prompt to ask for distance, time, and path-centric URLs
  const response = await ai.models.generateContent({
    model: "gemini-2.5-flash",
    contents: `Find the 3 nearest hospitals or specialized clinics for "${specialist}" relative to my current latitude: ${location.latitude}, longitude: ${location.longitude}. 

    REQUIREMENTS:
    1. For each facility, provide the estimated travel time by vehicle and the distance in kilometers from my location.
    2. Respond STRICTLY in ${languageName}.
    3. Generate URLs that point to Google Maps DIRECTIONS (route/path) from my current coordinates to the facility.
    4. Provide the facility name, distance, and travel time in a clear list.`,
    config: {
      tools: [{ googleMaps: {} }],
      toolConfig: {
        retrievalConfig: {
          latLng: {
            latitude: location.latitude,
            longitude: location.longitude
          }
        }
      }
    }
  });

  const links: any[] = [];
  const chunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks || [];
  
  // Attempt to parse distance and time if the model provides them in text/structure
  // Since Maps tool mostly returns URIs, we ensure the direction URI is used.
  for (const chunk of chunks) {
    if (chunk.maps) {
      // Create a directions URL if the provided one is just a place link
      let uri = chunk.maps.uri;
      if (uri && !uri.includes('dir/')) {
        uri = `https://www.google.com/maps/dir/?api=1&origin=${location.latitude},${location.longitude}&destination=${encodeURIComponent(chunk.maps.title || 'Hospital')}`;
      }
      
      links.push({
        title: chunk.maps.title || "Facility Details",
        uri: uri,
      });
    }
  }

  return {
    text: response.text || "Searching for the nearest clinical facilities with travel times...",
    links
  };
}

export async function generateSpeech(text: string): Promise<string | undefined> {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  const response = await ai.models.generateContent({
    model: "gemini-2.5-flash-preview-tts",
    contents: [{ parts: [{ text: `Speak this in the intended language accurately: ${text}` }] }],
    config: {
      responseModalities: [Modality.AUDIO],
      speechConfig: {
        voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Kore' } },
      },
    },
  });
  return response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
}

export async function* streamChatResponse(prompt: string, history: ChatMessage[], language: string) {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  const chat = ai.chats.create({
    model: 'gemini-3-flash-preview',
    config: {
      systemInstruction: `You are the MedGo Companion. ABSOLUTE REQUIREMENT: You must respond ONLY in ${language}. Do not use Hindi if the language is English. Be professional and empathetic.`,
    }
  });

  const result = await chat.sendMessageStream({ message: prompt });
  for await (const chunk of result) {
    const c = chunk as GenerateContentResponse;
    if (c.text) yield c.text;
  }
}
