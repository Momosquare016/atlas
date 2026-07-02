// Voice service - manages TTS in the main process
// STT is handled in the renderer via Web Speech API
// TTS uses browser's built-in speechSynthesis (free, no dependencies)

import { BrowserWindow } from 'electron';

// TTS is executed in the renderer since speechSynthesis is a Web API
export function speakInRenderer(window: BrowserWindow, text: string, rate: number = 1.0) {
  const escaped = text.replace(/'/g, "\\'").replace(/\n/g, ' ');
  window.webContents.executeJavaScript(`
    (function() {
      const utterance = new SpeechSynthesisUtterance('${escaped}');
      utterance.rate = ${rate};
      utterance.pitch = 1.0;
      utterance.volume = 1.0;
      // Try to use a good English voice
      const voices = speechSynthesis.getVoices();
      const preferred = voices.find(v => v.name.includes('Microsoft David') || v.name.includes('Microsoft Mark'));
      if (preferred) utterance.voice = preferred;
      utterance.onend = () => {
        window.dispatchEvent(new CustomEvent('atlas-speech-end'));
      };
      speechSynthesis.speak(utterance);
    })();
  `).catch(() => {});
}

export function stopSpeaking(window: BrowserWindow) {
  window.webContents.executeJavaScript('speechSynthesis.cancel()').catch(() => {});
}
