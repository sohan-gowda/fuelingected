/**
 * FuelInjector.com - Voice Diagnostics Engine
 * Provides voice input and speech synthesis capabilities
 */

window.JBVoiceEngine = (function() {
    const config = window.JBAI_CONFIG.VOICE;
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    const SpeechSynthesis = window.speechSynthesis;

    let isListening = false;
    let isCompleteSpeech = true;
    let recognitionInstance = null;

    // Initialize speech recognition
    function initSpeechRecognition() {
        if (!SpeechRecognition) {
            console.warn('Speech Recognition not supported');
            return null;
        }

        const recognition = new SpeechRecognition();
        recognition.continuous = false;
        recognition.interimResults = true;
        recognition.language = config.LANGUAGE;

        recognition.onstart = () => {
            isListening = true;
            updateVoiceUI(true);
            console.log('Listening...');
        };

        recognition.onresult = (event) => {
            let interimTranscript = '';
            isCompleteSpeech = false;

            for (let i = event.resultIndex; i < event.results.length; i++) {
                const transcript = event.results[i][0].transcript;
                
                if (event.results[i].isFinal) {
                    // Final result
                    const message = transcript.trim();
                    if (message.length > 0) {
                        handleVoiceInput(message);
                        isCompleteSpeech = true;
                    }
                } else {
                    // Interim result
                    interimTranscript += transcript + ' ';
                }
            }

            // Show interim transcript
            if (interimTranscript) {
                updateInterimText(interimTranscript);
            }
        };

        recognition.onerror = (event) => {
            console.error('Speech recognition error:', event.error);
            updateVoiceUI(false);
            if (event.error !== 'no-speech') {
                window.JBUIController.showNotification('Voice input error: ' + event.error, 'warning');
            }
        };

        recognition.onend = () => {
            isListening = false;
            updateVoiceUI(false);
            console.log('Listening ended');
        };

        return recognition;
    }

    // Start listening
    function startListening() {
        if (!SpeechRecognition) {
            window.JBUIController.showNotification('Voice not supported on this device', 'warning');
            return;
        }

        if (!recognitionInstance) {
            recognitionInstance = initSpeechRecognition();
        }

        if (recognitionInstance && !isListening) {
            try {
                isCompleteSpeech = false;
                recognitionInstance.start();
            } catch (e) {
                console.error('Failed to start recognition:', e);
            }
        }
    }

    // Stop listening
    function stopListening() {
        if (recognitionInstance && isListening) {
            recognitionInstance.stop();
        }
    }

    // Handle voice input
    function handleVoiceInput(text) {
        console.log('Voice input:', text);
        
        // Add to message input
        const input = document.getElementById('message-input');
        if (input) {
            input.value = text;
            // Trigger send
            const sendBtn = document.getElementById('send-btn');
            if (sendBtn) {
                sendBtn.click();
            }
        }
    }

    // Speak response
    function speak(text, options = {}) {
        if (!SpeechSynthesis) {
            console.warn('Speech Synthesis not supported');
            return;
        }

        // Cancel ongoing speech
        SpeechSynthesis.cancel();

        const utterance = new SpeechSynthesisUtterance(text);
        utterance.lang = config.LANGUAGE;
        utterance.rate = options.rate || config.SPEECH_RATE;
        utterance.pitch = options.pitch || config.PITCH;
        utterance.volume = options.volume || config.VOLUME;

        utterance.onstart = () => {
            console.log('Speaking...');
        };

        utterance.onend = () => {
            console.log('Speech ended');
        };

        utterance.onerror = (event) => {
            console.error('Speech error:', event.error);
        };

        try {
            SpeechSynthesis.speak(utterance);
        } catch (e) {
            console.error('Failed to speak:', e);
        }
    }

    // Update voice UI
    function updateVoiceUI(isActive) {
        const btn = document.getElementById('voice-btn');
        if (!btn) return;

        if (isActive) {
            btn.classList.add('voice-recording');
            btn.style.color = '#ef4444';
        } else {
            btn.classList.remove('voice-recording');
            btn.style.color = '';
        }
    }

    // Update interim text display
    function updateInterimText(text) {
        const input = document.getElementById('message-input');
        if (input && !input.value) {
            input.value = text;
            input.style.opacity = '0.6';
        }
    }

    // Set up voice button
    function setupVoiceButton() {
        const btn = document.getElementById('voice-btn');
        if (!btn) return;

        btn.addEventListener('click', (e) => {
            e.preventDefault();
            if (isListening) {
                stopListening();
            } else {
                startListening();
            }
        });
    }

    // Initialize
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => {
            setupVoiceButton();
            if (window.JBAI_CONFIG.FEATURES.VOICE_ASSISTANT) {
                console.log('Voice engine ready');
            }
        });
    } else {
        setupVoiceButton();
    }

    return {
        startListening,
        stopListening,
        speak,
        isListening: () => isListening
    };
})();
