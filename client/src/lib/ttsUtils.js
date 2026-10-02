/**
 * Browser SpeechSynthesis helper for zero-cost client-side text-to-speech.
 */
let currentUtterance = null;

export function speakText(text, lang = 'en-US', onEnd = null) {
  if (!('speechSynthesis' in window)) {
    console.warn('SpeechSynthesis is not supported in this browser.');
    return;
  }

  // Cancel any ongoing speech
  window.speechSynthesis.cancel();

  // Strip markdown formatting before speaking
  const cleanText = text
    .replace(/[#*`_>~]/g, '')
    .replace(/\[(.*?)\]\(.*?\)/g, '$1')
    .slice(0, 1500); // Read up to first 1500 characters

  const utterance = new SpeechSynthesisUtterance(cleanText);
  utterance.lang = lang || 'en-US';
  utterance.rate = 1.0;
  utterance.pitch = 1.0;

  // Try to pick a natural sounding voice
  const voices = window.speechSynthesis.getVoices();
  const matchingVoice = voices.find(
    (v) =>
      v.lang.startsWith(lang.slice(0, 2)) || v.name.includes('Google') || v.name.includes('Natural')
  );
  if (matchingVoice) {
    utterance.voice = matchingVoice;
  }

  if (onEnd) {
    utterance.onend = onEnd;
    utterance.onerror = onEnd;
  }

  currentUtterance = utterance;
  window.speechSynthesis.speak(utterance);
}

export function stopSpeech() {
  if ('speechSynthesis' in window) {
    window.speechSynthesis.cancel();
    currentUtterance = null;
  }
}

export function isSpeaking() {
  return 'speechSynthesis' in window && window.speechSynthesis.speaking;
}
