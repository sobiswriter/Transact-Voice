from fastapi import FastAPI, BackgroundTasks
from fastapi.responses import JSONResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel
import os
import uuid

from pipeline import (
    translate_to_english,
    generate_response,
    translate_from_english,
    generate_audio_file
)

app = FastAPI(title="TransactVoice API")

os.makedirs("temp_audio", exist_ok=True)
os.makedirs("static", exist_ok=True)

class ChatDraftRequest(BaseModel):
    source_text: str

class ChatApproveRequest(BaseModel):
    approved_english_text: str

@app.post("/api/draft_response")
async def draft_response_endpoint(request: ChatDraftRequest):
    """Receives transcribed source text, translates it, and fetches an AI draft (English) for human review."""
    source_text = request.source_text.strip()
    if not source_text:
        return JSONResponse(status_code=400, content={"error": "Text was empty."})
        
    print(f"\n[🚀] Drafting Request for: '{source_text}'")
        
    # Translate to English
    english_input = translate_to_english(source_text)
    
    # Generate AI Response
    english_response = generate_response(english_input)
    
    return {
        "source_text": source_text,
        "english_input": english_input,
        "english_draft": english_response
    }

@app.post("/api/approve_response")
async def approve_response_endpoint(request: ChatApproveRequest):
    """Receives the staff-approved English text, translates it back to Target Language, and generates TTS Audio."""
    approved_text = request.approved_english_text.strip()
    if not approved_text:
        return JSONResponse(status_code=400, content={"error": "Approved text was empty."})
        
    print(f"\n[✅] Staff Approved Draft: '{approved_text}'")
        
    # Translate Back to Target Language
    target_response = translate_from_english(approved_text)
    
    # Generate TTS Audio File
    audio_filepath = generate_audio_file(target_response)
    
    filename = os.path.basename(audio_filepath) if audio_filepath else ""
    
    return {
        "approved_english_text": approved_text,
        "target_response": target_response,
        "audio_url": f"/audio/{filename}" if filename else None
    }

# Mount static asset folders
app.mount("/audio", StaticFiles(directory="temp_audio"), name="audio")
app.mount("/", StaticFiles(directory="static", html=True), name="static")

if __name__ == "__main__":
    import uvicorn
    print("🚀 Starting TransactVoice Server on http://localhost:8000")
    uvicorn.run("server:app", host="127.0.0.1", port=8000, reload=True)
