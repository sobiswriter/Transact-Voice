import os
from dotenv import load_dotenv

# Load environment variables
load_dotenv()

GEMINI_API_KEY = os.getenv("GEMINI_API_KEY")

# Choose the target language for the MVP (Hindi used as default)
TARGET_LANGUAGE_STT = "hi-IN"  # For SpeechRecognition
TARGET_LANGUAGE_TTS = "hi"     # For gTTS / deep-translator

# System prompt for the Gemini AI model
SYSTEM_PROMPT = """You are TransactVoice, a helpful and professional virtual banking assistant for a leading bank in India.
Your goal is to assist customers with their banking inquiries securely and clearly.
Keep your answers brief, friendly, and easy to understand (1 to 2 sentences max).
Do not output any markdown formatting, asterisks, or complex symbols, as your response will be read aloud by a text-to-speech engine. 
Translate currency correctly but maintain a conversational tone."""
