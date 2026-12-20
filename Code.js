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

    if (action === 'admin') {
      const expected = PropertiesService.getScriptProperties().getProperty('ADMIN_PASS') || '';
      const pass = String(data.pass || '');
      if (!expected || pass !== expected) {
        return json({ ok: false, error: 'Invalid admin password' });
      }
      return json({ ok: true, role: 'admin' });
    }

    function callOpenRouterGenerate(payload) {
      const props = PropertiesService.getScriptProperties();
      const apiKey = String(
        props.getProperty('OPENROUTER_API_KEY') ||
        payload.openrouterKey ||
        payload.apiKey ||
        ''
      ).trim();
      if (!apiKey) {
        return { ok: false, error: 'Missing OPENROUTER_API_KEY in ScriptProperties' };
      }

      const model = String(
        payload.model ||
        props.getProperty('OPENROUTER_MODEL') ||
        'openrouter/free'
      ).trim();

      const prompt = String(
        payload.prompt ||
        payload.topic ||
        payload.text ||
        ''
      ).trim();
      if (!prompt) {
        return { ok: false, error: 'Missing prompt for generate action' };
      }

      const messages = Array.isArray(payload.messages) && payload.messages.length
        ? payload.messages
        : [
            { role: 'system', content: String(payload.system || 'You are a concise, helpful content assistant for Post Flow AI.') },
            { role: 'user', content: prompt }
          ];

      try {
        const res = UrlFetchApp.fetch('https://openrouter.ai/api/v1/chat/completions', {
          method: 'post',
          contentType: 'application/json',
          muteHttpExceptions: true,
          headers: {
            'Authorization': 'Bearer ' + apiKey,
            'HTTP-Referer': String(props.getProperty('APP_REFERER') || 'https://github.com/Beingdigitalraj/postflow-ai'),
            'X-Title': 'Post Flow AI'
          },
          payload: JSON.stringify({
            model: model,
            messages: messages,
            temperature: typeof payload.temperature === 'number' ? payload.temperature : 0.7
          })
        });

        const code = res.getResponseCode();
        const rawText = res.getContentText() || '';
        let parsed = null;
        try {
          parsed = JSON.parse(rawText);
        } catch (parseErr) {
          return {
            ok: false,
            error: 'OpenRouter returned non-JSON response',
            status: code,
            raw: rawText.slice(0, 400)
          };
        }

        if (code < 200 || code >= 300 || parsed.error) {
          return {
            ok: false,
            error: (parsed.error && parsed.error.message) || ('OpenRouter HTTP ' + code),
            status: code,
            model: model
          };
        }

        const content =
          parsed &&
          parsed.choices &&
          parsed.choices[0] &&
          parsed.choices[0].message &&
          parsed.choices[0].message.content
            ? String(parsed.choices[0].message.content)
            : '';

        return {
          ok: true,
          provider: 'openrouter',
          model: parsed.model || model,
          content: content,
          text: content
        };
      } catch (err) {
        return {
          ok: false,
          error: 'OpenRouter request failed: ' + (err && err.message ? err.message : String(err))
        };
      }
    }

    if (action === 'generate') {
      const result = callOpenRouterGenerate(data);
      return json(result);
    }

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


function json(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}
