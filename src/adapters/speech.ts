export type SpeechResult =
  | { readonly ok: true }
  | { readonly ok: false; readonly message: string };

const NO_VOICE_MESSAGE =
  'No local British English voice is available on this device. Written IPA and definition remain available.';

export function findLocalBritishVoice(voices: readonly SpeechSynthesisVoice[]): SpeechSynthesisVoice | null {
  return (
    voices.find(
      (v) => v.localService && v.lang.toLowerCase().replace('_', '-').startsWith('en-gb'),
    ) ?? null
  );
}

export function speakBritishWord(word: string): SpeechResult {
  if (typeof window === 'undefined' || !('speechSynthesis' in window) || typeof SpeechSynthesisUtterance === 'undefined') {
    return { ok: false, message: NO_VOICE_MESSAGE };
  }
  const voices = window.speechSynthesis.getVoices();
  const voice = findLocalBritishVoice(voices);
  if (!voice) {
    return { ok: false, message: NO_VOICE_MESSAGE };
  }
  const utterance = new SpeechSynthesisUtterance(word);
  utterance.voice = voice;
  utterance.lang = 'en-GB';
  window.speechSynthesis.cancel();
  window.speechSynthesis.speak(utterance);
  return { ok: true };
}
