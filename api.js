import axios from "axios";

const API_BASE = "http://localhost:8000";

export async function uploadZoomAudio(audioFile) {
  const formData = new FormData();
  formData.append("file", audioFile);

  const res = await axios.post(`${API_BASE}/transcribe_audio`, formData, {
    headers: {
      "Content-Type": "multipart/form-data",
    },
  });

  return res.data; // { transcript: "..." }
}


export async function evaluateSystem(payload) {
  const res = await axios.post(`${API_BASE}/evaluate`, payload);
  return res.data;
}

export async function transcribeText(transcript) {
  const res = await axios.post(`${API_BASE}/transcribe`, { transcript });
  return res.data;
}

export async function summarizeTranscript(transcript) {
  const res = await axios.post(`${API_BASE}/summarize`, { transcript });
  return res.data;
}

export async function indexMeeting(docId, text, metadata = {}) {
  const res = await axios.post(`${API_BASE}/index`, {
    doc_id: docId,
    text,
    metadata,
  });
  return res.data;
}

export async function searchKB(query, k = 5) {
  const res = await axios.post(`${API_BASE}/search`, { query, k });
  return res.data;
}

export async function scheduleEvent(payload) {
  const res = await axios.post(`${API_BASE}/schedule`, payload);
  return res.data;
}
