document.addEventListener('DOMContentLoaded', () => {
    const micBtn = document.getElementById('mic-btn');
    const statusText = document.getElementById('status-text');
    
    // UI elements
    const userContainer = document.getElementById('user-msg-container');
    const userText = document.getElementById('user-text');
    const userTranslation = document.getElementById('user-translation');
    
    const aiContainer = document.getElementById('ai-msg-container');
    const typingIndicator = document.getElementById('typing-indicator');
    
    const reviewBox = document.getElementById('review-box');
    const aiDraftEdit = document.getElementById('ai-draft-edit');
    const approveBtn = document.getElementById('approve-btn');
    
    const finalOutput = document.getElementById('final-output');
    const aiText = document.getElementById('ai-text');
    const aiTranslation = document.getElementById('ai-translation');
    
    const customAudio = document.getElementById('tts-audio');
    
    // Stages
    const stages = {
        listen: document.getElementById('stage-listen'),
        draft: document.getElementById('stage-draft'),
        review: document.getElementById('stage-review'),
        speak: document.getElementById('stage-speak')
    };

    function setStage(stageName) {
        Object.values(stages).forEach(s => s.classList.remove('active', 'review-stage'));
        if (stageName) {
            stages[stageName].classList.add('active');
            if(stageName === 'review') {
                stages[stageName].classList.add('review-stage');
            }
        }
    }

    // Speech Recognition Setup
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    let recognition;
    let isRecording = false;

    if (SpeechRecognition) {
        recognition = new SpeechRecognition();
        recognition.continuous = false;
        recognition.interimResults = true;
        recognition.lang = 'hi-IN';

        recognition.onstart = function() {
            isRecording = true;
            micBtn.classList.add('recording');
            statusText.innerText = "Listening... Speak now";
            statusText.style.color = "var(--primary)";
            setStage('listen');
            
            // clear old UI
            userContainer.classList.add('hidden');
            aiContainer.classList.add('hidden');
            reviewBox.classList.add('hidden');
            finalOutput.classList.add('hidden');
            userText.innerText = '...';
            userTranslation.innerText = '';
        };

        recognition.onresult = function(event) {
            userContainer.classList.remove('hidden');
            let transcript = '';
            for (let i = event.resultIndex; i < event.results.length; ++i) {
                transcript += event.results[i][0].transcript;
            }
            userText.innerText = transcript;
        };

        recognition.onspeechend = function() {
            recognition.stop();
            micBtn.classList.remove('recording');
        };

        recognition. onerror = function(event) {
            console.error('Speech recognition error', event.error);
            isRecording = false;
            micBtn.classList.remove('recording');
            statusText.innerText = "Error: " + event.error + ". Try again.";
            setStage(null);
        };

        recognition.onend = function() {
            isRecording = false;
            micBtn.classList.remove('recording');
            
            if (userText.innerText && userText.innerText !== '...') {
                fetchDraftPhase(userText.innerText);
            } else {
                statusText.innerText = "Ready to Assist";
                setStage(null);
            }
        };
    } else {
        statusText.innerText = "Speech API not supported in this browser.";
        micBtn.disabled = true;
    }

    // Mic Toggle
    micBtn.addEventListener('click', () => {
        if (!SpeechRecognition) return;
        
        if (isRecording) {
            recognition.stop();
        } else {
            if(!customAudio.paused) {
                customAudio.pause();
                customAudio.currentTime = 0;
            }
            recognition.start();
        }
    });

    /** PHASE 1: Fetch Draft from Backned */
    async function fetchDraftPhase(transcript) {
        statusText.innerText = "Generating AI Draft...";
        statusText.style.color = "var(--text-muted)";
        setStage('draft');
        
        aiContainer.classList.remove('hidden');
        typingIndicator.classList.remove('hidden');
        reviewBox.classList.add('hidden');
        finalOutput.classList.add('hidden');

        try {
            const response = await fetch('/api/draft_response', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ source_text: transcript })
            });

            if (!response.ok) throw new Error("Network response was not ok");
            const data = await response.json();
            
            userTranslation.innerText = `Translated Intent Server-side (EN): ${data.english_input}`;
            
            // Transition to Phase 2: User Review
            typingIndicator.classList.add('hidden');
            reviewBox.classList.remove('hidden');
            aiDraftEdit.value = data.english_draft; // pre-fill editable area
            
            statusText.innerText = "Pending Authority Review...";
            statusText.style.color = "var(--warning)";
            setStage('review');
            approveBtn.disabled = false;
            
        } catch (error) {
            console.error("Error fetching draft:", error);
            typingIndicator.classList.add('hidden');
            statusText.innerText = "Error requesting draft.";
            setStage(null);
        }
    }

    /** PHASE 2: Approve and generate Speech */
    approveBtn.addEventListener('click', async () => {
        const approvedText = aiDraftEdit.value.trim();
        if(!approvedText) return;
        
        approveBtn.disabled = true;
        approveBtn.innerText = "Processing...";
        statusText.innerText = "Translating & Generating Audio...";
        statusText.style.color = "var(--success)";
        typingIndicator.classList.remove('hidden'); // show thinking again

        try {
            const response = await fetch('/api/approve_response', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ approved_english_text: approvedText })
            });

            if (!response.ok) throw new Error("Network response was not ok");
            const data = await response.json();
            
            typingIndicator.classList.add('hidden');
            reviewBox.classList.add('hidden');
            finalOutput.classList.remove('hidden');
            
            aiText.innerText = data.target_response;
            aiTranslation.innerText = `Approved Intent (EN): ${data.approved_english_text}`;
            
            // Phase 3: Speak
            if (data.audio_url) {
                setStage('speak');
                customAudio.src = data.audio_url + "?t=" + new Date().getTime();
                customAudio.play();
                
                customAudio.onplay = () => {
                    statusText.innerText = "Speaking Output...";
                };
                customAudio.onended = () => {
                    statusText.innerText = "Interaction Complete. Ready.";
                    statusText.style.color = "var(--text-muted)";
                    setStage(null);
                    approveBtn.innerText = "Approve & Speak";
                };
            }
        } catch (error) {
            console.error("Error approving draft:", error);
            typingIndicator.classList.add('hidden');
            statusText.innerText = "Error finalizing response.";
            setStage(null);
            approveBtn.disabled = false;
            approveBtn.innerText = "Approve & Speak";
        }
    });
});
