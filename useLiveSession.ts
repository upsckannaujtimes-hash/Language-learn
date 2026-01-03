import { useState, useRef, useCallback, useEffect } from 'react';
import { GoogleGenAI, LiveServerMessage, Modality } from '@google/genai';
import { SessionConfig, Message } from '../types';
import { createPcmBlob, base64ToUint8Array, decodeAudioData } from '../utils/audioUtils';

export const useLiveSession = (config: SessionConfig | null) => {
  const [isConnected, setIsConnected] = useState(false);
  const [isError, setIsError] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [volume, setVolume] = useState(0); // For visualizer

  // Audio Contexts and Nodes
  const inputAudioContextRef = useRef<AudioContext | null>(null);
  const outputAudioContextRef = useRef<AudioContext | null>(null);
  const inputNodeRef = useRef<GainNode | null>(null);
  const outputNodeRef = useRef<GainNode | null>(null);
  const scriptProcessorRef = useRef<ScriptProcessorNode | null>(null);
  const sourceNodeRef = useRef<MediaStreamAudioSourceNode | null>(null);
  
  // Audio Playback State
  const nextStartTimeRef = useRef<number>(0);
  const scheduledSourcesRef = useRef<Set<AudioBufferSourceNode>>(new Set());
  
  // Session State
  const sessionPromiseRef = useRef<Promise<any> | null>(null);
  const activeSessionRef = useRef<any>(null); // To hold the resolved session for cleanup

  // Transcription Buffers
  const currentInputTranscriptionRef = useRef('');
  const currentOutputTranscriptionRef = useRef('');

  const disconnect = useCallback(async () => {
    console.log("Disconnecting session...");
    
    // 1. Close session
    if (activeSessionRef.current) {
      try {
        activeSessionRef.current.close();
      } catch (e) {
        console.error("Error closing session:", e);
      }
      activeSessionRef.current = null;
    }
    sessionPromiseRef.current = null;

    // 2. Stop all audio sources
    scheduledSourcesRef.current.forEach(source => {
      try {
        source.stop();
      } catch (e) { /* ignore */ }
    });
    scheduledSourcesRef.current.clear();

    // 3. Disconnect audio nodes
    if (scriptProcessorRef.current) {
        scriptProcessorRef.current.disconnect();
        scriptProcessorRef.current = null;
    }
    if (sourceNodeRef.current) {
        sourceNodeRef.current.disconnect();
        sourceNodeRef.current = null;
    }

    // 4. Close Audio Contexts
    if (inputAudioContextRef.current) {
      await inputAudioContextRef.current.close();
      inputAudioContextRef.current = null;
    }
    if (outputAudioContextRef.current) {
      await outputAudioContextRef.current.close();
      outputAudioContextRef.current = null;
    }

    setIsConnected(false);
    setVolume(0);
    nextStartTimeRef.current = 0;
  }, []);

  const connect = useCallback(async () => {
    if (!config || !process.env.API_KEY) return;
    
    try {
      setIsError(false);
      
      // Initialize Audio Contexts
      const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
      inputAudioContextRef.current = new AudioContextClass({ sampleRate: 16000 });
      outputAudioContextRef.current = new AudioContextClass({ sampleRate: 24000 });

      // Setup Input Chain
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const inputCtx = inputAudioContextRef.current;
      sourceNodeRef.current = inputCtx.createMediaStreamSource(stream);
      scriptProcessorRef.current = inputCtx.createScriptProcessor(4096, 1, 1);
      
      // Setup Output Chain
      const outputCtx = outputAudioContextRef.current;
      outputNodeRef.current = outputCtx.createGain();
      outputNodeRef.current.connect(outputCtx.destination);

      // Initialize Gemini Client
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      
      const systemInstruction = `
        You are a friendly and patient language tutor.
        Target Language: ${config.language}.
        User Level: ${config.proficiency}.
        
        Your goal is to have a natural conversation in ${config.language}.
        If the user is a beginner, use simple words and speak clearly.
        If they make a mistake, gently correct them, but keep the flow going.
        Occasionally ask them to repeat or explain if their pronunciation is unclear.
        Keep your responses concise (under 2-3 sentences) to encourage back-and-forth dialogue.
      `;

      // Connect to Live API
      sessionPromiseRef.current = ai.live.connect({
        model: 'gemini-2.5-flash-native-audio-preview-09-2025',
        config: {
          responseModalities: [Modality.AUDIO],
          speechConfig: {
            voiceConfig: { prebuiltVoiceConfig: { voiceName: config.voiceName } },
          },
          systemInstruction: systemInstruction,
          inputAudioTranscription: { model: "gemini-2.5-flash-latest" }, // Enable input transcription
          outputAudioTranscription: { model: "gemini-2.5-flash-latest" }, // Enable output transcription
        },
        callbacks: {
          onopen: () => {
            console.log("Session opened");
            setIsConnected(true);
            
            // Start processing audio from mic
            if (scriptProcessorRef.current && sourceNodeRef.current && inputAudioContextRef.current) {
                 scriptProcessorRef.current.onaudioprocess = (audioProcessingEvent) => {
                    const inputData = audioProcessingEvent.inputBuffer.getChannelData(0);
                    
                    // Calculate volume for visualizer
                    let sum = 0;
                    for(let i=0; i<inputData.length; i++) sum += inputData[i] * inputData[i];
                    const rms = Math.sqrt(sum / inputData.length);
                    setVolume(Math.min(rms * 5, 1)); // Amplify a bit for visual

                    const pcmBlob = createPcmBlob(inputData);
                    
                    // Send to model
                    if (sessionPromiseRef.current) {
                        sessionPromiseRef.current.then((session) => {
                            session.sendRealtimeInput({ media: pcmBlob });
                        });
                    }
                 };
                 
                 sourceNodeRef.current.connect(scriptProcessorRef.current);
                 scriptProcessorRef.current.connect(inputAudioContextRef.current.destination);
            }
          },
          onmessage: async (message: LiveServerMessage) => {
            // Handle Transcription
            if (message.serverContent?.outputTranscription) {
               currentOutputTranscriptionRef.current += message.serverContent.outputTranscription.text;
               // Live update of model message
               setMessages(prev => {
                  const last = prev[prev.length - 1];
                  if (last && last.role === 'model' && last.isPartial) {
                      return [...prev.slice(0, -1), { ...last, text: currentOutputTranscriptionRef.current }];
                  } else {
                      return [...prev, { 
                          id: Date.now().toString(), 
                          role: 'model', 
                          text: currentOutputTranscriptionRef.current, 
                          timestamp: new Date(), 
                          isPartial: true 
                      }];
                  }
               });
            }
            
            if (message.serverContent?.inputTranscription) {
                currentInputTranscriptionRef.current += message.serverContent.inputTranscription.text;
                // Live update of user message - usually we wait for turnComplete for user, but can show partial
            }

            if (message.serverContent?.turnComplete) {
                // Finalize messages
                if (currentInputTranscriptionRef.current.trim()) {
                   setMessages(prev => {
                       // Check if we already have this user message (unlikely in this flow, but good safety)
                       // Ideally, we just push the final user text now.
                       return [...prev, {
                           id: `user-${Date.now()}`,
                           role: 'user',
                           text: currentInputTranscriptionRef.current,
                           timestamp: new Date(),
                           isPartial: false
                       }];
                   });
                   currentInputTranscriptionRef.current = '';
                }
                
                if (currentOutputTranscriptionRef.current.trim()) {
                    setMessages(prev => {
                        const last = prev[prev.length - 1];
                        if (last && last.role === 'model' && last.isPartial) {
                            return [...prev.slice(0, -1), { ...last, text: currentOutputTranscriptionRef.current, isPartial: false }];
                        }
                        return prev; 
                    });
                    currentOutputTranscriptionRef.current = '';
                }
            }


            // Handle Audio Output
            const base64Audio = message.serverContent?.modelTurn?.parts?.[0]?.inlineData?.data;
            if (base64Audio && outputAudioContextRef.current && outputNodeRef.current) {
                const ctx = outputAudioContextRef.current;
                
                // Ensure timing is correct
                nextStartTimeRef.current = Math.max(nextStartTimeRef.current, ctx.currentTime);
                
                try {
                    const audioBuffer = await decodeAudioData(
                        base64ToUint8Array(base64Audio),
                        ctx,
                        24000,
                        1
                    );
                    
                    const source = ctx.createBufferSource();
                    source.buffer = audioBuffer;
                    source.connect(outputNodeRef.current);
                    
                    source.addEventListener('ended', () => {
                        scheduledSourcesRef.current.delete(source);
                    });
                    
                    source.start(nextStartTimeRef.current);
                    nextStartTimeRef.current += audioBuffer.duration;
                    scheduledSourcesRef.current.add(source);
                } catch (err) {
                    console.error("Error decoding audio", err);
                }
            }
            
            // Handle Interruption
            if (message.serverContent?.interrupted) {
                console.log("Interrupted!");
                scheduledSourcesRef.current.forEach(s => s.stop());
                scheduledSourcesRef.current.clear();
                nextStartTimeRef.current = 0;
                currentOutputTranscriptionRef.current = ''; 
                // Mark current model message as interrupted/done
                 setMessages(prev => {
                    const last = prev[prev.length - 1];
                    if (last && last.role === 'model' && last.isPartial) {
                        return [...prev.slice(0, -1), { ...last, isPartial: false, text: last.text + " (interrupted)" }];
                    }
                    return prev;
                });
            }
          },
          onclose: () => {
            console.log("Session closed");
            setIsConnected(false);
          },
          onerror: (err) => {
            console.error("Session error:", err);
            setIsError(true);
            setIsConnected(false);
          }
        }
      });
      
      // Store the active session object once the promise resolves
      sessionPromiseRef.current.then(session => {
          activeSessionRef.current = session;
      });

    } catch (error) {
      console.error("Connection failed", error);
      setIsError(true);
    }
  }, [config]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      disconnect();
    };
  }, [disconnect]);

  return {
    connect,
    disconnect,
    isConnected,
    isError,
    messages,
    volume
  };
};