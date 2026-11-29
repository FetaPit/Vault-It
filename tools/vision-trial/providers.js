// Two providers behind one call: ask(images, prompt, tool) -> { result, ms, inTokens, outTokens, raw }.
// Keys come from environment variables only (ANTHROPIC_API_KEY, SCALEWAY_API_KEY). Nothing is read from or written to the repo.
'use strict'
const jsonFromText = (txt) => { const m = String(txt || '').match(/\{[\s\S]*\}/); if (!m) return null; try { return JSON.parse(m[0]) } catch { return null } }

function anthropic({ model = process.env.VISION_MODEL || 'claude-sonnet-5-5', key = process.env.ANTHROPIC_API_KEY, fetchImpl = fetch } = {}) {
  return { name: 'anthropic', model, configured: !!key,
    async ask(images, prompt, tool) {   // mirrors the production request exactly: tools, no forced tool_choice, max_tokens 4096
      const t0 = Date.now()
      const r = await fetchImpl('https://api.anthropic.com/v1/messages', { method: 'POST',
        headers: { 'x-api-key': key, 'anthropic-version': '2023-06-01', 'content-type': 'application/json' },
        body: JSON.stringify({ model, max_tokens: 4096, tools: [tool], messages: [{ role: 'user', content: [
          ...images.map((im) => ({ type: 'image', source: { type: 'base64', media_type: im.media_type, data: im.data } })), { type: 'text', text: prompt }] }] }) })
      const ms = Date.now() - t0
      if (!r.ok) return { error: 'http ' + r.status, ms }
      const j = await r.json()
      const result = (j.content || []).find((c) => c.type === 'tool_use')?.input ?? jsonFromText((j.content || []).filter((c) => c.type === 'text').map((c) => c.text).join('\n'))
      return { result, ms, inTokens: j.usage?.input_tokens ?? null, outTokens: j.usage?.output_tokens ?? null }
    } }
}

// Scaleway Generative APIs are OpenAI-compatible. Confirm the model id against GET <base>/models once the key exists.
function scaleway({ model = process.env.SCALEWAY_MODEL || 'mistral-small-3.2-24b-instruct-2506', key = process.env.SCALEWAY_API_KEY,
  base = process.env.SCALEWAY_BASE_URL || 'https://api.scaleway.ai/v1', fetchImpl = fetch } = {}) {
  return { name: 'scaleway', model, configured: !!key,
    async ask(images, prompt, tool) {
      const t0 = Date.now()
      const r = await fetchImpl(base + '/chat/completions', { method: 'POST',
        headers: { authorization: 'Bearer ' + key, 'content-type': 'application/json' },
        body: JSON.stringify({ model, max_tokens: 4096, temperature: 0,
          tools: [{ type: 'function', function: { name: tool.name, description: tool.description, parameters: tool.input_schema } }],
          messages: [{ role: 'user', content: [
            ...images.map((im) => ({ type: 'image_url', image_url: { url: `data:${im.media_type};base64,${im.data}` } })), { type: 'text', text: prompt }] }] }) })
      const ms = Date.now() - t0
      if (!r.ok) return { error: 'http ' + r.status, ms }
      const j = await r.json(), msg = j.choices?.[0]?.message
      let result = null
      const args = msg?.tool_calls?.[0]?.function?.arguments
      if (args) { try { result = JSON.parse(args) } catch { result = jsonFromText(args) } }
      if (!result) result = jsonFromText(msg?.content)   // same JSON-in-text fallback the production function has
      return { result, ms, inTokens: j.usage?.prompt_tokens ?? null, outTokens: j.usage?.completion_tokens ?? null }
    } }
}
module.exports = { anthropic, scaleway }
