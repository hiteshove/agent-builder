import React, { useState, useEffect, useRef } from 'react';
import { Agent } from '@/types/api';
import { Mic, PhoneOff, Video, Phone, Volume2, MicOff } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { toast } from 'sonner';

interface VoiceAgentViewProps {
    agent: Agent;
}

export const VoiceAgentView: React.FC<VoiceAgentViewProps> = ({ agent }) => {
    const [isActive, setIsActive] = useState(false);
    const [status, setStatus] = useState<'idle' | 'listening' | 'processing' | 'speaking'>('idle');
    const [duration, setDuration] = useState(0);
    const recognitionRef = useRef<any>(null);

    useEffect(() => {
        let interval: NodeJS.Timeout;
        if (isActive) {
            interval = setInterval(() => setDuration(d => d + 1), 1000);
            startListening();
        } else {
            setDuration(0);
            setStatus('idle');
            stopListening();
            window.speechSynthesis.cancel();
        }
        return () => {
            clearInterval(interval);
            stopListening();
            window.speechSynthesis.cancel();
        };
    }, [isActive]);

    const startListening = () => {
        if (typeof window !== 'undefined' && 'webkitSpeechRecognition' in window) {
            if (recognitionRef.current) return;

            // @ts-ignore
            const recognition = new window.webkitSpeechRecognition();
            recognition.continuous = true;
            recognition.interimResults = false;
            recognition.lang = 'en-US';

            recognition.onstart = () => {
                setStatus('listening');
            };

            recognition.onresult = (event: any) => {
                const transcript = event.results[event.results.length - 1][0].transcript;
                if (transcript.trim()) {
                    handleUserSpeech(transcript);
                }
            };

            recognition.onerror = (e: any) => {
                console.error(e);
                // Don't stop on minor errors, just log
            };

            recognitionRef.current = recognition;
            try {
                recognition.start();
            } catch (e) { console.error(e); }
        } else {
            toast.error("Speech Recognition not supported");
        }
    };

    const stopListening = () => {
        if (recognitionRef.current) {
            try {
                recognitionRef.current.stop();
            } catch (e) { }
            recognitionRef.current = null;
        }
    };

    const handleUserSpeech = (text: string) => {
        // User finished speaking
        setStatus('processing');
        stopListening(); // Stop input while agent thinks

        // Artificial delay for "Processing"
        setTimeout(() => {
            speakResponse(`I heard you say: ${text}. How else can I help?`);
        }, 1500);
    };

    const speakResponse = (text: string) => {
        setStatus('speaking');
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.rate = 1;
        utterance.pitch = 1;

        utterance.onend = () => {
            setStatus('listening');
            startListening(); // Resume listening after speaking
        };

        window.speechSynthesis.speak(utterance);
    };

    const formatDuration = (secs: number) => {
        const mins = Math.floor(secs / 60);
        const s = secs % 60;
        return `${mins}:${s.toString().padStart(2, '0')}`;
    };

    return (
        <div className="flex flex-col items-center justify-center h-full bg-[var(--bg-secondary)] p-8">
            <div className="bg-[var(--bg-card)] rounded-[40px] p-12 shadow-2xl border border-[var(--border-primary)] w-full max-w-md flex flex-col items-center text-center relative overflow-hidden">

                {/* Connection Status */}
                <div className="absolute top-6 left-1/2 -translate-x-1/2 flex items-center gap-2">
                    <div className={`w-2 h-2 rounded-full ${isActive ? 'bg-green-500 animate-pulse' : 'bg-red-500'}`} />
                    <span className="text-xs font-bold uppercase tracking-widest text-[var(--text-muted)]">
                        {isActive ? 'Live Connection' : 'Disconnected'}
                    </span>
                </div>

                {/* Status Indicator Text */}
                {isActive && (
                    <div className="absolute top-12 left-1/2 -translate-x-1/2 mt-2">
                        <span className="text-sm font-semibold text-[var(--accent-primary)] animate-fade-in uppercase tracking-wide">
                            {status === 'listening' && "Listening..."}
                            {status === 'processing' && "Thinking..."}
                            {status === 'speaking' && "Speaking..."}
                        </span>
                    </div>
                )}

                {/* Agent Avatar / Visualizer */}
                <div className="relative mb-8 mt-12">
                    <AnimatePresence>
                        {isActive && (
                            <div className="absolute inset-0 flex items-center justify-center">
                                {/* Visualizer based on state */}
                                {status === 'speaking' && (
                                    <motion.div
                                        animate={{ scale: [1, 1.8, 1], opacity: [0.4, 0, 0.4] }}
                                        transition={{ repeat: Infinity, duration: 1.5, ease: "easeInOut" }}
                                        className="w-48 h-48 rounded-full bg-[var(--accent-primary)] opacity-20 blur-xl"
                                    />
                                )}
                                {(status === 'listening' || status === 'processing') && (
                                    <motion.div
                                        animate={{ scale: [1, 1.2, 1], opacity: [0.3, 0.1, 0.3] }}
                                        transition={{ repeat: Infinity, duration: 2 }}
                                        className="w-48 h-48 rounded-full bg-indigo-500 opacity-20 blur-xl"
                                    />
                                )}
                            </div>
                        )}
                    </AnimatePresence>
                    <div className="w-32 h-32 rounded-full border-4 border-[var(--bg-primary)] shadow-xl overflow-hidden relative z-10 bg-white">
                        <img src={agent.avatar} alt={agent.name} className="w-full h-full object-cover" />
                    </div>
                </div>

                <h2 className="text-2xl font-bold text-[var(--text-primary)] mb-2">{agent.name}</h2>
                <p className="text-[var(--text-muted)] mb-8 max-w-[200px]">{agent.description}</p>

                {isActive && (
                    <div className="text-4xl font-mono font-medium text-[var(--text-primary)] mb-10 tabular-nums">
                        {formatDuration(duration)}
                    </div>
                )}

                <div className="flex gap-6">
                    {!isActive ? (
                        <button
                            onClick={() => setIsActive(true)}
                            className="w-16 h-16 rounded-full bg-green-500 hover:bg-green-600 text-white flex items-center justify-center shadow-lg hover:scale-105 transition-all"
                        >
                            <Phone className="w-8 h-8 fill-current" />
                        </button>
                    ) : (
                        <>
                            <button className="w-14 h-14 rounded-full bg-[var(--bg-tertiary)] hover:bg-[var(--bg-primary)] text-[var(--text-primary)] flex items-center justify-center shadow-sm transition-all relative">
                                {status === 'listening' ? <Mic className="w-6 h-6" /> : <MicOff className="w-6 h-6 text-red-400" />}
                            </button>
                            <button
                                onClick={() => setIsActive(false)}
                                className="w-16 h-16 rounded-full bg-red-500 hover:bg-red-600 text-white flex items-center justify-center shadow-lg hover:scale-105 transition-all"
                            >
                                <PhoneOff className="w-8 h-8 fill-current" />
                            </button>
                            <div className="w-14 h-14 rounded-full bg-[var(--bg-tertiary)] hover:bg-[var(--bg-primary)] text-[var(--text-primary)] flex items-center justify-center shadow-sm transition-all">
                                {status === 'speaking' ? <Volume2 className="w-6 h-6 animate-pulse text-[var(--accent-primary)]" /> : <Volume2 className="w-6 h-6" />}
                            </div>
                        </>
                    )}
                </div>
            </div>
        </div>
    );
};
