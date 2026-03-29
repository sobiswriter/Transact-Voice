import speech_recognition as sr
from deep_translator import GoogleTranslator
from google import genai
from google.genai import types
from gtts import gTTS
import os
import uuid

from config import TARGET_LANGUAGE_STT, TARGET_LANGUAGE_TTS, SYSTEM_PROMPT, GEMINI_API_KEY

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
    except sr.UnknownValueError:
        print("[⚠️] Could not understand the audio.")
        return ""
    except sr.RequestError as e:
        print(f"[❌] Could not request results from STT service; {e}")
        return ""
    except Exception as e:
        print(f"[❌] An unexpected error occurred in STT: {e}")
        return ""

def translate_to_english(text: str) -> str:
    """Translates source language text to English for AI processing."""
    if not text:
        return ""
    try:
        print("[🔄] Translating input to English...")
        translator = GoogleTranslator(source='auto', target='en')
        translated = translator.translate(text)
        print(f"[✅] English Translation: '{translated}'")
        return translated
    except Exception as e:
        print(f"[❌] Translation to English failed: {e}")
        return ""

def generate_response(english_text: str) -> str:
    """Uses Gemini to generate a response as the banking assistant."""
    if not english_text:
        return ""
    if not GEMINI_API_KEY or GEMINI_API_KEY == "your_api_key_here":
        print("[❌] ERROR: Missing GEMINI_API_KEY in .env file.")
        return "I am unable to connect to my banking knowledge base at the moment."

    try:
        print("[🔄] Thinking regarding banking intent...")
        client = genai.Client(api_key=GEMINI_API_KEY)
        
        response = client.models.generate_content(
            model='gemini-2.5-flash-lite',
            contents=english_text,
            config=types.GenerateContentConfig(
                system_instruction=SYSTEM_PROMPT,
                temperature=0.3, # Predictable for a banking bot
            ),
        )
        answer = response.text.replace("*", "").strip() 
        print(f"[🤖] AI English Response: '{answer}'")
        return answer
    except Exception as e:
        print(f"[❌] AI Response Generation failed: {e}")
        return "I am sorry, I am experiencing technical difficulties processing your request."

def translate_from_english(english_text: str) -> str:
    """Translates the English response back to the target language."""
    if not english_text:
        return ""
    try:
        print(f"[🔄] Translating response to {TARGET_LANGUAGE_TTS}...")
        translator = GoogleTranslator(source='en', target=TARGET_LANGUAGE_TTS)
        translated = translator.translate(english_text)
        print(f"[✅] Target Language Response: '{translated}'")
        return translated
    except Exception as e:
        print(f"[❌] Translation from English failed: {e}")
        return english_text # fall back to english

def generate_audio_file(text: str, output_dir: str = "temp_audio") -> str:
    """Converts the text back to speech using gTTS and returns the file path."""
    if not text:
        return ""
    try:
        print("[🔄] Generating Text-to-Speech audio file...")
        if not os.path.exists(output_dir):
            os.makedirs(output_dir)
            
        unique_filename = f"{uuid.uuid4().hex}.mp3"
        filepath = os.path.join(output_dir, unique_filename)
        
        tts = gTTS(text=text, lang=TARGET_LANGUAGE_TTS, slow=False)
        tts.save(filepath)
        print(f"[🔊] Audio saved to {filepath}")
        return filepath
    except Exception as e:
        print(f"[❌] TTS Generation failed: {e}")
        return ""
