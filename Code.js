function doGet(e) {
  return json({
    ok: true,
    status: 'online',
    service: 'Post Flow AI',
    method: 'GET'
  });
}

function doPost(e) {
  try {
    const raw = (e && e.postData && e.postData.contents) ? e.postData.contents : '{}';
    const data = JSON.parse(raw);
    const action = String(data.action || '').trim().toLowerCase();

    if (action === 'ping' || action === 'health') {
      return json({
        ok: true,
        status: 'online',
        service: 'Post Flow AI',
        action: action
      });
    }

    if (action === 'generate') {
      const topic = String(data.topic || '').trim() || 'General Creator Topic';
      const lang = String(data.lang || data.writeLang || 'Hindi').trim();
      const fmt = String(data.format || 'Instagram Reel & Caption').trim();

      return json({
        ok: true,
        caption: `${topic} — ${fmt} (${lang})`,
        hashtags: '#PostFlowAI #Reels #ContentCreator',
        videoPrompt: `9:16 vertical reel for ${topic} in ${lang}`,
        ads: `Hook: ${topic}\nCTA: Save & share`
      });
    }

    return json({
      ok: false,
      error: 'Unknown action',
      receivedAction: action || null
    });
  } catch (err) {
    return json({
      ok: false,
      error: String(err && err.message ? err.message : err)
    });
  }
}

function json(payload) {
  return ContentService
    .createTextOutput(JSON.stringify(payload))
    .setMimeType(ContentService.MimeType.JSON);
}
