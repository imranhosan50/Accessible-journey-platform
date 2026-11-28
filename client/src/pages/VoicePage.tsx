import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Mic, MicOff, Volume2 } from 'lucide-react';
import { Alert, Badge, Card, SectionHeader, StatePanel } from '../components/ui';
import { useApp } from '../context/AppContext';
import { useAuth } from '../context/AuthContext';
import { useSpeech } from '../hooks/useSpeech';

const labels = {
  en: {
    title: 'Voice assistant',
    intro: 'Speak a destination or ask for a safety summary. These features use the browser Web Speech API where it is supported.',
    start: 'Start listening',
    stop: 'Stop listening',
    speak: 'Speak safety summary',
    heard: 'Heard command',
    destination: 'Destination detected',
    openRoute: 'Open in Smart Navigation'
  },
  bn: {
    title: 'ভয়েস সহকারী',
    intro: 'গন্তব্য বলুন অথবা নিরাপত্তা সংক্ষেপ শুনুন। ব্রাউজার সমর্থন করলে ওয়েব স্পিচ এপিআই ব্যবহার করা হয়।',
    start: 'শোনা শুরু করুন',
    stop: 'শোনা বন্ধ করুন',
    speak: 'নিরাপত্তা সংক্ষেপ শুনুন',
    heard: 'শোনা নির্দেশ',
    destination: 'গন্তব্য পাওয়া গেছে',
    openRoute: 'স্মার্ট নেভিগেশনে খুলুন'
  }
};

export function VoicePage() {
  const { language, setLanguage } = useApp();
  const { user } = useAuth();
  const navigate = useNavigate();
  const speech = useSpeech();
  const [destination, setDestination] = useState<string | null>(null);
  const text = labels[language];

  useEffect(() => {
    if (!speech.transcript) return;
    const match = speech.transcript.match(/(?:navigate to|go to|take me to|আমাকে নিয়ে যান|যান)\s+(.+)/i);
    setDestination(match ? match[1].trim() : null);
  }, [speech.transcript]);

  const start = () => {
    speech.listen(language);
  };

  const speakSafety = () => {
    const message = language === 'bn'
      ? 'নিরাপত্তা সংক্ষেপ। কোনো পথ এখনই নিরাপদ বলে নিশ্চিত করা হয়নি। আবহাওয়া, রাস্তার অবস্থা এবং ক্রসিং নিজে যাচাই করুন।'
      : 'Safety summary. No route is confirmed safe by ClearPath. Check live weather, reported road conditions and crossing availability before you travel.';
    speech.speak(message, language);
  };

  return (
    <div className="stack">
      <div className="page-head">
        <Badge tone="teal">Voice assistant · বাংলা / English</Badge>
        <h1>{text.title}</h1>
        <p>{text.intro}</p>
      </div>

      {!speech.support.recognitionAvailable && (
        <StatePanel kind="info" title="Speech recognition is not available in this browser" description="Try a recent Chrome or Edge browser. Recognition may still require an internet service provided by the browser vendor." />
      )}
      {!speech.support.synthesisAvailable && (
        <StatePanel kind="info" title="Speech synthesis is not available" description="Audio navigation cannot be spoken in this browser." />
      )}

      <div className="grid grid-2">
        <Card>
          <SectionHeader eyebrow="Input" title="Speak a destination" description="Bangla recognition quality depends on the browser and installed speech services." />
          <div className="row">
            <div className="field" style={{ flex: 1 }}>
              <span className="field-label">Language</span>
              <select className="select" value={language} onChange={(event) => setLanguage(event.target.value as 'en' | 'bn')}>
                <option value="en">English</option>
                <option value="bn">বাংলা</option>
              </select>
            </div>
            <button className="btn btn-primary" onClick={start} disabled={speech.listening || !speech.support.recognitionAvailable}>
              <Mic size={17} /> {speech.listening ? 'Listening…' : text.start}
            </button>
            <button className="btn btn-outline" onClick={speech.stop} disabled={!speech.listening}><MicOff size={17} /> {text.stop}</button>
          </div>
          <div className="command-output" style={{ marginTop: 18 }} aria-live="polite">
            {speech.transcript ? `${text.heard}: ${speech.transcript}` : '…'}
          </div>
          {speech.error && <Alert tone="warning" title="Voice error">{speech.error}</Alert>}
          {destination && (
            <Card className="card-flat" style={{ marginTop: 16 }}>
              <div className="spread">
                <div><strong>{text.destination}: {destination}</strong><p className="muted small">Routes are still subject to verification.</p></div>
                <button className="btn btn-primary btn-sm" onClick={() => navigate(`/navigation?destination=${encodeURIComponent(destination)}`)}>{text.openRoute} <ArrowRight size={15} /></button>
              </div>
            </Card>
          )}
        </Card>

        <Card>
          <SectionHeader eyebrow="Output" title="Audio announcements" description="Useful for screen-reader users and hands-free operation." />
          <button className="btn btn-outline" onClick={speakSafety} disabled={!speech.support.synthesisAvailable}><Volume2 size={17} /> {text.speak}</button>
          <div className="divider" />
          <p className="muted small">Road obstacle announcements become available when verified report feeds and a speech service are connected. Voice output never overrides a hazard you can see or hear yourself.</p>
          <p className="muted small" style={{ marginTop: 10 }}>Signed in as: {user ? user.name : 'Guest — preferences stay on this device'}</p>
        </Card>
      </div>

      <Card>
        <SectionHeader eyebrow="Service status" title="What is local and what needs a provider" />
        <div className="list">
          <div className="list-item"><div><strong>Voice destination search</strong><p>Browser Web Speech API where supported.</p></div><Badge tone="teal">Local browser</Badge></div>
          <div className="list-item"><div><strong>Audio navigation</strong><p>Speech synthesis where voices are installed.</p></div><Badge tone="teal">Local browser</Badge></div>
          <div className="list-item"><div><strong>Bangla speech quality</strong><p>Depends on browser speech services and installed language voices.</p></div><Badge tone="amber">Device dependent</Badge></div>
          <div className="list-item"><div><strong>Cloud speech and push announcements</strong><p>Requires a configured speech provider.</p></div><Badge tone="neutral">Not connected</Badge></div>
        </div>
        <Link className="text-link" to="/settings" style={{ marginTop: 14 }}>Adjust accessibility settings <ArrowRight size={15} /></Link>
      </Card>
    </div>
  );
}
