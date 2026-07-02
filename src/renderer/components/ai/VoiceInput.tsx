import { useEffect, useRef, useCallback } from 'react';
import { useAIStore } from '../../stores/aiStore';

interface Props {
  onTranscript: (text: string) => void;
}

export default function VoiceInput({ onTranscript }: Props) {
  const setState = useAIStore((s) => s.setState);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const streamRef = useRef<MediaStream | null>(null);
  const lastToggleRef = useRef(0);
  const isListeningRef = useRef(false);

  const stopListening = useCallback(() => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop(); // triggers ondataavailable + onstop
    } else {
      // No recorder active, just reset state
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(t => t.stop());
        streamRef.current = null;
      }
      isListeningRef.current = false;
      setState('idle');
    }
  }, [setState]);

  const startListening = useCallback(async () => {
    if (isListeningRef.current) return;

    try {
      console.log('[Atlas Voice] Requesting microphone...');
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;

      const mediaRecorder = new MediaRecorder(stream, { mimeType: 'audio/webm;codecs=opus' });
      mediaRecorderRef.current = mediaRecorder;
      chunksRef.current = [];
      isListeningRef.current = true;

      mediaRecorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };

      mediaRecorder.onstop = async () => {
        // Stop mic stream
        stream.getTracks().forEach(t => t.stop());
        streamRef.current = null;
        mediaRecorderRef.current = null;
        isListeningRef.current = false;

        if (chunksRef.current.length === 0) {
          setState('idle');
          return;
        }

        const audioBlob = new Blob(chunksRef.current, { type: 'audio/webm' });
        chunksRef.current = [];

        // Skip if too short (< 0.5s of audio is likely just noise)
        if (audioBlob.size < 5000) {
          console.log('[Atlas Voice] Audio too short, skipping');
          setState('idle');
          return;
        }

        console.log('[Atlas Voice] Sending audio to Whisper, size:', audioBlob.size);
        setState('thinking');

        try {
          // Convert blob to base64 and send to main process for Whisper API
          const arrayBuffer = await audioBlob.arrayBuffer();
          const bytes = new Uint8Array(arrayBuffer);
          let binary = '';
          for (let i = 0; i < bytes.length; i += 8192) {
            binary += String.fromCharCode(...bytes.subarray(i, i + 8192));
          }
          const base64 = btoa(binary);
          const transcript = await window.atlas.ai.transcribe(base64);

          if (transcript && transcript.trim()) {
            console.log('[Atlas Voice] Transcript:', transcript);
            onTranscript(transcript.trim());
          } else {
            console.log('[Atlas Voice] Empty transcript');
            setState('idle');
          }
        } catch (err) {
          console.error('[Atlas Voice] Transcription failed:', err);
          setState('idle');
        }
      };

      mediaRecorder.start(250); // collect chunks every 250ms
      setState('listening');
      console.log('[Atlas Voice] Listening...');
    } catch (err) {
      console.error('[Atlas Voice] Mic access failed:', err);
      isListeningRef.current = false;
      setState('idle');
    }
  }, [onTranscript, setState]);

  // Push-to-talk toggle with debounce
  useEffect(() => {
    (window as any).__atlasVoice = { startListening, stopListening };

    const cleanup = window.atlas.on.pushToTalk(() => {
      const now = Date.now();
      if (now - lastToggleRef.current < 500) return;
      lastToggleRef.current = now;

      if (isListeningRef.current) {
        console.log('[Atlas Voice] Stopping...');
        stopListening();
      } else {
        console.log('[Atlas Voice] Starting...');
        startListening();
      }
    });

    return () => {
      cleanup();
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        mediaRecorderRef.current.stop();
      }
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(t => t.stop());
      }
      delete (window as any).__atlasVoice;
    };
  }, [startListening, stopListening]);

  return null;
}
