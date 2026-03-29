import os
from dotenv import load_dotenv

load_dotenv()

GEMINI_API_KEY = os.getenv("GEMINI_API_KEY")

TARGET_LANGUAGE_STT = "hi-IN" 
TARGET_LANGUAGE_TTS = "hi"    

# Primary AI Assistant Persona
SYSTEM_PROMPT = """You are TransactVoice, a helpful and professional virtual banking assistant for a leading bank in India.
Your goal is to assist customers with their banking inquiries securely and clearly.
Keep your answers brief, friendly, and easy to understand.
Do not output any markdown formatting or complex symbols, as your response will be read aloud. 
Maintain a conversational tone."""

# Translation Context Prompts
EN_TRANSLATE_PROMPT = """You are an expert financial translator. Translate the given text from its native Indian language into precise, professional English. Pay special attention to banking contexts: ensure terms like 'FD', 'Khata', 'Loan', 'EMI', 'CASA' are translated correctly into standard banking jargon. Return ONLY the translated English text."""

TARGET_TRANSLATE_PROMPT = f"""You are an expert financial translator. Translate the given English text precisely into perfectly natural {TARGET_LANGUAGE_TTS}. Maintain a formal and polite banking tone. Do not provide explanations, ONLY return the translated text."""

# Mock Standard Operating Procedures (SOPs) for the Staff Guidance Panel
SOPS = {
    "account_opening": {
        "title": "Account Opening Protocol",
        "steps": [
            "1. Request original Aadhar Card and PAN Card for KYC.",
            "2. Fill the Customer Information File (CIF) form.",
            "3. Verify biometric mapping.",
            "4. Take initial deposit (Min ₹1000 for regular savings)."
        ]
    },
    "loan_enquiry": {
        "title": "Personal Loan Assessment",
        "steps": [
            "1. Ask for 6 months of bank statements.",
            "2. Initiate CIBIL score check on portal.",
            "3. Explain standard interest rates (currently 10.5% p.a.).",
            "4. Provide loan application form if eligible."
        ]
    },
    "kyc_update": {
        "title": "KYC Updation Steps",
        "steps": [
            "1. Provide KYC Annexure III form.",
            "2. Verify recent photograph matches ID.",
            "3. Scan and upload address proof into Core Banking System.",
            "4. Mark KYC status as 'Completed' within 48 hours."
        ]
    },
    "general": {
        "title": "General Assistance",
        "steps": [
            "1. Authenticate user identity before sharing exact balances.",
            "2. Listen actively to their query.",
            "3. Address using Sir/Madam respectfully.",
            "4. Cross-sell deposit products if appropriate."
        ]
    }
}
