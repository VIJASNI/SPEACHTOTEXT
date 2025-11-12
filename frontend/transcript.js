// DOM Elements
const startBtn = document.getElementById('startBtn');
const stopBtn = document.getElementById('stopBtn');
const status = document.getElementById('status');
const transcript = document.getElementById('transcript');
const copyBtn = document.getElementById('copyBtn');
const clearBtn = document.getElementById('clearBtn');
const saveBtn = document.getElementById('saveBtn');
const exportBtn = document.getElementById('exportBtn');
const languageSelect = document.getElementById('languageSelect');
const canvas = document.getElementById('visualizer');
const canvasCtx = canvas.getContext('2d');
const localTableBody = document.getElementById('localTableBody');
const dbTableBody = document.getElementById('dbTableBody');
const clearLocalBtn = document.getElementById('clearLocalBtn');
const refreshDbBtn = document.getElementById('refreshDbBtn');
const saveModal = document.getElementById('saveModal');
const closeModal = document.querySelector('.close');
const transcriptText = document.getElementById('transcriptText');
const confirmSaveBtn = document.getElementById('confirmSaveBtn');
const tabs = document.querySelectorAll('.tab');
const tabContents = document.querySelectorAll('.tab-content');

// API Base URL - Update this with your Vercel URL
const API_BASE_URL = 'https://voice-to-text-be.vercel.app/api';

// Initialize variables
let recognition;
let isListening = false;
let audioContext;
let analyser;
let dataArray;
let bufferLength;
let animationId;

// Check browser support
window.SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;

if (!window.SpeechRecognition) {
    status.textContent = "Speech recognition not supported in this browser. Try Chrome or Edge.";
    startBtn.disabled = true;
} else {
    // Initialize speech recognition
    recognition = new SpeechRecognition();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = languageSelect.value;

    // Event handlers for speech recognition
    recognition.onstart = () => {
        isListening = true;
        status.textContent = "Listening... Speak now!";
        startBtn.disabled = true;
        stopBtn.disabled = false;
        startVisualizer();
    };

    recognition.onend = () => {
        isListening = false;
        status.textContent = "Stopped listening";
        startBtn.disabled = false;
        stopBtn.disabled = true;
        stopVisualizer();
    };

    recognition.onresult = (event) => {
        let interimTranscript = '';
        let finalTranscript = '';

        for (let i = event.resultIndex; i < event.results.length; i++) {
            const transcriptPart = event.results[i][0].transcript;
            if (event.results[i].isFinal) {
                finalTranscript += transcriptPart;
            } else {
                interimTranscript += transcriptPart;
            }
        }

        // Update the transcript
        if (finalTranscript) {
            transcript.innerHTML = finalTranscript + '<span class="highlight">' + interimTranscript + '</span>';
        } else {
            transcript.innerHTML = interimTranscript;
        }
        
        // Scroll to bottom
        transcript.parentElement.scrollTop = transcript.parentElement.scrollHeight;
    };

    recognition.onerror = (event) => {
        console.error('Speech recognition error', event.error);
        status.textContent = `Error: ${event.error}`;
        stopVisualizer();
    };
}

// Button event listeners
startBtn.addEventListener('click', () => {
    recognition.lang = languageSelect.value;
    recognition.start();
});

stopBtn.addEventListener('click', () => {
    recognition.stop();
});

copyBtn.addEventListener('click', () => {
    const textToCopy = transcript.textContent || transcript.innerText;
    navigator.clipboard.writeText(textToCopy)
        .then(() => {
            // Visual feedback
            const originalText = copyBtn.textContent;
            copyBtn.textContent = "Copied!";
            setTimeout(() => {
                copyBtn.textContent = originalText;
            }, 2000);
        })
        .catch(err => {
            console.error('Failed to copy text: ', err);
        });
});

clearBtn.addEventListener('click', () => {
    transcript.textContent = "";
});

saveBtn.addEventListener('click', () => {
    const textToSave = transcript.textContent || transcript.innerText;
    if (!textToSave.trim()) {
        alert("No text to save!");
        return;
    }
    
    // Save to local storage
    saveToLocalStorage(textToSave);
    
    // Show modal for database save
    transcriptText.value = textToSave;
    saveModal.style.display = 'flex';
});

exportBtn.addEventListener('click', () => {
    exportToExcel();
});

