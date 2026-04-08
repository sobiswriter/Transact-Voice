from fastapi import FastAPI, File, UploadFile
from fastapi.responses import JSONResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel
import os, io, PyPDF2

from config import SOPS
from pipeline import (
    translate_to_english,
    generate_response,
    translate_from_english,
    generate_audio_file,
    summarize_session,
    translate_instant,
    document_analyze
)

app = FastAPI(title="TransactVoice API")

# Use /tmp for serverless environments (like Vercel)
AUDIO_DIR = "/tmp/temp_audio" if os.name != 'nt' else "temp_audio"
os.makedirs(AUDIO_DIR, exist_ok=True)
os.makedirs("static", exist_ok=True)

class ChatDraftRequest(BaseModel):
    source_text: str

class ChatApproveRequest(BaseModel):
    approved_english_text: str

class EndSessionRequest(BaseModel):
    history: str

class TranslateInstantRequest(BaseModel):
    text: str
    source_lang: str
    target_lang: str

class TTSRequest(BaseModel):
    text: str
    lang: str

class DocumentAnalyzeRequest(BaseModel):
    text: str
    instruction: str

@app.post("/api/draft_response")
async def draft_response_endpoint(request: ChatDraftRequest):
    source_text = request.source_text.strip()
    if not source_text:
        return JSONResponse(status_code=400, content={"error": "Text was empty."})
        
    print(f"\n[🚀] Drafting Request for: '{source_text}'")
        
    english_input = translate_to_english(source_text)
    
    # Returns dictionary {"intent": ..., "response": ...}
    ai_data = generate_response(english_input)
    english_draft = ai_data.get("response", "")
    intent = ai_data.get("intent", "general")
    sop_data = SOPS.get(intent, SOPS["general"])
    
    return {
        "source_text": source_text,
        "english_input": english_input,
        "english_draft": english_draft,
        "intent_key": intent,
        "sop_title": sop_data["title"],
        "sop_steps": sop_data["steps"]
    }

@app.post("/api/approve_response")
async def approve_response_endpoint(request: ChatApproveRequest):
    approved_text = request.approved_english_text.strip()
    if not approved_text:
        return JSONResponse(status_code=400, content={"error": "Approved text was empty."})
        
    print(f"\n[✅] Staff Approved Draft: '{approved_text}'")
        
    target_response = translate_from_english(approved_text)
    audio_filepath = generate_audio_file(target_response)
    filename = os.path.basename(audio_filepath) if audio_filepath else ""
    
    return {
        "approved_english_text": approved_text,
        "target_response": target_response,
        "audio_url": f"/audio/{filename}" if filename else None
    }

@app.post("/api/end_session")
async def end_session_endpoint(request: EndSessionRequest):
    summary_markdown = summarize_session(request.history)
    return {"summary": summary_markdown}

@app.post("/api/translate_instant")
async def translate_instant_endpoint(request: TranslateInstantRequest):
    if not request.text.strip():
        return JSONResponse(status_code=400, content={"error": "Text was empty."})
    translated = translate_instant(request.text, request.source_lang, request.target_lang)
    return {"translated_text": translated}

@app.post("/api/generate_tts")
async def generate_tts_endpoint(request: TTSRequest):
    if not request.text.strip():
        return JSONResponse(status_code=400, content={"error": "Text was empty."})
    audio_filepath = generate_audio_file(request.text, lang=request.lang)
    filename = os.path.basename(audio_filepath) if audio_filepath else ""
    return {"audio_url": f"/audio/{filename}" if filename else None}

@app.post("/api/document_assistant")
async def document_assistant_endpoint(request: DocumentAnalyzeRequest):
    if not request.text.strip():
        return JSONResponse(status_code=400, content={"error": "Text was empty."})
    analysis = document_analyze(request.text, request.instruction)
    return {"analysis": analysis}

@app.post("/api/extract_text")
async def extract_text_endpoint(file: UploadFile = File(...)):
    filename = file.filename.lower()
    text_content = ""
    
    try:
        if filename.endswith(".txt"):
            content = await file.read()
            text_content = content.decode("utf-8")
        elif filename.endswith(".pdf"):
            content = await file.read()
            pdf_reader = PyPDF2.PdfReader(io.BytesIO(content))
            for page in pdf_reader.pages:
                text_content += page.extract_text() + "\n"
        else:
            return JSONResponse(status_code=400, content={"error": "Unsupported file format. Use .txt or .pdf."})
            
        if not text_content.strip():
            return JSONResponse(status_code=400, content={"error": "Could not extract text from file."})
            
        return {"extracted_text": text_content}
        
    except Exception as e:
        return JSONResponse(status_code=500, content={"error": f"Internal process fault: {str(e)}"})

# Mount static asset folders
app.mount("/audio", StaticFiles(directory=AUDIO_DIR), name="audio")
app.mount("/", StaticFiles(directory="static", html=True), name="static")

if __name__ == "__main__":
    import uvicorn
    print("🚀 Starting TransactVoice Server on http://localhost:8000")
    uvicorn.run("server:app", host="127.0.0.1", port=8000, reload=True)
