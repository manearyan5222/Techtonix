import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { analyzePostWithAI, createPost } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { Sparkles, Mic, Upload, CheckCircle2 } from 'lucide-react';

export const CreatePost = () => {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [rawText, setRawText] = useState('');
  const [mediaFile, setMediaFile] = useState(null);
  const [mediaPreview, setMediaPreview] = useState(null);
  const [isListening, setIsListening] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Extracted/Editable Form Fields
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    category: 'other',
    location: '',
    urgency: 'medium',
    tags: '',
    expires_in_hours: 168,
  });

  const [aiAnalyzed, setAiAnalyzed] = useState(false);

  // Browser Speech-to-Text Integration
  const handleVoiceInput = () => {
    if (!('webkitSpeechRecognition' in window) && !('SpeechRecognition' in window)) {
      alert('Speech recognition is not supported in this browser. Please type your text.');
      return;
    }

    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    const recognition = new SpeechRecognition();
    recognition.continuous = false;
    recognition.interimResults = false;

    recognition.onstart = () => setIsListening(true);
    recognition.onend = () => setIsListening(false);
    recognition.onresult = (event) => {
      const transcript = event.results[0][0].transcript;
      setRawText((prev) => (prev ? `${prev} ${transcript}` : transcript));
    };

    recognition.start();
  };

  // Image Upload handler & Base64 preview
  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setMediaFile(file);
      const reader = new FileReader();
      reader.onloadend = () => setMediaPreview(reader.result);
      reader.readAsDataURL(file);
    }
  };

  // Gemini AI Analysis Trigger
  const handleAiAnalyze = async () => {
    if (!rawText && !mediaPreview) {
      alert('Please enter text or upload an image first!');
      return;
    }

    setAiLoading(true);
    try {
      let base64Data = null;
      let mimeType = 'image/jpeg';
      if (mediaPreview) {
        base64Data = mediaPreview.split(',')[1];
        mimeType = mediaFile?.type || 'image/jpeg';
      }

      const res = await analyzePostWithAI(rawText, base64Data, mimeType);
      if (res.success && res.data) {
        const aiData = res.data;
        setFormData({
          title: aiData.title || '',
          description: aiData.summary || rawText,
          category: aiData.category || 'other',
          location: aiData.location || '',
          urgency: aiData.urgency || 'medium',
          tags: Array.isArray(aiData.tags) ? aiData.tags.join(', ') : '',
          expires_in_hours: aiData.suggested_expiry_hours || 168,
        });
        setAiAnalyzed(true);
      }
    } catch (err) {
      console.error('AI analysis error:', err);
      alert('Failed to analyze with Gemini. You can fill the fields manually.');
    } finally {
      setAiLoading(false);
    }
  };

  // Publish Post Submission
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!user) {
      alert('Please login to publish a post!');
      navigate('/login');
      return;
    }

    if (!formData.title || !formData.description) {
      return alert('Title and description are required!');
    }

    setSubmitting(true);
    try {
      const payload = {
        title: formData.title,
        description: formData.description,
        category: formData.category,
        location: formData.location,
        urgency: formData.urgency,
        tags: formData.tags ? formData.tags.split(',').map((t) => t.trim()) : [],
        expires_in_hours: parseInt(formData.expires_in_hours) || 168,
        image_url: mediaPreview, // using base64 preview as image URL placeholder
      };

      const res = await createPost(payload);
      if (res.success) {
        navigate('/');
      } else {
        alert('Failed to create post: ' + (res.error || 'Unknown error'));
      }
    } catch (err) {
      alert('Error creating post: ' + err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div style={{ maxWidth: '750px', margin: '0 auto' }}>
      <h2>✨ Create Community Update</h2>
      <p style={{ color: '#64748b' }}>
        Type natural language or upload an image flyer — Gemini AI will auto-extract title,
        category, and expiration!
      </p>

      {/* Step 1: Raw Input / Audio / Image Upload */}
      <div className="card" style={{ marginBottom: '1.5rem', background: '#f8fafc' }}>
        <label style={{ fontWeight: 'bold' }}>
          Step 1: Enter Unstructured Details / Speech / Flyer
        </label>

        <textarea
          rows={3}
          placeholder="e.g. Lost a blue water bottle near the central library around 2 PM today..."
          value={rawText}
          onChange={(e) => setRawText(e.target.value)}
        />

        <div
          style={{
            display: 'flex',
            gap: '1rem',
            flexWrap: 'wrap',
            alignItems: 'center',
            marginTop: '0.5rem',
          }}
        >
          <button
            type="button"
            className="secondary outline"
            onClick={handleVoiceInput}
            style={{ width: 'auto', padding: '0.4rem 0.9rem' }}
          >
            <Mic size={16} /> {isListening ? 'Listening...' : 'Voice Input'}
          </button>

          <label style={{ cursor: 'pointer', margin: 0 }}>
            <span
              className="secondary outline"
              style={{
                padding: '0.4rem 0.9rem',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.4rem',
                borderRadius: '4px',
                border: '1px solid #cbd5e1',
                fontSize: '0.85rem',
              }}
            >
              <Upload size={16} /> {mediaFile ? mediaFile.name : 'Upload Image / Flyer'}
            </span>
            <input
              type="file"
              accept="image/*"
              onChange={handleFileChange}
              style={{ display: 'none' }}
            />
          </label>

          <button
            type="button"
            className="primary"
            onClick={handleAiAnalyze}
            disabled={aiLoading}
            style={{ width: 'auto', padding: '0.4rem 1.2rem', marginLeft: 'auto' }}
          >
            <Sparkles size={16} /> {aiLoading ? 'Gemini Analyzing...' : '✨ Analyze with AI'}
          </button>
        </div>

        {mediaPreview && (
          <div style={{ marginTop: '0.8rem' }}>
            <img
              src={mediaPreview}
              alt="Preview"
              style={{ maxHeight: '150px', borderRadius: '8px' }}
            />
          </div>
        )}
      </div>

      {/* Step 2: Extracted Structured Form */}
      <form onSubmit={handleSubmit} className="card">
        {aiAnalyzed && (
          <div
            style={{
              background: '#dcfce7',
              padding: '0.5rem 1rem',
              borderRadius: '6px',
              color: '#166534',
              fontSize: '0.85rem',
              marginBottom: '1rem',
              display: 'flex',
              alignItems: 'center',
              gap: '0.4rem',
            }}
          >
            <CheckCircle2 size={16} /> Gemini AI successfully extracted structured post details
            below!
          </div>
        )}

        <label>Title</label>
        <input
          type="text"
          value={formData.title}
          onChange={(e) => setFormData({ ...formData, title: e.target.value })}
          required
        />

        <label>Description</label>
        <textarea
          rows={3}
          value={formData.description}
          onChange={(e) => setFormData({ ...formData, description: e.target.value })}
          required
        />

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
          <div>
            <label>Category</label>
            <select
              value={formData.category}
              onChange={(e) => setFormData({ ...formData, category: e.target.value })}
            >
              <option value="emergency">🚨 Emergency (+24h)</option>
              <option value="lost">🔑 Lost & Found (+7d)</option>
              <option value="internship">💼 Internship (+14d)</option>
              <option value="event">🎉 Event (+2d)</option>
              <option value="announcement">📢 Announcement (+7d)</option>
              <option value="scholarship">🎓 Scholarship (+30d)</option>
              <option value="local_issue">🚧 Local Issue (+14d)</option>
              <option value="other">📌 Other (+7d)</option>
            </select>
          </div>

          <div>
            <label>Location / Venue</label>
            <input
              type="text"
              placeholder="e.g. Seminar Hall 2"
              value={formData.location}
              onChange={(e) => setFormData({ ...formData, location: e.target.value })}
            />
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
          <div>
            <label>Urgency</label>
            <select
              value={formData.urgency}
              onChange={(e) => setFormData({ ...formData, urgency: e.target.value })}
            >
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
              <option value="critical">Critical</option>
            </select>
          </div>

          <div>
            <label>Auto-Expiry (Hours)</label>
            <input
              type="number"
              value={formData.expires_in_hours}
              onChange={(e) => setFormData({ ...formData, expires_in_hours: e.target.value })}
            />
          </div>
        </div>

        <label>Tags (comma separated)</label>
        <input
          type="text"
          placeholder="campus, library, waterbottle"
          value={formData.tags}
          onChange={(e) => setFormData({ ...formData, tags: e.target.value })}
        />

        <button
          type="submit"
          className="primary"
          disabled={submitting}
          style={{ marginTop: '1rem', width: '100%' }}
        >
          {submitting ? 'Publishing...' : '🚀 Publish Post to Community'}
        </button>
      </form>
    </div>
  );
};
