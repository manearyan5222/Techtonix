import { supabase } from './supabase';

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000';

async function getAuthHeader() {
  const { data: { session } } = await supabase.auth.getSession();
  return session ? { Authorization: `Bearer ${session.access_token}` } : {};
}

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
      ...authHeaders
    },
    body: JSON.stringify({ text, mediaBase64, mimeType })
  });
  return res.json();
}

export async function createPost(postData) {
  const authHeaders = await getAuthHeader();
  const res = await fetch(`${API_BASE}/api/posts`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...authHeaders
    },
    body: JSON.stringify(postData)
  });
  return res.json();
}

export async function voteOnPost(postId, vote_type = 'up') {
  const authHeaders = await getAuthHeader();
  const res = await fetch(`${API_BASE}/api/posts/${postId}/vote`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...authHeaders
    },
    body: JSON.stringify({ vote_type })
  });
  return res.json();
}

export async function checkValidity(postId, status) {
  const authHeaders = await getAuthHeader();
  const res = await fetch(`${API_BASE}/api/posts/${postId}/validity`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...authHeaders
    },
    body: JSON.stringify({ status })
  });
  return res.json();
}

export async function resolvePost(postId, resolution_note) {
  const authHeaders = await getAuthHeader();
  const res = await fetch(`${API_BASE}/api/posts/${postId}/resolve`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      ...authHeaders
    },
    body: JSON.stringify({ resolution_note })
  });
  return res.json();
}

export async function reportPost(postId, reason) {
  const authHeaders = await getAuthHeader();
  const res = await fetch(`${API_BASE}/api/posts/${postId}/report`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...authHeaders
    },
    body: JSON.stringify({ reason })
  });
  return res.json();
}
