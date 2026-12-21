#!/usr/bin/env bash
set -euo pipefail
DEP="AKfycbxgznYUKOkiMnly-KY0D5jI8x_FeOWn08yIe5yzy1pn_U6K0hoBr2Mfu11bWM3cU6zy"
EXEC="https://script.google.com/macros/s/$DEP/exec"

echo "Gemini key: https://aistudio.google.com/apikey"
read -rsp "Gemini API key paste karo (dikhegi nahi): " GEMINI_API_KEY; echo
[ "${#GEMINI_API_KEY}" -ge 20 ] || { echo "Key chhoti lag rahi hai."; exit 1; }
export GEMINI_API_KEY

GEMINI_MODEL="$(node - <<'JS'
const key = process.env.GEMINI_API_KEY;
const base = 'https://generativelanguage.googleapis.com/v1beta/';
const H = { 'x-goog-api-key': key, 'Content-Type': 'application/json' };
(async () => {
  const lr = await fetch(base + 'models?pageSize=200', { headers: H });
  const lj = await lr.json();
  if (!lr.ok) { console.error(lj?.error?.message || lr.status); process.exit(2); }
  const cands = (lj.models || [])
    .filter(m => (m.supportedGenerationMethods || []).includes('generateContent'))
    .map(m => m.name.replace(/^models\//, ''))
    .map(n => { const x = n.match(/^gemini-(\d+(?:\.\d+)?)-flash(-lite)?$/); return x ? { n, v: parseFloat(x[1]), lite: !!x[2] } : null; })
    .filter(Boolean)
    .sort((a, b) => b.v - a.v || a.lite - b.lite)
    .slice(0, 5);
  for (const c of cands) {
    const r = await fetch(base + 'models/' + c.n + ':generateContent', {
      method: 'POST', headers: H,
      body: JSON.stringify({ contents: [{ parts: [{ text: 'Reply OK' }] }], generationConfig: { maxOutputTokens: 50 } })
    });
    if (r.ok) { console.log(c.n); return; }
  }
  process.exit(3);
})().catch(() => process.exit(4));
JS
)"
echo "Selected model: $GEMINI_MODEL"

# Apps Script Editor -> Project Settings -> Script Properties mein:
# GEMINI_API_KEY = <key>
# GEMINI_MODEL   = <model>
curl -sSL "${EXEC}?action=admin"
echo ""
