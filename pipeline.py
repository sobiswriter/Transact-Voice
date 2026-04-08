import speech_recognition as sr
from google import genai
from google.genai import types
from gtts import gTTS
import os
import uuid
import json

from config import TARGET_LANGUAGE_STT, TARGET_LANGUAGE_TTS, SYSTEM_PROMPT, EN_TRANSLATE_PROMPT, TARGET_TRANSLATE_PROMPT, GEMINI_API_KEY, SOPS

client = genai.Client(api_key=GEMINI_API_KEY) if GEMINI_API_KEY and GEMINI_API_KEY != "your_api_key_here" else None

def transcribe_audio_file(file_path: str) -> str:
    """Uses Google's free STT to return text from a given audio file."""
    recognizer = sr.Recognizer()
    try:
        with sr.AudioFile(file_path) as source:
            print("[🔄] Processing speech to text from uploaded file...")
            audio = recognizer.record(source)
            text = recognizer.recognize_google(audio, language=TARGET_LANGUAGE_STT)
            print(f"[✅] Transcribed Text ({TARGET_LANGUAGE_STT}): '{text}'")
            return text
    except Exception as e:
        print(f"[❌] An unexpected error occurred in STT: {e}")
        return ""

def translate_to_english(text: str) -> str:
    """Uses Gemini to translate native Indian language to English banking terminology."""
    if not text or not client: return ""
    try:
        print("[🔄] Translating input to English safely using Gemini...")
        response = client.models.generate_content(
            model='gemini-2.5-flash-lite',
            contents=text,
            config=types.GenerateContentConfig(
                system_instruction=EN_TRANSLATE_PROMPT,
                temperature=0.1,
            ),
        )
        translated = response.text.replace("*", "").strip()
        print(f"[✅] English Contextual Translation: '{translated}'")
        return translated
    except Exception as e:
        print(f"[❌] Translation to English failed: {e}")
        return ""

def generate_response(english_text: str) -> dict:
    """Uses Gemini to generate a response and identify the underlying banking intent."""
    if not english_text:
        return {"response": "", "intent": "general"}
    if not client:
        return {"response": "I am unable to connect to my banking knowledge base at the moment.", "intent": "general"}

    try:
        print("[🔄] Thinking regarding banking intent & formatting JSON...")
        schema = {
            "type": "OBJECT",
            "properties": {
                "intent": {"type": "STRING", "description": "Must be one of: account_opening, loan_enquiry, kyc_update, or general"},
                "response": {"type": "STRING", "description": "The AI conversational reply in English"}
            },
            "required": ["intent", "response"]
        }
        
        response = client.models.generate_content(
            model='gemini-2.5-flash-lite',
            contents=english_text,
            config=types.GenerateContentConfig(
                system_instruction=SYSTEM_PROMPT,
                temperature=0.3, 
                response_mime_type="application/json",
                response_schema=schema,
            ),
        )
        
        data = json.loads(response.text)
        # Validate intent
        if data.get("intent") not in SOPS:
            data["intent"] = "general"
            
        print(f"[🤖] AI English Response: '{data.get('response')}' [Intent: {data.get('intent')}]")
        return data
    except Exception as e:
        print(f"[❌] AI Response Generation failed: {e}")
        return {"response": "I am sorry, I am experiencing technical difficulties processing your request.", "intent": "general"}

def translate_from_english(english_text: str) -> str:
    """Translates the English response back to the target language via Gemini."""
    if not english_text or not client: return ""
    try:
        print(f"[🔄] Translating response to {TARGET_LANGUAGE_TTS} using Gemini...")
        response = client.models.generate_content(
            model='gemini-2.5-flash-lite',
            contents=english_text,
            config=types.GenerateContentConfig(
                system_instruction=TARGET_TRANSLATE_PROMPT,
                temperature=0.1,
            ),
        )
        translated = response.text.replace("*", "").strip()
        print(f"[✅] Target Language Response: '{translated}'")
        return translated
    except Exception as e:
        print(f"[❌] Translation from English failed: {e}")
        return english_text

def generate_audio_file(text: str, output_dir: str = None, lang: str = TARGET_LANGUAGE_TTS) -> str:
    """Converts the text back to speech using gTTS and returns the file path."""
    if not text: return ""
    if output_dir is None:
        output_dir = "/tmp/temp_audio" if os.name != 'nt' else "temp_audio"
    try:
        if not os.path.exists(output_dir):
            os.makedirs(output_dir)
        unique_filename = f"{uuid.uuid4().hex}.mp3"
        filepath = os.path.join(output_dir, unique_filename)
        tts = gTTS(text=text, lang=lang, slow=False)
        tts.save(filepath)
        return filepath
    except Exception as e:
        print(f"[❌] TTS Generation failed: {e}")
        return ""

def summarize_session(history_text: str) -> str:
    """Generates a bilingual summary of the entire session history using Gemini."""
    if not history_text or not client: return "No history provided."
    try:
        print("[🔄] Generating bilingual session summary...")
        prompt = f"You are a bank auditor. Summarize the following banking interaction concisely in two paragraphs. Paragraph 1 should be in English. Paragraph 2 should be in {TARGET_LANGUAGE_TTS}. Keep it formal.\n\nInteraction:\n{history_text}"
        
        response = client.models.generate_content(
            model='gemini-2.5-flash', # use normal flash for reasoning summaries
            contents=prompt,
        )
        return response.text
    except Exception as e:
        print(f"[❌] Summarization failed: {e}")
        return "Summarization currently unavailable."

def translate_instant(text: str, source_lang: str, target_lang: str) -> str:
    """Translates text between arbitrary languages instantly without banking strictness."""
    if not text or not client: return ""
    try:
        prompt = f"Translate the following text from {source_lang} to {target_lang}. Provide only the translation, no other text:\n\n{text}"
        response = client.models.generate_content(
            model='gemini-2.5-flash-lite',
            contents=prompt,
            config=types.GenerateContentConfig(temperature=0.1)
        )
        return response.text.replace("*", "").strip()
    except Exception as e:
        print(f"[❌] Instant Translation failed: {e}")
        return ""

def document_analyze(text: str, instruction: str) -> str:
    """Analyzes a document text and performs the given instruction."""
    if not text or not client: return ""
    try:
        prompt = f"Task: {instruction}\n\nDocument Text:\n{text}"
        response = client.models.generate_content(
            model='gemini-2.5-flash-lite',
            contents=prompt,
            config=types.GenerateContentConfig(temperature=0.2)
        )
        return response.text.strip()
    except Exception as e:
        print(f"[❌] Document Analysis failed: {e}")
        return ""
