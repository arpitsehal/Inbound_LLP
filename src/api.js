const API_URL = 'http://localhost:3001/api';

export const createSession = async (sessionId) => {
  const response = await fetch(`${API_URL}/sessions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ sessionId })
  });
  return response.json();
};

export const saveAnswer = async (answer) => {
  const response = await fetch(`${API_URL}/answers`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(answer)
  });
  return response.json();
};

export const submitSurvey = async (sessionId) => {
  const response = await fetch(`${API_URL}/sessions/${sessionId}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' }
  });
  return response.json();
};
