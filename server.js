const http = require('http')
const https = require('https')

const GROQ_KEY = process.env.GROQ_KEY  // Key stored safely in Railway, not in code
const PORT = process.env.PORT || 3000

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
  'Content-Type': 'application/json'
}

const server = http.createServer((req, res) => {

  // Handle CORS preflight
  if (req.method === 'OPTIONS') {
    res.writeHead(204, CORS_HEADERS)
    res.end()
    return
  }

  // Health check
  if (req.method === 'GET' && req.url === '/') {
    res.writeHead(200, CORS_HEADERS)
    res.end(JSON.stringify({ status: 'FitForge Backend running ✅', version: '1.0' }))
    return
  }

  // Only allow POST to /chat
  if (req.method !== 'POST' || req.url !== '/chat') {
    res.writeHead(404, CORS_HEADERS)
    res.end(JSON.stringify({ error: 'Use POST /chat' }))
    return
  }

  let body = ''
  req.on('data', chunk => { body += chunk.toString() })
  req.on('end', () => {

    let parsed
    try {
      parsed = JSON.parse(body)
    } catch (e) {
      res.writeHead(400, CORS_HEADERS)
      res.end(JSON.stringify({ error: 'Invalid JSON' }))
      return
    }

    const payload = JSON.stringify({
      model: parsed.model || 'llama-3.3-70b-versatile',
      max_tokens: parsed.max_tokens || 1000,
      messages: parsed.messages || []
    })

    const options = {
      hostname: 'api.groq.com',
      path: '/openai/v1/chat/completions',
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${GROQ_KEY}`,
        'Content-Length': Buffer.byteLength(payload)
      }
    }

    const groqReq = https.request(options, groqRes => {
      let data = ''
      groqRes.on('data', chunk => { data += chunk })
      groqRes.on('end', () => {
        res.writeHead(groqRes.statusCode, CORS_HEADERS)
        res.end(data)
      })
    })

    groqReq.on('error', err => {
      res.writeHead(500, CORS_HEADERS)
      res.end(JSON.stringify({ error: err.message }))
    })

    groqReq.write(payload)
    groqReq.end()
  })
})

server.listen(PORT, () => {
  console.log(`✅ FitForge backend running on port ${PORT}`)
})