closeModal.addEventListener('click', () => {
    saveModal.style.display = 'none';
});

confirmSaveBtn.addEventListener('click', async () => {
    const title = document.getElementById('transcriptTitle').value || 'Untitled';
    const text = transcriptText.value;
    
    await saveToDatabase(title, text);
    saveModal.style.display = 'none';
});

// Tab functionality
tabs.forEach(tab => {
    tab.addEventListener('click', () => {
        const tabId = tab.getAttribute('data-tab');
        
        // Update active tab
        tabs.forEach(t => t.classList.remove('active'));
        tab.classList.add('active');
        
        // Show corresponding content
        tabContents.forEach(content => {
            content.classList.remove('active');
            if (content.id === `${tabId}-tab`) {
                content.classList.add('active');
            }
        });
        
        // If database tab is selected, refresh data
        if (tabId === 'database') {
            loadDatabaseData();
        }
    });
});

clearLocalBtn.addEventListener('click', () => {
    if (confirm("Are you sure you want to clear all local transcripts?")) {
        localStorage.removeItem('speechTranscripts');
        loadLocalStorageData();
    }
});

refreshDbBtn.addEventListener('click', () => {
    loadDatabaseData();
});

languageSelect.addEventListener('change', () => {
    if (recognition && isListening) {
        recognition.stop();
        recognition.lang = languageSelect.value;
        setTimeout(() => recognition.start(), 500);
    }
});

// Local Storage Functions
function saveToLocalStorage(text) {
    const transcripts = JSON.parse(localStorage.getItem('speechTranscripts')) || [];
    const newTranscript = {
        id: Date.now(),
        date: new Date().toLocaleString(),
        text: text,
        language: languageSelect.value
    };
    
    transcripts.unshift(newTranscript);
    localStorage.setItem('speechTranscripts', JSON.stringify(transcripts));
    
    loadLocalStorageData();
    
    // Show confirmation
    status.textContent = "Transcript saved to local storage!";
    setTimeout(() => {
        if (!isListening) status.textContent = "Ready";
    }, 3000);
}

function loadLocalStorageData() {
    const transcripts = JSON.parse(localStorage.getItem('speechTranscripts')) || [];
    localTableBody.innerHTML = '';
    
    if (transcripts.length === 0) {
        localTableBody.innerHTML = '<tr><td colspan="3" style="text-align: center;">No transcripts saved yet</td></tr>';
        return;
    }
    
    transcripts.forEach(transcript => {
        const row = document.createElement('tr');
        
        const dateCell = document.createElement('td');
        dateCell.textContent = transcript.date;
        
        const textCell = document.createElement('td');
        textCell.textContent = transcript.text.length > 50 
            ? transcript.text.substring(0, 50) + '...' 
            : transcript.text;
        
        const actionsCell = document.createElement('td');
        const deleteBtn = document.createElement('button');
        deleteBtn.textContent = 'Delete';
        deleteBtn.className = 'btn btn-danger';
        deleteBtn.style.padding = '5px 10px';
        deleteBtn.style.fontSize = '0.8rem';
        deleteBtn.addEventListener('click', () => {
            deleteLocalTranscript(transcript.id);
        });
        
        actionsCell.appendChild(deleteBtn);
        
        row.appendChild(dateCell);
        row.appendChild(textCell);
        row.appendChild(actionsCell);
        
        localTableBody.appendChild(row);
    });
}

function deleteLocalTranscript(id) {
    const transcripts = JSON.parse(localStorage.getItem('speechTranscripts')) || [];
    const updatedTranscripts = transcripts.filter(t => t.id !== id);
    localStorage.setItem('speechTranscripts', JSON.stringify(updatedTranscripts));
    loadLocalStorageData();
}

// Database Functions
async function saveToDatabase(title, text) {
    try {
        status.textContent = "Saving to database...";
        
        const response = await fetch(`${API_BASE_URL}/save-transcript`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                title: title,
                text: text,
                language: languageSelect.value
            })
        });
        
        const result = await response.json();
        
        if (result.success) {
            status.textContent = "✓ Transcript saved to database!";
            loadDatabaseData(); // Refresh the list
        } else {
            status.textContent = "✗ Error saving to database: " + result.error;
        }
    } catch (error) {
        console.error('Error:', error);
        status.textContent = "✗ Failed to connect to database";
    }
}

