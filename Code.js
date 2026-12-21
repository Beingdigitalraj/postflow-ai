function doGet(e) {
  return handleRequest_(e, 'GET');
}

function doPost(e) {
  return handleRequest_(e, 'POST');
}

function handleRequest_(e, method) {
  var props = PropertiesService.getScriptProperties();
  var p = (e && e.parameter) || {};
  var body = {};

  if (e && e.postData && e.postData.contents) {
    try {
      body = JSON.parse(e.postData.contents);
    } catch (_) {
      body = {};
    }
  }

  var action = String(p.action || body.action || (method === 'GET' && p.prompt ? 'generate' : '') || '')
    .trim()
    .toLowerCase();

  if (!action || action === 'admin' || action === 'ping' || action === 'health') {
    var key = String(props.getProperty('GEMINI_API_KEY') || '').trim();
    var model = String(props.getProperty('GEMINI_MODEL') || 'gemini-2.5-flash').trim();
    return json({
      ok: true,
      service: 'postflow-ai',
      provider: 'google-gemini',
      keySet: Boolean(key),
      model: model,
      status: 'ready'
    });
  }

  if (action === 'generate' || action === 'gen') {
    var prompt = String(p.prompt || body.prompt || body.topic || body.text || '').trim();
    var system = String(p.system || body.system || 'You are a concise, helpful content assistant for Post Flow AI.').trim();
    var modelOverride = String(p.model || body.model || '').trim();
    var temp = typeof body.temperature === 'number' ? body.temperature : 0.7;

    if (!prompt) {
      return json({ ok: false, error: 'Missing prompt for generate action' });
    }

    var res = callGemini_(prompt, system, modelOverride, temp, props);
    return json(res);
  }

  return json({
    ok: false,
    error: 'Unknown action',
    receivedAction: action
  });
}

function callGemini_(prompt, system, modelOverride, temperature, props) {
  try {
    var apiKey = String(props.getProperty('GEMINI_API_KEY') || '').trim();
    var model = String(modelOverride || props.getProperty('GEMINI_MODEL') || 'gemini-2.5-flash').trim();

    if (!apiKey) {
      return { ok: false, error: 'Missing GEMINI_API_KEY in Script Properties' };
    }

    var url = 'https://generativelanguage.googleapis.com/v1beta/models/' +
      encodeURIComponent(model) + ':generateContent?key=' + encodeURIComponent(apiKey);

    var payload = {
      contents: [
        { role: 'user', parts: [{ text: prompt }] }
      ],
      generationConfig: {
        temperature: temperature
      }
    };

    if (system) {
      payload.systemInstruction = { parts: [{ text: system }] };
    }

    var resp = UrlFetchApp.fetch(url, {
      method: 'post',
      contentType: 'application/json',
      muteHttpExceptions: true,
      payload: JSON.stringify(payload)
    });

    var code = resp.getResponseCode();
    var raw = resp.getContentText();
    var data = {};
    try {
      data = JSON.parse(raw || '{}');
    } catch (_) {
      data = { raw: raw };
    }

    if (code < 200 || code >= 300) {
      return { ok: false, error: 'Gemini HTTP ' + code, detail: data };
    }

    var parts = (((data.candidates || [])[0] || {}).content || {}).parts || [];
    var text = parts.map(function (pt) { return pt && pt.text ? pt.text : ''; }).join('');

    return {
      ok: true,
      provider: 'google-gemini',
      model: model,
      text: text,
      content: text
    };
  } catch (err) {
    return { ok: false, error: String(err && err.message ? err.message : err) };
  }
}

function json(payload) {
  return ContentService
    .createTextOutput(JSON.stringify(payload))
    .setMimeType(ContentService.MimeType.JSON);
}
