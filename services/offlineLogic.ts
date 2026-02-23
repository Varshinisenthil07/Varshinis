
import { RiskLevel } from "../types";

/**
 * A simple expert system that runs entirely on the device.
 * It scans for red-flag keywords to provide an immediate "Safety Check" 
 * while waiting for the full cloud-based Gemini AI analysis.
 */
export function getOfflineRiskEstimate(symptoms: string): { risk: RiskLevel, message: string } {
  const input = symptoms.toLowerCase();
  
  const emergencyKeywords = [
    'chest pain', 'breathing', 'unconscious', 'bleeding', 'stroke', 
    'vision', 'seizure', 'poison', 'accident', 'broken bone', 'heart'
  ];
  
  const highKeywords = [
    'fever', 'vomiting', 'diarrhea', 'pain', 'rash', 'cough', 
    'weakness', 'dizzy', 'headache'
  ];

  for (const word of emergencyKeywords) {
    if (input.includes(word)) {
      return { 
        risk: RiskLevel.EMERGENCY, 
        message: "LOCAL SAFETY ALERT: These symptoms match emergency patterns. Please seek the nearest clinic immediately. This is a preliminary local scan." 
      };
    }
  }

  for (const word of highKeywords) {
    if (input.includes(word)) {
      return { 
        risk: RiskLevel.HIGH, 
        message: "CAUTION: Significant symptoms detected. Data is saved in the MedGo Notebook and will be processed by AI once signal returns." 
      };
    }
  }

  return { 
    risk: RiskLevel.LOW, 
    message: "Data saved locally. Your condition appears stable for now. Full AI analysis will sync as soon as internet is available." 
  };
}
