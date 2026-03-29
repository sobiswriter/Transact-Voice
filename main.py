import time
from pipeline import (
    capture_and_transcribe,
    translate_to_english,
    generate_response,
    translate_from_english,
    speak_text
)

def run_interaction_loop():
    """Runs the continuous loop of TransactVoice MVP."""
    print("=" * 50)
    print("🚀 TransactVoice Server Started 🚀")
    print("Waiting for customer interaction...")
    print("=" * 50)
    
    while True:
        try:
            # Step 1 & 2: Capture Speech and Convert to Text
            source_text = capture_and_transcribe()
            
            if source_text:
                # Step 3 & 4: Translate Input to English
                english_input = translate_to_english(source_text)
                
                # Step 5: Process Intent and Generate Response via Gemini
                english_response = generate_response(english_input)
                
                # Step 6: Translate Response back to Target Language
                target_response = translate_from_english(english_response)
                
                # Step 7 & 8: Convert Response Text to Speech & Output Audio
                speak_text(target_response)
                
            print("\n" + "-" * 50 + "\n")
            time.sleep(1) # Small pause before the next loop
            
        except KeyboardInterrupt:
            print("\n[🛑] Shutting down TransactVoice server. Goodbye!")
            break
        except Exception as e:
            print(f"\n[❌] Loop Error: {e}")
            time.sleep(2) # Prevent rapid failure looping

if __name__ == "__main__":
    run_interaction_loop()