async function loadDatabaseData() {
    try {
        const response = await fetch(`${API_BASE_URL}/get-transcripts`);
        const result = await response.json();
        
        dbTableBody.innerHTML = '';
        
        if (!result.success || !result.transcripts.length) {
            dbTableBody.innerHTML = '<tr><td colspan="3" style="text-align: center;">No transcripts in database</td></tr>';
            return;
        }
        
        result.transcripts.forEach(transcript => {
            const row = document.createElement('tr');
            
            const dateCell = document.createElement('td');
            dateCell.textContent = new Date(transcript.date).toLocaleString();
            
            const textCell = document.createElement('td');
            textCell.textContent = transcript.text.length > 50 
                ? transcript.text.substring(0, 50) + '...' 
                : transcript.text;
            
            const langCell = document.createElement('td');
            langCell.textContent = transcript.language;
            
            row.appendChild(dateCell);
            row.appendChild(textCell);
            row.appendChild(langCell);
            
            dbTableBody.appendChild(row);
        });
    } catch (error) {
        console.error('Error loading database data:', error);
        dbTableBody.innerHTML = '<tr><td colspan="3" style="text-align: center;">Error loading database</td></tr>';
    }
}

// Excel Export Function
function exportToExcel() {
    const transcripts = JSON.parse(localStorage.getItem('speechTranscripts')) || [];
    
    if (transcripts.length === 0) {
        alert("No transcripts to export!");
        return;
    }
    
    // Create CSV content
    let csvContent = "Date,Transcript,Language\n";
    
    transcripts.forEach(transcript => {
        const date = transcript.date;
        const text = `"${transcript.text.replace(/"/g, '""')}"`;
        const language = transcript.language;
        
        csvContent += `${date},${text},${language}\n`;
    });
    
    // Create and download file
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `speech-transcripts-${new Date().toISOString().slice(0, 10)}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    
    status.textContent = "Transcripts exported to CSV!";
    setTimeout(() => {
        if (!isListening) status.textContent = "Ready";
    }, 3000);
}

// Audio visualizer functions
function startVisualizer() {
    // Create audio context
    audioContext = new (window.AudioContext || window.webkitAudioContext)();
    analyser = audioContext.createAnalyser();
    analyser.fftSize = 256;
    bufferLength = analyser.frequencyBinCount;
    dataArray = new Uint8Array(bufferLength);

    // Get microphone input
    navigator.mediaDevices.getUserMedia({ audio: true, video: false })
        .then(stream => {
            const source = audioContext.createMediaStreamSource(stream);
            source.connect(analyser);
            drawVisualizer();
        })
        .catch(err => {
            console.error('Error accessing microphone:', err);
            status.textContent = "Microphone access denied. Please allow microphone access.";
        });
}

function stopVisualizer() {
    if (animationId) {
        cancelAnimationFrame(animationId);
        animationId = null;
    }
    if (audioContext) {
        audioContext.close();
        audioContext = null;
    }
    
    // Clear canvas
    canvasCtx.clearRect(0, 0, canvas.width, canvas.height);
}

function drawVisualizer() {
    if (!analyser) return;
    
    animationId = requestAnimationFrame(drawVisualizer);
    analyser.getByteFrequencyData(dataArray);

    canvasCtx.fillStyle = '#f8f9fa';
    canvasCtx.fillRect(0, 0, canvas.width, canvas.height);

    const barWidth = (canvas.width / bufferLength) * 2.5;
    let barHeight;
    let x = 0;

    for (let i = 0; i < bufferLength; i++) {
        barHeight = dataArray[i] / 2;

        const gradient = canvasCtx.createLinearGradient(0, 0, 0, canvas.height);
        gradient.addColorStop(0, '#4a00e0');
        gradient.addColorStop(1, '#8e2de2');

        canvasCtx.fillStyle = gradient;
        canvasCtx.fillRect(x, canvas.height - barHeight, barWidth, barHeight);

        x += barWidth + 1;
    }
}

// Initialize canvas size
function resizeCanvas() {
    canvas.width = canvas.offsetWidth;
    canvas.height = canvas.offsetHeight;
}

// Initialize the application
function init() {
    resizeCanvas();
    loadLocalStorageData();
    loadDatabaseData();
    
    window.addEventListener('resize', resizeCanvas);
}

// Start the application
init();