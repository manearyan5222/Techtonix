import { supabase } from './supabase';

const API_BASE = import.meta.env.VITE_API_URL || '';

export async function getAuthHeader() {
  try {
    const {
      data: { session },
    } = await supabase.auth.getSession();
    if (session?.access_token) {
      return { Authorization: `Bearer ${session.access_token}` };
    }
  } catch (err) {
    console.warn('Auth header retrieval warning:', err);
  }
  return {};
}

/**
 * Direct client-to-Supabase Storage upload helper.
 * Bypasses Vercel serverless 4.5MB body limit for large videos, audios, and documents.
 */
export async function uploadToStorageDirect(file, bucket = 'uploads') {
  const {
    data: { session },
  } = await supabase.auth.getSession();
  const userId = session?.user?.id || 'public';
  const timestamp = Date.now();
  const cleanName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
  const path = `${userId}/${timestamp}_${cleanName}`;

  const { data, error } = await supabase.storage.from(bucket).upload(path, file, {
    contentType: file.type,
    upsert: true,
  });

  if (error) {
    throw new Error(`Direct storage upload failed: ${error.message}`);
  }

  const { data: publicData } = supabase.storage.from(bucket).getPublicUrl(data.path);
  return {
    storagePath: data.path,
    publicUrl: publicData?.publicUrl || null,
    fileName: file.name,
    fileSize: file.size,
    mimeType: file.type,
  };
}

/**
 * Universal file uploader: automatically uses direct Supabase storage if file is large (> 4MB)
 * or falls back to backend Multer endpoint for smaller files.
 */
export async function uploadFile(file) {
  // If file exceeds 4MB, upload directly to Supabase storage to avoid Vercel 4.5MB limit
  if (file.size > 4 * 1024 * 1024) {
    try {
      const result = await uploadToStorageDirect(file);
      return {
        success: true,
        file: {
          originalName: result.fileName,
          sizeBytes: result.fileSize,
          mimeType: result.mimeType,
          storageUrl: result.publicUrl,
          storagePath: result.storagePath,
        },
      };
    } catch (directErr) {
      console.warn(
        'Direct upload failed, attempting fallback to backend upload:',
        directErr.message
      );
    }
  }

  const authHeaders = await getAuthHeader();
  const formData = new FormData();
  formData.append('file', file);

  const res = await fetch(`${API_BASE}/api/upload`, {
    method: 'POST',
    headers: {
      ...authHeaders,
    },
    body: formData,
  });

  return res.json();
}

/**
 * AI Chat streaming using Server-Sent Events (SSE)
 */
export async function streamAIChat({
  messages,
  systemInstruction,
  temperature = 0.7,
  model,
  language,
  onChunk,
  onDone,
  onError,
  signal,
}) {
  const authHeaders = await getAuthHeader();

  try {
    const res = await fetch(`${API_BASE}/api/ai/chat/stream`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...authHeaders,
      },
      body: JSON.stringify({
        messages,
        systemInstruction,
        temperature,
        model,
        language,
      }),
      signal,
    });

    if (!res.ok) {
      const errorJson = await res.json().catch(() => ({ error: `HTTP ${res.status} Error` }));
      throw new Error(errorJson.error || `Server responded with ${res.status}`);
    }

    const reader = res.body.getReader();
    const decoder = new TextDecoder('utf-8');
    let buffer = '';

    while (true) {
      const { value, done } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split('\n\n');
      buffer = lines.pop() || '';

      for (const line of lines) {
        if (line.startsWith('data: ')) {
          const dataStr = line.replace(/^data: /, '').trim();
          if (dataStr === '[DONE]') {
            if (onDone) onDone();
            return;
          }
          try {
            const parsed = JSON.parse(dataStr);
            if (parsed.error && onError) {
              onError(new Error(parsed.error));
            } else if (parsed.text && onChunk) {
              onChunk(parsed.text);
            }
          } catch {
            // Ignore malformed chunks
          }
        }
      }
    }

    if (onDone) onDone();
  } catch (err) {
    if (err.name !== 'AbortError' && onError) {
      onError(err);
    }
  }
}

/**
 * Standard non-streaming AI Chat
 */
export async function sendChatMessage(messages, options = {}) {
  const authHeaders = await getAuthHeader();
  const res = await fetch(`${API_BASE}/api/ai/chat`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...authHeaders,
    },
    body: JSON.stringify({
      messages,
      ...options,
    }),
  });
  return res.json();
}

/**
 * Document Analysis with Gemini
 */
export async function analyzeDocument({ file, text, fileName, analysisType = 'deep', question }) {
  const authHeaders = await getAuthHeader();

  // If a file is provided and exceeds 4MB, direct upload to storage first
  if (file && file.size > 4 * 1024 * 1024) {
    const storageResult = await uploadToStorageDirect(file);
    const res = await fetch(`${API_BASE}/api/ai/analyze-doc`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...authHeaders,
      },
      body: JSON.stringify({
        storagePath: storageResult.storagePath,
        fileName: file.name,
        analysisType,
        question,
      }),
    });
    return res.json();
  }

  if (file) {
    const formData = new FormData();
    formData.append('document', file);
    formData.append('analysisType', analysisType);
    if (question) formData.append('question', question);
    if (fileName) formData.append('fileName', fileName);

    const res = await fetch(`${API_BASE}/api/ai/analyze-doc`, {
      method: 'POST',
      headers: {
        ...authHeaders,
      },
      body: formData,
    });
    return res.json();
  }

  // Raw text request
  const res = await fetch(`${API_BASE}/api/ai/analyze-doc`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...authHeaders,
    },
    body: JSON.stringify({
      text,
      fileName: fileName || 'document.txt',
      analysisType,
      question,
    }),
  });
  return res.json();
}

