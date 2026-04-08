# TransactVoice Assistant 🎙️🏦

![Project Screenshot](screenshot.png)

TransactVoice is a real-time, multilingual voice assistant built for frontline banking interactions. It creates a seamless communication bridge between bank staff and customers speaking different languages (like Hindi and English). 

The system features an enterprise-grade **Human-in-the-Loop Authority Review** workflow. It captures customer speech, translates it into English, generates an AI draft response, allows the bank teller to review and edit the draft, and finally translates and speaks the approved response back to the customer.

## Features ✨
- **Web Speech API Frontend:** Blazing fast native browser speech-to-text functionality.
- **FastAPI Backend:** Fully asynchronous, decoupled Python engine.
- **Human-in-the-Loop:** A 4-stage UI tracker that halts the AI pipeline and requests teller approval before finalizing financial answers.
- **Gemini Powered:** Leverages `google-genai` (Gemini 2.5 Flash Lite) for highly accurate intent recognition and banking responses.
- **Rich Aesthetics:** A modern, glassy Dark Mode interface with dynamic glowing status trackers.
- **Text-to-Speech Output:** Returns localized spoken audio (`gTTS`) directly out of the browser.

## Technologies Used 💻
- **Backend:** Python 3.14+, FastAPI, Uvicorn, deep-translator, gTTS, google-genai
- **Frontend:** HTML5, CSS3 (Glassmorphism), Vanilla JavaScript (WebkitSpeechRecognition)

## Setup & Installation 🚀

1. **Clone the repository:**
   ```bash
   git clone https://github.com/yourusername/TransactVoice.git
   cd TransactVoice
   ```

2. **Set up your Virtual Environment:**
   *(Recommended for Python dependencies)*
   ```bash
   python -m venv .venv
   # On Windows:
   .\.venv\Scripts\Activate.ps1
   # On Mac/Linux:
   source .venv/bin/activate
   ```

3. **Install Dependencies:**
   ```bash
   pip install -r requirements.txt
   ```

4. **Configure your API Keys:**
   Create a `.env` file in the root of your project directory and add your Gemini API Key:
   ```env
   GEMINI_API_KEY=your_gemini_api_key_here
   ```

## Usage 🎧

1. **Start the FastAPI Server:**
   ```bash
   python server.py
   ```
2. **Access the Portal:** 
   Open Google Chrome or Microsoft Edge and navigate to [http://localhost:8000](http://localhost:8000).
3. **Interact:** 
   - Click the microphone button and approve browser microphone permissions.
   - Speak a banking query in the target language (e.g. Hindi).
   - Review the generated English AI Draft on the screen.
   - Click **Approve & Speak** to trigger the final audio output!

## Architecture Flow 🧬
`[Customer Mic Input]` ➔ `[Browser STT]` ➔ `[POST /draft_response]` ➔ `[Translation to EN]` ➔ `[Gemini Response Engine]` ➔ `[UI: Authority Review]` ➔ `[POST /approve_response]` ➔ `[Translation to Target]` ➔ `[gTTS Output]` ➔ `[Speaker Output]`

---
*Created for the Future of Multilingual Banking*
