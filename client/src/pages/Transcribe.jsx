import React, { useState, useRef } from 'react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../components/Toast';
import { transcribeAudio } from '../lib/api';
import { speakText, stopSpeech } from '../lib/ttsUtils';
import { exportToMarkdown, exportToPDF } from '../lib/exportUtils';
import {
  Mic,
  MicOff,
  Upload,
  Volume2,
  VolumeX,
  Copy,
  Download,
  FileCode,
  FileText,
  Sparkles,
  Radio,
  Check,
  RefreshCw,
} from 'lucide-react';

export const Transcribe = () => {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [isRecording, setIsRecording] = useState(false);
  const [recordingDuration, setRecordingDuration] = useState(0);
  const [audioBlob, setAudioBlob] = useState(null);
  const [audioUrl, setAudioUrl] = useState(null);
  const [loading, setLoading] = useState(false);
  const [transcriptionData, setTranscriptionData] = useState(null);
  const [copied, setCopied] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);

  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);
  const timerRef = useRef(null);

  // Start live microphone recording
  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      audioChunksRef.current = [];

      // Determine supported MIME format across browsers (including Safari)
      let mimeType = 'audio/webm;codecs=opus';
      if (!MediaRecorder.isTypeSupported(mimeType)) {
        if (MediaRecorder.isTypeSupported('audio/mp4')) mimeType = 'audio/mp4';
        else if (MediaRecorder.isTypeSupported('audio/wav')) mimeType = 'audio/wav';
        else mimeType = '';
      }

      const recorder = new MediaRecorder(stream, mimeType ? { mimeType } : undefined);
      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) {
          audioChunksRef.current.push(e.data);
        }
      };

      recorder.onstop = () => {
        const actualMime = recorder.mimeType || 'audio/webm';
        const blob = new Blob(audioChunksRef.current, { type: actualMime });
        setAudioBlob(blob);
        setAudioUrl(URL.createObjectURL(blob));
        stream.getTracks().forEach((track) => track.stop());
      };

      recorder.start(250);
      setIsRecording(true);
      setRecordingDuration(0);

      timerRef.current = setInterval(() => {
        setRecordingDuration((prev) => prev + 1);
      }, 1000);
    } catch (err) {
      showToast('Microphone access denied or unavailable: ' + err.message, 'error');
    }
  };

  // Stop live recording
  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
      clearInterval(timerRef.current);
    }
  };

  // File upload change
  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setAudioBlob(file);
      setAudioUrl(URL.createObjectURL(file));
    }
  };

  // Transcribe action
  const handleTranscribe = async () => {
    if (!audioBlob) {
      showToast('Please record audio or upload an audio file first.', 'error');
      return;
    }

    if (!user) {
      showToast('Please sign in or use 1-Click Demo login to transcribe audio.', 'error');
      return;
    }

    setLoading(true);
    try {
      const mime = audioBlob.type || 'audio/webm';
      const name = audioBlob.name || 'recording.webm';
      const res = await transcribeAudio(audioBlob, mime, name);

      if (res.success && res.transcript) {
        setTranscriptionData(res);
        showToast('Audio transcribed successfully!', 'success');
      } else {
        showToast(res.error || 'Transcription failed', 'error');
      }
    } catch (err) {
      showToast(`Transcription error: ${err.message}`, 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = () => {
    if (transcriptionData?.transcript) {
      navigator.clipboard.writeText(transcriptionData.transcript);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
      showToast('Transcript copied to clipboard', 'info');
    }
  };

  const handleToggleSpeak = () => {
    if (isSpeaking) {
      stopSpeech();
      setIsSpeaking(false);
      return;
    }
    if (transcriptionData?.transcript) {
      setIsSpeaking(true);
      speakText(transcriptionData.transcript, 'en-US', () => setIsSpeaking(false));
    }
  };

  const handleExportMD = () => {
    if (!transcriptionData) return;
    let md = `# Techtonix Audio Transcription\n\n`;
    md += `*Provider: ${transcriptionData.provider} | Confidence: ${(transcriptionData.confidence * 100).toFixed(1)}% | Date: ${new Date().toLocaleString()}*\n\n---\n\n`;
    md += `${transcriptionData.transcript}\n`;
    exportToMarkdown(md, `techtonix-transcript-${Date.now()}.md`);
    showToast('Exported transcript to Markdown', 'success');
  };

  const handleExportPDF = () => {
    if (!transcriptionData) return;
    exportToPDF({
      title: 'Speech-to-Text Transcription Report',
      subtitle: `Provider: ${transcriptionData.provider} • Confidence: ${(transcriptionData.confidence * 100).toFixed(1)}%`,
      content: transcriptionData.transcript,
      filename: `techtonix-transcript-${Date.now()}.pdf`,
    });
    showToast('Exported transcript to PDF', 'success');
  };

  return (
    <div className="container" style={{ paddingBottom: '60px' }}>
      <div style={{ textAlign: 'center', marginBottom: '32px' }}>
        <h1 className="heading-xl" style={{ marginBottom: '8px' }}>
          Speech-to-Text <span className="text-gradient">Intelligence</span>
        </h1>
        <p className="body-lead" style={{ maxWidth: '650px', margin: '0 auto' }}>
          Record dictations, voice memos, interviews, or upload audio files. Transcribed with Google
          Cloud STT & Gemini Audio Intelligence.
        </p>
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'minmax(320px, 420px) 1fr',
          gap: '24px',
          alignItems: 'start',
        }}
      >
        {/* Recorder / Upload Box */}
        <div className="card" style={{ padding: '28px', backgroundColor: 'var(--bg-surface)' }}>
          <h3
            style={{
              fontSize: '1.15rem',
              fontWeight: 700,
              marginBottom: '16px',
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
            }}
          >
            <Radio size={18} color="var(--accent-primary)" /> Voice Recorder & Input
          </h3>

          {/* Live Mic Circle Button */}
          <div style={{ textAlign: 'center', padding: '24px 0' }}>
            <button
              onClick={isRecording ? stopRecording : startRecording}
              className={`btn btn-lg ${isRecording ? 'btn-danger animate-pulse-subtle' : 'btn-primary'}`}
              style={{
                width: '80px',
                height: '80px',
                borderRadius: '50%',
                padding: 0,
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                marginBottom: '12px',
                boxShadow: isRecording ? '0 0 20px rgba(239, 68, 68, 0.5)' : 'var(--shadow-md)',
              }}
              title={isRecording ? 'Click to stop recording' : 'Click to start recording'}
            >
              {isRecording ? <MicOff size={32} /> : <Mic size={32} />}
            </button>

            <div
              style={{
                fontWeight: 700,
                fontSize: '1.1rem',
                color: isRecording ? 'var(--rose, #ef4444)' : 'var(--text-primary)',
              }}
            >
              {isRecording
                ? `Recording... 00:${recordingDuration.toString().padStart(2, '0')}`
                : 'Tap Mic to Record'}
            </div>
            <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '4px' }}>
              Safari, Chrome, Edge, and Firefox supported
            </div>
          </div>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              color: 'var(--text-muted)',
              fontSize: '0.78rem',
              margin: '8px 0 16px 0',
            }}
          >
            <div style={{ flex: 1, height: '1px', backgroundColor: 'var(--border-subtle)' }} />
            <span>OR UPLOAD AUDIO</span>
            <div style={{ flex: 1, height: '1px', backgroundColor: 'var(--border-subtle)' }} />
          </div>

          {/* File Upload */}
          <label
            style={{
              border: '1px solid var(--border-subtle)',
              borderRadius: '8px',
              padding: '12px',
              textAlign: 'center',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '8px',
              backgroundColor: 'var(--bg-subtle)',
              fontSize: '0.85rem',
              fontWeight: 600,
              marginBottom: '16px',
            }}
          >
            <Upload size={16} />
            <span>Upload WebM, WAV, MP3, M4A, OGG</span>
            <input
              type="file"
              accept="audio/*"
              onChange={handleFileChange}
              style={{ display: 'none' }}
            />
          </label>

          {/* Audio Player Preview */}
          {audioUrl && (
            <div style={{ marginBottom: '16px' }}>
              <audio src={audioUrl} controls style={{ width: '100%', height: '36px' }} />
            </div>
          )}

          <button
            onClick={handleTranscribe}
            disabled={loading || !audioBlob}
            className="btn btn-primary btn-lg"
            style={{ width: '100%', gap: '8px' }}
          >
            {loading ? (
              <>
                <RefreshCw size={18} className="animate-spin" />
                <span>Transcribing Audio with AI...</span>
              </>
            ) : (
              <>
                <Sparkles size={18} />
                <span>Transcribe Speech to Text</span>
              </>
            )}
          </button>
        </div>

        {/* Transcript Output Box */}
        <div>
          {!transcriptionData ? (
            <div
              className="card"
              style={{
                padding: '60px 24px',
                textAlign: 'center',
                backgroundColor: 'var(--bg-surface)',
                border: '1px dashed var(--border-subtle)',
              }}
            >
              <div
                style={{
                  width: '54px',
                  height: '54px',
                  borderRadius: '14px',
                  backgroundColor: 'var(--bg-subtle)',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginBottom: '16px',
                }}
              >
                <Radio size={26} color="var(--text-muted)" />
              </div>
              <h3 style={{ fontSize: '1.2rem', fontWeight: 700, marginBottom: '6px' }}>
                Transcription Results
              </h3>
              <p
                style={{
                  color: 'var(--text-secondary)',
                  fontSize: '0.9rem',
                  maxWidth: '380px',
                  margin: '0 auto',
                }}
              >
                Record speech or upload an audio file on the left to see precise real-time
                transcriptions.
              </p>
            </div>
          ) : (
            <div className="card" style={{ padding: '28px', backgroundColor: 'var(--bg-surface)' }}>
              {/* Header */}
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  borderBottom: '1px solid var(--border-subtle)',
                  paddingBottom: '16px',
                  marginBottom: '20px',
                  flexWrap: 'wrap',
                  gap: '12px',
                }}
              >
                <div>
                  <h3 style={{ fontSize: '1.2rem', fontWeight: 800, marginBottom: '4px' }}>
                    Transcribed Text
                  </h3>
                  <div
                    style={{
                      display: 'flex',
                      gap: '8px',
                      fontSize: '0.8rem',
                      color: 'var(--text-muted)',
                    }}
                  >
                    <span>
                      Provider: <strong>{transcriptionData.provider}</strong>
                    </span>
                    <span>•</span>
                    <span>
                      Confidence:{' '}
                      <strong>{(transcriptionData.confidence * 100).toFixed(1)}%</strong>
                    </span>
                  </div>
                </div>

                <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                  <button
                    onClick={handleCopy}
                    className="btn btn-secondary btn-sm"
                    title="Copy text"
                  >
                    {copied ? <Check size={14} color="#10b981" /> : <Copy size={14} />}
                    <span>{copied ? 'Copied' : 'Copy'}</span>
                  </button>

                  <button
                    onClick={handleToggleSpeak}
                    className="btn btn-secondary btn-sm"
                    title="Listen text"
                  >
                    {isSpeaking ? <VolumeX size={14} /> : <Volume2 size={14} />}
                    <span>{isSpeaking ? 'Stop' : 'Listen'}</span>
                  </button>

                  <button
                    onClick={handleExportMD}
                    className="btn btn-secondary btn-sm"
                    title="Download Markdown"
                  >
                    <FileCode size={14} /> .MD
                  </button>

                  <button
                    onClick={handleExportPDF}
                    className="btn btn-secondary btn-sm"
                    title="Download PDF"
                  >
                    <Download size={14} /> .PDF
                  </button>
                </div>
              </div>

              {/* Body */}
              <div
                style={{
                  lineHeight: 1.8,
                  fontSize: '1rem',
                  color: 'var(--text-primary)',
                  whiteSpace: 'pre-wrap',
                  backgroundColor: 'var(--bg-subtle)',
                  padding: '20px',
                  borderRadius: '12px',
                  border: '1px solid var(--border-subtle)',
                }}
              >
                {transcriptionData.transcript}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