/**
 * Speech-to-Text Transcription
 */
export async function transcribeAudio(
  audioBlob,
  mimeType = 'audio/webm',
  fileName = 'recording.webm'
) {
  const authHeaders = await getAuthHeader();

  // If audio is large (> 4MB), upload to storage first
  if (audioBlob.size > 4 * 1024 * 1024) {
    const audioFile = new File([audioBlob], fileName, { type: mimeType });
    const storageResult = await uploadToStorageDirect(audioFile);
    const res = await fetch(`${API_BASE}/api/stt/transcribe`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...authHeaders,
      },
      body: JSON.stringify({
        storagePath: storageResult.storagePath,
        fileName,
        mimeType,
      }),
    });
    return res.json();
  }

  const formData = new FormData();
  formData.append('audio', audioBlob, fileName);

  const res = await fetch(`${API_BASE}/api/stt/transcribe`, {
    method: 'POST',
    headers: {
      ...authHeaders,
    },
    body: formData,
  });
  return res.json();
}

/**
 * Chat Session & Message Persistence APIs
 */
export async function fetchChatSessions() {
  const authHeaders = await getAuthHeader();
  const res = await fetch(`${API_BASE}/api/db/chat-sessions`, {
    headers: { ...authHeaders },
  });
  return res.json();
}

export async function createOrUpdateChatSession(id, title) {
  const authHeaders = await getAuthHeader();
  const res = await fetch(`${API_BASE}/api/db/chat-sessions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...authHeaders,
    },
    body: JSON.stringify({ id, title }),
  });
  return res.json();
}

export async function deleteChatSession(id) {
  const authHeaders = await getAuthHeader();
  const res = await fetch(`${API_BASE}/api/db/chat-sessions/${id}`, {
    method: 'DELETE',
    headers: { ...authHeaders },
  });
  return res.json();
}

export async function fetchChatMessages(sessionId) {
  const authHeaders = await getAuthHeader();
  const res = await fetch(`${API_BASE}/api/db/chat-messages/${sessionId}`, {
    headers: { ...authHeaders },
  });
  return res.json();
}

export async function saveChatMessage({ sessionId, role, content, metadata }) {
  const authHeaders = await getAuthHeader();
  const res = await fetch(`${API_BASE}/api/db/save-chat`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...authHeaders,
    },
    body: JSON.stringify({ sessionId, role, content, metadata }),
  });
  return res.json();
}

export async function fetchUsageStats() {
  const authHeaders = await getAuthHeader();
  const res = await fetch(`${API_BASE}/api/db/usage`, {
    headers: { ...authHeaders },
  });
  return res.json();
}

/**
 * Civic Community Posts APIs
 */
export async function fetchPosts(category = 'all', search = '') {
  const params = new URLSearchParams();
  if (category && category !== 'all') params.append('category', category);
  if (search) params.append('search', search);

  const res = await fetch(`${API_BASE}/api/posts?${params.toString()}`);
  return res.json();
}

export async function fetchPostById(id) {
  const res = await fetch(`${API_BASE}/api/posts/${id}`);
  return res.json();
}

export async function analyzePostWithAI(text, mediaBase64 = null, mimeType = 'image/jpeg') {
  const authHeaders = await getAuthHeader();
  const res = await fetch(`${API_BASE}/api/ai/analyze-post`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...authHeaders,
    },
    body: JSON.stringify({ text, mediaBase64, mimeType }),
  });
  return res.json();
}

export async function createPost(postData) {
  const authHeaders = await getAuthHeader();
  const res = await fetch(`${API_BASE}/api/posts`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...authHeaders,
    },
    body: JSON.stringify(postData),
  });
  return res.json();
}

export async function voteOnPost(postId, vote_type = 'up') {
  const authHeaders = await getAuthHeader();
  const res = await fetch(`${API_BASE}/api/posts/${postId}/vote`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...authHeaders,
    },
    body: JSON.stringify({ vote_type }),
  });
  return res.json();
}

export async function checkValidity(postId, status) {
  const authHeaders = await getAuthHeader();
  const res = await fetch(`${API_BASE}/api/posts/${postId}/validity`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...authHeaders,
    },
    body: JSON.stringify({ status }),
  });
  return res.json();
}

export async function resolvePost(postId, resolution_note) {
  const authHeaders = await getAuthHeader();
  const res = await fetch(`${API_BASE}/api/posts/${postId}/resolve`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      ...authHeaders,
    },
    body: JSON.stringify({ resolution_note }),
  });
  return res.json();
}

export async function reportPost(postId, reason) {
  const authHeaders = await getAuthHeader();
  const res = await fetch(`${API_BASE}/api/posts/${postId}/report`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...authHeaders,
    },
    body: JSON.stringify({ reason }),
  });
  return res.json();
}
