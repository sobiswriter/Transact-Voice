// Tactical Operations Controller for Front-Desk TransactVoice
document.addEventListener('DOMContentLoaded', () => {

    const micBtn = document.getElementById('mic-btn');
    const statusText = document.getElementById('status-text');
    const endSessionBtn = document.getElementById('end-session-btn');
    const dialogueFeed = document.getElementById('dialogue-feed');
    const sopContent = document.getElementById('sop-content');
    
    // Modal
    const summaryModal = document.getElementById('summary-modal');
    const summaryBody = document.getElementById('summary-body');
    const closeModalBtn = document.getElementById('close-modal-btn');
    
    // Audio Player
    const customAudio = document.getElementById('tts-audio');
    
    // Session Memory
    let sessionHistory = [];
    
    // Stage Tracker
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
            if(stageName === 'review') stages[stageName].classList.add('review-stage');
        }
    }

    // Initialize Speech Recognition
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    let recognition;
    let isRecording = false;

    if (SpeechRecognition) {
        recognition = new SpeechRecognition();
        recognition.continuous = false;
        recognition.interimResults = true;
        recognition.lang = 'hi-IN';

        let activeCard = null;
        let activeTranscriptNode = null;

        recognition.onstart = function() {
            isRecording = true;
            micBtn.classList.add('recording');
            micBtn.querySelector('span').innerText = "RECORDING...";
            statusText.innerText = "CAPTURING STREAM (hi-IN)";
            statusText.style.color = "var(--accent)";
            setStage('listen');
            
            // Build the starting foundation of a Ledger Card
            activeCard = document.createElement('div');
            activeCard.className = "ledger-card";
            
            activeCard.innerHTML = `
                <div class="data-row">
                    <div class="row-label">INPUT (RAW)</div>
                    <div class="row-content mono" id="raw-stream">...</div>
                </div>
            `;
            dialogueFeed.appendChild(activeCard);
            activeTranscriptNode = activeCard.querySelector('#raw-stream');
            dialogueFeed.scrollTop = dialogueFeed.scrollHeight;
        };

        recognition.onresult = function(event) {
            let transcript = '';
            for (let i = event.resultIndex; i < event.results.length; ++i) {
                transcript += event.results[i][0].transcript;
            }
            if(activeTranscriptNode) activeTranscriptNode.innerText = transcript;
            dialogueFeed.scrollTop = dialogueFeed.scrollHeight;
        };

        recognition.onspeechend = function() {
            recognition.stop();
            micBtn.classList.remove('recording');
            micBtn.querySelector('span').innerText = "MIC_STANDBY";
        };

        recognition.onerror = function(event) {
            console.error('Speech recognition error', event.error);
            isRecording = false;
            micBtn.classList.remove('recording');
            micBtn.querySelector('span').innerText = "MIC_STANDBY";
            statusText.innerText = "SYS_ERR: " + event.error.toUpperCase();
            statusText.style.color = "var(--danger)";
            setStage(null);
            if(activeCard) activeCard.remove();
        };

        recognition.onend = function() {
            isRecording = false;
            micBtn.classList.remove('recording');
            micBtn.querySelector('span').innerText = "MIC_STANDBY";
            
            const txt = activeTranscriptNode ? activeTranscriptNode.innerText : "";
            if (txt && txt !== '...') {
                sessionHistory.push(`[CUSTOMER]: ${txt}`);
                // Proceed to next phase
                fetchDraftPhase(txt, activeCard);
            } else {
                statusText.innerText = "SYSTEM READY. AWAITING AUDIO STREAM.";
                statusText.style.color = "var(--text-muted)";
                setStage(null);
                if(activeCard) activeCard.remove();
            }
        };
    } else {
        statusText.innerText = "FATAL: SPEECH API NOT SUPPORTED";
        statusText.style.color = "var(--danger)";
        micBtn.disabled = true;
    }

    micBtn.addEventListener('click', () => {
        if (!SpeechRecognition) return;
        if (isRecording) {
            recognition.stop();
        } else {
            if(!customAudio.paused) {
                customAudio.pause(); customAudio.currentTime = 0;
            }
            recognition.start();
        }
    });

    /** PHASE 1: Fetch Draft & Populate SOP Panel */
    async function fetchDraftPhase(transcript, cardElement) {
        statusText.innerText = "ANALYZING INTENT & DRAFTING RESPONSE...";
        statusText.style.color = "var(--text-muted)";
        setStage('draft');
        
        micBtn.style.pointerEvents = 'none';
        micBtn.style.opacity = '0.5';

        // Add a loading row to the card
        const loadingRow = document.createElement('div');
        loadingRow.className = "data-row";
        loadingRow.innerHTML = `<div class="row-label">SYS_TRANS</div><div class="row-content mono">PROCESSING...</div>`;
        cardElement.appendChild(loadingRow);

        try {
            const response = await fetch('/api/draft_response', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ source_text: transcript })
            });
            if (!response.ok) throw new Error("API RESPONSE FAULT");
            const data = await response.json();
            
            loadingRow.remove(); // clear loading node
            sessionHistory.push(`[SYSTEM_TRANSLATION]: ${data.english_input}`);

            const editId = 'edit-' + Date.now();
            const btnId = 'btn-' + Date.now();
            
            cardElement.classList.add('pending'); // Makes border yellow
            
            // Append the actual data rows
            cardElement.innerHTML += `
                <div class="data-row">
                    <div class="row-label">INPUT (EN)</div>
                    <div class="row-content">${data.english_input} <span style="color:var(--accent); font-size:0.75rem;"> [INTENT_CODE: ${data.intent_key.toUpperCase()}]</span></div>
                </div>
                <div class="data-row" id="draft-row-${btnId}">
                    <div class="row-label" style="color:var(--warning)">ACTION REQ (EN)</div>
                    <div class="editor-wrapper">
                        <textarea id="${editId}" class="ops-textarea">${data.english_draft}</textarea>
                        <div class="action-row">
                            <button id="${btnId}" class="tactical-btn" style="color:var(--warning); border-color:var(--warning);">AUTHORIZE OVERRIDE</button>
                        </div>
                    </div>
                </div>
            `;
            
            // Populate Right SOP Panel
            sopContent.innerHTML = `
                <div class="sop-title">${data.sop_title.toUpperCase()}</div>
                ${data.sop_steps.map(step => `<div class="sop-step">${step}</div>`).join('')}
            `;
            
            statusText.innerText = "AWAITING AUTHORITY REVIEW...";
            statusText.style.color = "var(--warning)";
            setStage('review');
            
            // Bind approval event
            document.getElementById(btnId).addEventListener('click', () => {
                const draftEdit = document.getElementById(editId);
                const approvedText = draftEdit.value.trim();
                if(!approvedText) return;
                
                document.getElementById(btnId).disabled = true;
                draftEdit.disabled = true;
                
                approveAndSpeakFunction(approvedText, cardElement, `draft-row-${btnId}`);
            });
            
            dialogueFeed.scrollTop = dialogueFeed.scrollHeight;
            
        } catch (error) {
            console.error(error);
            loadingRow.innerHTML = `<div class="row-label">ERROR</div><div class="row-content sys-msg" style="color:var(--danger)">${error.message}</div>`;
            statusText.innerText = "SYS_ERR: ANALYSIS FAILED";
            setStage(null);
            micBtn.style.pointerEvents = 'auto';
            micBtn.style.opacity = '1';
        }
    }

    /** PHASE 2: Approve, Translate, and Voice Generation */
    async function approveAndSpeakFunction(approvedText, cardElement, draftRowId) {
        statusText.innerText = "ENCODING PROTOCOL & GENERATING AUDIO_OUT...";
        statusText.style.color = "var(--accent)";
        setStage('speak');

        try {
            const response = await fetch('/api/approve_response', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ approved_english_text: approvedText })
            });
            if (!response.ok) throw new Error("API APPROVAL FAULT");
            const data = await response.json();
            
            // Lock UI Card state
            cardElement.classList.remove('pending');
            // Remove the editable textarea row
            document.getElementById(draftRowId).remove();
            
            // Insert final approved rows
            cardElement.innerHTML += `
                <div class="data-row">
                    <div class="row-label">AUTH_ACTION (EN)</div>
                    <div class="row-content">${data.approved_english_text}</div>
                </div>
                <div class="data-row">
                    <div class="row-label" style="color:var(--accent)">OUTPUT_STREAM</div>
                    <div class="row-content mono">${data.target_response}</div>
                </div>
            `;
            
            sessionHistory.push(`[STAFF_ACTION]: ${data.approved_english_text}`);
            sessionHistory.push(`[SYSTEM_TTS_OUT]: ${data.target_response}`);
            
            if (data.audio_url) {
                customAudio.src = data.audio_url + "?t=" + new Date().getTime();
                customAudio.play();
                
                customAudio.onplay = () => { statusText.innerText = "TRANSMITTING AUDIO..."; };
                customAudio.onended = () => {
                    statusText.innerText = "TRANSMISSION COMPLETE. SYSTEM READY.";
                    statusText.style.color = "var(--text-muted)";
                    setStage(null);
                    micBtn.style.pointerEvents = 'auto';
                    micBtn.style.opacity = '1';
                };
            }
        } catch (error) {
            console.error(error);
            cardElement.innerHTML += `<div class="data-row"><div class="row-label">ERROR</div><div class="row-content sys-msg" style="color:var(--danger)">${error.message}</div></div>`;
            statusText.innerText = "SYS_ERR: TRANSMISSION FAILED";
            setStage(null);
            micBtn.style.pointerEvents = 'auto';
            micBtn.style.opacity = '1';
        }
    }

    // End Session & Generate Log
    endSessionBtn.addEventListener('click', async () => {
        if(sessionHistory.length === 0) {
            alert("NO DATA IN SESSION CACHE TO AUDIT.");
            return;
        }
        
        summaryModal.classList.remove('hidden');
        summaryBody.innerHTML = `<p class="sys-msg" style="text-align:center;">CONTACTING ARCHIVE. GENERATING AUDIT LOG...</p>`;
        
        try {
            const response = await fetch('/api/end_session', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ history: sessionHistory.join("\n") })
            });
            const data = await response.json();
            
            let formatted = data.summary
                .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
                .replace(/\*(.*?)\*/g, '<em>$1</em>')
                .replace(/\n\n/g, '</p><p>')
                .replace(/\n/g, '<br/>');
                
            summaryBody.innerHTML = `<p>${formatted}</p>`;
            
            // Hard Flush Session
            sessionHistory = [];
            dialogueFeed.innerHTML = '';
            sopContent.innerHTML = '<p class="sys-msg">NO ACTIVE INTENT DETECTED.</p>';
            
        } catch (error) {
            summaryBody.innerHTML = `<p class="sys-msg" style="color:var(--danger)">ARCHIVE FAULT: ${error.message}</p>`;
        }
    });

    closeModalBtn.addEventListener('click', () => {
        summaryModal.classList.add('hidden');
    });
});
