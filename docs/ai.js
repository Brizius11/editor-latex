// Altre AI, con la stessa forma di sample() di Claude: (messaggi, opzioni) -> {text, truncated}.
(function (root) {
  // Servizi con API in stile OpenAI (chat/completions)
  const PROVIDERS = {
    'OpenAI': 'https://api.openai.com/v1', 'Google Gemini': 'https://generativelanguage.googleapis.com/v1beta/openai', 'OpenRouter': 'https://openrouter.ai/api/v1',
    'Mistral': 'https://api.mistral.ai/v1', 'Groq': 'https://api.groq.com/openai/v1', 'Ollama (sul tuo computer)': 'http://localhost:11434/v1', 'Altro servizio compatibile': '',
  };
  const fail = (code, message, text) => ({ code, message, text });
  const okUrl = u => { try { const x = new URL(u); return x.protocol === 'https:' || x.protocol === 'http:' && /^(localhost|127\.0\.0\.1|\[::1\])$/.test(x.hostname); } catch { return false; } };
  const head = c => ({ 'content-type': 'application/json', ...(c.key ? { authorization: 'Bearer ' + c.key } : {}) });
  const dataUrl = b => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = no; r.readAsDataURL(b); });
  async function check(r) {
    if (r.ok) return r; let d = ''; try { const j = await r.json(); d = j.error?.message || (Array.isArray(j) && j[0]?.error?.message) || j.message || ''; } catch { }
    throw fail(r.status === 401 || r.status === 403 ? 'bad_key' : r.status === 429 ? 'api_limit' : r.status === 413 ? 'prompt_too_large' : 'api_error', `${r.status} ${d}`.trim().slice(0, 300));
  }
  const call = async (url, o) => { try { return await fetch(url, o); } catch (e) { throw o.signal?.aborted ? fail('cancelled', '') : fail('api_unreachable', String(e)); } };
  async function models(c) { const j = await (await check(await call(c.base + '/models', { headers: head(c) }))).json(); return (j.data || []).map(m => String(m.id).replace(/^models\//, '')).sort(); }
  function api(cfg) {
    const f = async (input, { signal, onText, images } = {}) => {
      const messages = input.map(m => ({ ...m })); if (images) { const m = messages.at(-1); m.content = [{ type: 'text', text: m.content }, { type: 'image_url', image_url: { url: await dataUrl(images) } }]; }
      if (messages.length > 1) messages[0].role = 'system';
      const r = await check(await call(cfg.base + '/chat/completions', { method: 'POST', signal, headers: head(cfg), body: JSON.stringify({ model: cfg.model, messages, stream: true }) }));
      let text = '', buf = '', end = ''; const D = new TextDecoder(), rd = r.body.getReader();
      const eat = l => { if (!l.startsWith('data:')) return; const d = l.slice(5).trim(); if (!d || d === '[DONE]') return; let j; try { j = JSON.parse(d); } catch { return; } if (j.error) throw fail('api_error', String(j.error.message || '').slice(0, 300), text); const c = j.choices?.[0]; end = c?.finish_reason || end; const t = c?.delta?.content; if (t) { text += t; onText && onText({ text, delta: t }); } };
      try { for (; ;) { const { done, value } = await rd.read(); buf += done ? '\n' : D.decode(value, { stream: true }); const L = buf.split('\n'); buf = L.pop(); L.forEach(l => eat(l.trim())); if (done) break; } }
      catch (e) { throw e.code && typeof e.code === 'string' ? e : fail(signal?.aborted ? 'cancelled' : 'api_unreachable', String(e), text); }
      if (!text.trim()) throw fail('empty_completion', ''); return { text, truncated: end === 'length' };
    };
    f.limits = async () => ({ images: { mediaTypes: ['image/png', 'image/jpeg', 'image/webp'] } }); return f;
  }
  // Copia e incolla: show(prompt, consegna) disegna i passaggi; consegna(testo) riceve la risposta incollata
  function manual(show) {
    return (input, { signal } = {}) => new Promise((ok, no) => {
      const prompt = input.map((m, i) => i && i < input.length - 1 ? `[${m.role === 'user' ? 'Richiesta' : 'Risposta'} precedente]\n${m.content}` : m.content).join('\n\n');
      signal?.addEventListener('abort', () => no(fail('cancelled', ''))); show(prompt, text => ok({ text, truncated: false }));
    });
  }
  root.OtherAI = { PROVIDERS, okUrl, models, api, manual };
})(typeof self !== 'undefined' ? self : globalThis);
