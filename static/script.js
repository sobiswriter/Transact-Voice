// TransactVoice 2.0 Dashboard Controller
document.addEventListener('DOMContentLoaded', () => {

    // --- VIEW MANAGEMENT ---
    const navLinks = document.querySelectorAll('.nav-links li');
    const toolViews = document.querySelectorAll('.tool-view');
    const viewTitle = document.getElementById('current-view-title');

    function switchView(targetId) {
        console.log("[SWITCHING VIEW TO]:", targetId);
        toolViews.forEach(v => {
            v.classList.add('hidden');
            v.classList.remove('active');
        });
        
        const targetView = document.getElementById(targetId);
        if (targetView) {
            targetView.classList.remove('hidden');
            targetView.classList.add('active');
        } else {
            console.error("[VIEW_MANAGER] targetView not found:", targetId);
        }

        navLinks.forEach(l => l.classList.remove('active'));
        const activeLink = document.querySelector(`.nav-links li[data-target="${targetId}"]`);
        if (activeLink) activeLink.classList.add('active');

        // Update header title
        const titles = {
            'view-home': 'Command Center',
            'view-banking': 'Banking Assistant // Authority Review',
            'view-translator': 'Instant Translator',
            'view-broadcast': 'Broadcast TTS',
            'view-document': 'Document Assistant'
        };
        viewTitle.innerText = titles[targetId] || 'TransactVoice';
        
        // Refresh stats if home
        if (targetId === 'view-home') updateStatsUI();
    }

    navLinks.forEach(link => {
        link.addEventListener('click', () => {
            switchView(link.getAttribute('data-target'));
        });
    });


    // --- HOME COMMAND CENTER LOGIC ---
    const STAT_KEYS = {
        totalQueries: 'tv_stat_queries',
        totalTranslations: 'tv_stat_translations',
        totalBroadcasts: 'tv_stat_broadcasts',
        totalDocuments: 'tv_stat_documents',
        logs: 'tv_system_logs'
    };

    // Live Activity Terminal
    const liveLogContainer = document.getElementById('live-activity-log');
    
    function addLiveEntry(tool, msg) {
        if (!liveLogContainer) return;
        const entry = document.createElement('div');
        entry.className = 'log-entry';
        const now = new Date();
        const timeStr = `${now.getHours().toString().padStart(2,'0')}:${now.getMinutes().toString().padStart(2,'0')}:${now.getSeconds().toString().padStart(2,'0')}`;
        entry.innerHTML = `<span class="time">${timeStr}</span> <span class="tool">${tool}</span> <span class="msg">${msg}</span>`;
        
        // Add to top of terminal
        if (liveLogContainer.firstChild) {
            liveLogContainer.insertBefore(entry, liveLogContainer.firstChild);
        } else {
            liveLogContainer.appendChild(entry);
        }

        // Limit terminal to 20 visible entries
        while (liveLogContainer.children.length > 20) {
            liveLogContainer.removeChild(liveLogContainer.lastChild);
        }
    }

    function saveLog(tool, content) {
        const logs = JSON.parse(localStorage.getItem(STAT_KEYS.logs) || '[]');
        const entry = {
            tool: tool,
            content: content,
            time: new Date().toLocaleTimeString()
        };
        logs.unshift(entry);
        localStorage.setItem(STAT_KEYS.logs, JSON.stringify(logs.slice(0, 100)));
        addLiveEntry(tool, content.substring(0, 60) + (content.length > 60 ? '...' : ''));
    }

    function incrementStat(key, toolName, logContent) {
        const val = parseInt(localStorage.getItem(key) || '0');
        localStorage.setItem(key, (val + 1).toString());
        if (toolName && logContent) saveLog(toolName, logContent);
        updateStatsUI();
    }

    function updateStatsUI() {
        document.getElementById('stat-total-queries').innerText = localStorage.getItem(STAT_KEYS.totalQueries) || '0';
        document.getElementById('stat-total-translations').innerText = localStorage.getItem(STAT_KEYS.totalTranslations) || '0';
        document.getElementById('stat-total-broadcasts').innerText = localStorage.getItem(STAT_KEYS.totalBroadcasts) || '0';
        document.getElementById('stat-total-documents').innerText = localStorage.getItem(STAT_KEYS.totalDocuments) || '0';
    }

    // System Health Emulation
    function updateSystemHealth() {
        const latencyEl = document.getElementById('health-latency');
        const uptimeEl = document.getElementById('health-uptime');
        
        // Random latency 200-450ms for that "live" feel
        if (latencyEl) {
            const lat = Math.floor(Math.random() * (450 - 200) + 200);
            latencyEl.innerText = `${lat} ms`;
            latencyEl.style.color = lat > 400 ? 'var(--warning)' : 'var(--accent)';
        }

        // Simple uptime calc
        if (uptimeEl) {
            const start = window.tv_startTime || Date.now();
            window.tv_startTime = start;
            const diff = Math.floor((Date.now() - start) / 1000);
            const h = Math.floor(diff / 3600).toString().padStart(2,'0');
            const m = Math.floor((diff % 3600) / 60).toString().padStart(2,'0');
            const s = (diff % 60).toString().padStart(2,'0');
            uptimeEl.innerText = `${h}:${m}:${s}`;
        }
    }
    setInterval(updateSystemHealth, 3000);
    updateSystemHealth();

    // Interactive Stats History
    const historyPanel = document.getElementById('home-history-panel');
    const historyList = document.getElementById('history-list');
    const historyTitle = document.getElementById('history-title');
    const statCards = document.querySelectorAll('.stat-card');

    statCards.forEach(card => {
        card.addEventListener('click', () => {
            const type = card.getAttribute('data-history');
            
            // Highlight active card
            statCards.forEach(c => c.classList.remove('active-stat'));
            card.classList.add('active-stat');

            const allLogs = JSON.parse(localStorage.getItem(STAT_KEYS.logs) || '[]');
            const filtered = allLogs.filter(l => {
                if(type === 'queries') return l.tool === 'BANKING';
                if(type === 'translations') return l.tool === 'TRANSLATOR';
                if(type === 'broadcasts') return l.tool === 'BROADCAST';
                if(type === 'documents') return l.tool === 'DOCUMENT';
                return false;
            });

            historyTitle.innerText = `SYSTEM_LOG // ${type.toUpperCase()}`;
            historyList.innerHTML = filtered.length ? filtered.map(l => `
                <div class="history-item">
                    <span class="msg">${l.content}</span>
                    <span class="time" style="color:var(--accent); font-size:0.75rem; min-width:80px; text-align:right;">${l.time}</span>
                </div>
            `).join('') : '<p class="sys-msg">No historical data available for this node.</p>';
            
            historyPanel.classList.remove('hidden');
            historyPanel.scrollIntoView({ behavior: 'smooth' });
        });
    });

    document.getElementById('close-history-btn').addEventListener('click', () => {
        historyPanel.classList.add('hidden');
        statCards.forEach(c => c.classList.remove('active-stat'));
    });


    // --- BANKING ASSISTANT LOGIC ---
    const micBtn = document.getElementById('mic-btn');
    const statusText = document.getElementById('status-text');
    const endSessionBtn = document.getElementById('end-session-btn');
    const dialogueFeed = document.getElementById('dialogue-feed');
    const sopContent = document.getElementById('sop-content');
    const summaryModal = document.getElementById('summary-modal');
    const summaryBody = document.getElementById('summary-body');
    const closeModalBtn = document.getElementById('close-modal-btn');
    const customAudio = document.getElementById('tts-audio');
    
    let sessionHistory = [];
    const stages = {
        listen: document.getElementById('stage-listen'),
        draft: document.getElementById('stage-draft'),
        review: document.getElementById('stage-review'),
        speak: document.getElementById('stage-speak')
    };

    function setStage(stageName) {
        Object.values(stages).forEach(s => { if(s) s.classList.remove('active', 'review-stage'); });
        if (stageName && stages[stageName]) {
            stages[stageName].classList.add('active');
            if(stageName === 'review') stages[stageName].classList.add('review-stage');
        }
    }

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
        };

        recognition.onerror = function(event) {
            isRecording = false;
            micBtn.classList.remove('recording');
            micBtn.querySelector('span').innerText = "MIC_STANDBY";
            statusText.innerText = "SYS_ERR: " + (event.error || "UNKNOWN").toUpperCase();
            setStage(null);
        };

        recognition.onend = function() {
            isRecording = false;
            micBtn.classList.remove('recording');
            micBtn.querySelector('span').innerText = "MIC_STANDBY";
            
            const txt = activeTranscriptNode ? activeTranscriptNode.innerText : "";
            if (txt && txt !== '...') {
                sessionHistory.push(`[CUSTOMER]: ${txt}`);
                fetchDraftPhase(txt, activeCard);
            } else {
                statusText.innerText = "SYSTEM READY. AWAITING AUDIO STREAM.";
                setStage(null);
                if(activeCard) activeCard.remove();
            }
        };
    }

    if (micBtn) {
        micBtn.addEventListener('click', () => {
            if (!SpeechRecognition) return;
            if (isRecording) {
                recognition.stop();
            } else {
                if(!customAudio.paused) { customAudio.pause(); customAudio.currentTime = 0; }
                recognition.start();
            }
        });
    }

    async function fetchDraftPhase(transcript, cardElement) {
        statusText.innerText = "ANALYZING INTENT & DRAFTING RESPONSE...";
        setStage('draft');
        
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
            const data = await response.json();
            loadingRow.remove();
            sessionHistory.push(`[SYSTEM_TRANSLATION]: ${data.english_input}`);

            const editId = 'edit-' + Date.now();
            const btnId = 'btn-' + Date.now();
            cardElement.classList.add('pending');
            
            cardElement.innerHTML += `
                <div class="data-row">
                    <div class="row-label">INPUT (EN)</div>
                    <div class="row-content">${data.english_input} <span style="color:var(--accent); font-size:0.7rem;"> [INTENT: ${data.intent_key.toUpperCase()}]</span></div>
                </div>
                <div class="data-row" id="draft-row-${btnId}">
                    <div class="row-label" style="color:var(--warning)">ACTION REQ</div>
                    <div class="editor-wrapper">
                        <textarea id="${editId}" class="tactical-textarea" style="min-height:70px">${data.english_draft}</textarea>
                        <div class="action-row" style="display:flex; justify-content:flex-end">
                            <button id="${btnId}" class="tactical-btn" style="color:var(--warning); border-color:var(--warning);">AUTHORIZE OVERRIDE</button>
                        </div>
                    </div>
                </div>
            `;
            
            sopContent.innerHTML = `
                <div class="sop-title">${data.sop_title.toUpperCase()}</div>
                ${data.sop_steps.map(step => `<div class="sop-step">${step}</div>`).join('')}
            `;
            
            statusText.innerText = "AWAITING AUTHORITY REVIEW...";
            statusText.style.color = "var(--warning)";
            setStage('review');
            
            document.getElementById(btnId).addEventListener('click', () => {
                const approvedText = document.getElementById(editId).value.trim();
                approveAndSpeakFunction(approvedText, cardElement, `draft-row-${btnId}`);
            });
            dialogueFeed.scrollTop = dialogueFeed.scrollHeight;
        } catch (error) {
            statusText.innerText = "SYS_ERR: ANALYSIS FAILED";
            setStage(null);
        }
    }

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
            const data = await response.json();
            
            cardElement.classList.remove('pending');
            document.getElementById(draftRowId).remove();
            
            cardElement.innerHTML += `
                <div class="data-row">
                    <div class="row-label">AUTH_ACTION</div>
                    <div class="row-content">${data.approved_english_text}</div>
                </div>
                <div class="data-row">
                    <div class="row-label" style="color:var(--accent)">OUTPUT</div>
                    <div class="row-content mono">${data.target_response}</div>
                </div>
            `;
            
            sessionHistory.push(`[STAFF_ACTION]: ${data.approved_english_text}`);
            sessionHistory.push(`[SYSTEM_TTS_OUT]: ${data.target_response}`);
            incrementStat(STAT_KEYS.totalQueries, 'BANKING', data.approved_english_text);

            if (data.audio_url) {
                customAudio.src = data.audio_url + "?t=" + new Date().getTime();
                customAudio.play();
                customAudio.onended = () => {
                    statusText.innerText = "TRANSMISSION COMPLETE. SYSTEM READY.";
                    statusText.style.color = "var(--text-muted)";
                    setStage(null);
                };
            }
        } catch (error) {
            statusText.innerText = "SYS_ERR: TRANSMISSION FAILED";
            setStage(null);
        }
    }

    if (endSessionBtn) {
        endSessionBtn.addEventListener('click', async () => {
            if(sessionHistory.length === 0) return alert("NO DATA TO AUDIT.");
            summaryModal.classList.remove('hidden');
            summaryBody.innerHTML = `<p class="sys-msg" style="text-align:center;">GENERATING AUDIT LOG...</p>`;
            try {
                const response = await fetch('/api/end_session', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ history: sessionHistory.join("\n") })
                });
                const data = await response.json();
                summaryBody.innerHTML = `<p>${data.summary.replace(/\n\n/g, '</p><p>').replace(/\n/g, '<br/>')}</p>`;
                sessionHistory = [];
                dialogueFeed.innerHTML = '';
                sopContent.innerHTML = '<p class="sys-msg">NO ACTIVE INTENT DETECTED.</p>';
            } catch (error) {
                summaryBody.innerHTML = `<p class="sys-msg">ARCHIVE FAULT.</p>`;
            }
        });
    }

    if (closeModalBtn) closeModalBtn.addEventListener('click', () => summaryModal.classList.add('hidden'));


    // --- INSTANT TRANSLATOR LOGIC ---
    const transInput = document.getElementById('trans-input');
    const transOutput = document.getElementById('trans-output');
    const transBtn = document.getElementById('trans-btn');
    const transSource = document.getElementById('trans-source-lang');
    const transTarget = document.getElementById('trans-target-lang');

    if (transBtn) {
        transBtn.addEventListener('click', async () => {
            const text = transInput.value.trim();
            if(!text) return;
            transBtn.innerText = "TRANSLATING...";
            transBtn.disabled = true;
            try {
                const response = await fetch('/api/translate_instant', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ 
                        text: text, 
                        source_lang: transSource.value, 
                        target_lang: transTarget.value 
                    })
                });
                const data = await response.json();
                transOutput.value = data.translated_text || "Translation failed.";
                incrementStat(STAT_KEYS.totalTranslations, 'TRANSLATOR', text);
            } catch (error) {
                transOutput.value = "ERROR: Could not reach translation engine.";
            }
            transBtn.innerText = "TRANSLATE";
            transBtn.disabled = false;
        });
    }


    // --- BROADCAST TTS LOGIC ---
    const ttsInput = document.getElementById('tts-input');
    const ttsBtn = document.getElementById('tts-btn');
    const ttsLang = document.getElementById('tts-lang');
    const broadcastAudio = document.getElementById('broadcast-audio');

    if (ttsBtn) {
        ttsBtn.addEventListener('click', async () => {
            const text = ttsInput.value.trim();
            if(!text) return;
            ttsBtn.innerText = "GENERATING AUDIO...";
            ttsBtn.disabled = true;
            try {
                const response = await fetch('/api/generate_tts', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ text: text, lang: ttsLang.value })
                });
                const data = await response.json();
                if (data.audio_url) {
                    broadcastAudio.src = data.audio_url + "?t=" + new Date().getTime();
                    broadcastAudio.play();
                    incrementStat(STAT_KEYS.totalBroadcasts, 'BROADCAST', text);
                }
            } catch (error) {
                alert("TTS Engine Error.");
            }
            ttsBtn.innerText = "BROADCAST ANNOUNCEMENT";
            ttsBtn.disabled = false;
        });
    }


    // --- DOCUMENT ASSISTANT LOGIC ---
    const docInput = document.getElementById('doc-input');
    const docOutput = document.getElementById('doc-output');
    const docBtn = document.getElementById('doc-btn');
    const docInstruction = document.getElementById('doc-instruction');
    const docUploadBtn = document.getElementById('doc-upload-btn');
    const docFileInput = document.getElementById('doc-file-input');
    const pdfPreviewContainer = document.getElementById('pdf-preview-container');
    const pdfViewer = document.getElementById('pdf-viewer');

    if (docUploadBtn && docFileInput) {
        docUploadBtn.addEventListener('click', () => docFileInput.click());
        docFileInput.addEventListener('change', async (e) => {
            const file = e.target.files[0];
            if (!file) return;
            
            // PDF Preview Logic
            if (file.type === 'application/pdf') {
                const blobUrl = URL.createObjectURL(file);
                pdfViewer.src = blobUrl;
                pdfPreviewContainer.classList.remove('hidden');
                docInput.classList.add('hidden');
            } else {
                pdfPreviewContainer.classList.add('hidden');
                docInput.classList.remove('hidden');
            }

            docOutput.value = `FILE_DETECTED: ${file.name}\nUPLOADING & EXTRACTING... PLEASE WAIT.`;
            docUploadBtn.innerText = "PROCESSING...";
            docUploadBtn.disabled = true;

            const formData = new FormData();
            formData.append('file', file);

            try {
                const response = await fetch('/api/extract_text', {
                    method: 'POST',
                    body: formData
                });
                const data = await response.json();
                if (data.error) {
                    docOutput.value = `ERROR: ${data.error}`;
                } else {
                    docInput.value = data.extracted_text || "";
                    docOutput.value = "PROTOCOL_LOCK: READY FOR ANALYSIS.";
                    incrementStat(STAT_KEYS.totalDocuments, 'DOC_FILE', file.name);
                }
            } catch (err) {
                docOutput.value = "INTERNAL_SYS_FAULT: Boundary connection lost.";
            }
            docUploadBtn.innerText = "UPLOAD_FILE [.PDF/.TXT]";
            docUploadBtn.disabled = false;
            docFileInput.value = ""; // Reset
        });
    }

    if (docBtn) {
        docBtn.addEventListener('click', async () => {
            const text = docInput.value.trim();
            if(!text) return;
            docBtn.innerText = "ANALYZING...";
            docBtn.disabled = true;
            try {
                const response = await fetch('/api/document_assistant', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ 
                        text: text, 
                        instruction: docInstruction.value 
                    })
                });
                const data = await response.json();
                docOutput.value = data.analysis || "Analysis failed.";
                incrementStat(STAT_KEYS.totalDocuments, 'DOCUMENT', text);
            } catch (error) {
                docOutput.value = "ERROR: Document engine offline.";
            }
            docBtn.innerText = "ANALYZE DOCUMENT";
            docBtn.disabled = false;
        });
    }

    // Initial Stats Load & View Setup
    updateStatsUI();
    switchView('view-home');
});
