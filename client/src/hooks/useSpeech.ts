import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

type RecognitionInstance = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  start: () => void;
  stop: () => void;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
};

type RecognitionConstructor = new () => RecognitionInstance;

const recognitionConstructor = (): RecognitionConstructor | null => {
  if (typeof window === 'undefined') return null;
  const scope = window as unknown as {
    SpeechRecognition?: RecognitionConstructor;
    webkitSpeechRecognition?: RecognitionConstructor;
  };
  return scope.SpeechRecognition || scope.webkitSpeechRecognition || null;
};

export function useSpeech() {
  const [listening, setListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [error, setError] = useState<string | null>(null);
  const recognition = useRef<RecognitionInstance | null>(null);

  const recognitionAvailable = Boolean(recognitionConstructor());
  const synthesisAvailable = typeof window !== 'undefined' && 'speechSynthesis' in window;

  const listen = useCallback((lang: 'en' | 'bn') => {
    const Constructor = recognitionConstructor();
    if (!Constructor) {
      setError('Speech recognition is not available in this browser.');
      return;
    }
    setError(null);
    const instance = new Constructor();
    instance.lang = lang === 'bn' ? 'bn-BD' : 'en-US';
    instance.continuous = false;
    instance.interimResults = false;
    instance.onresult = (event) => {
      const text = event.results[0]?.[0]?.transcript || '';
      setTranscript(text);
    };
    instance.onerror = (event) => {
      setError(`Speech recognition error: ${event.error}.`);
      recognition.current = null;
      setListening(false);
    };
    instance.onend = () => {
      recognition.current = null;
      setListening(false);
    };
    recognition.current = instance;
    setListening(true);
    instance.start();
  }, []);

  const stop = useCallback(() => {
    const instance = recognition.current;
    recognition.current = null;
    instance?.stop();
    setListening(false);
  }, []);

  const speak = useCallback((text: string, lang: 'en' | 'bn') => {
    if (!synthesisAvailable || typeof SpeechSynthesisUtterance === 'undefined') {
      setError('Speech synthesis is not available in this browser.');
      return;
    }
    try {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = lang === 'bn' ? 'bn-BD' : 'en-US';
      utterance.rate = 0.95;
      utterance.onstart = () => setError(null);
      window.speechSynthesis.speak(utterance);
    } catch {
      setError('Speech synthesis could not be started in this browser.');
    }
  }, [synthesisAvailable]);

  useEffect(() => () => {
    const instance = recognition.current;
    if (instance) {
      instance.onresult = null;
      instance.onerror = null;
      instance.onend = null;
      try { instance.stop(); } catch { /* Already stopped. */ }
      recognition.current = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try { window.speechSynthesis.cancel(); } catch { /* Nothing to cancel. */ }
    }
  }, []);

  const support = useMemo(() => ({ recognitionAvailable, synthesisAvailable }), [recognitionAvailable, synthesisAvailable]);

  return { listening, transcript, error, support, listen, stop, speak };
}
