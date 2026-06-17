const http = require('http');
const https = require('https');
const url = require('url');

const PORT = process.env.PORT || 8080;

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET,POST,OPTIONS',
  'Access-Control-Allow-Headers': '*'
};

function proxy(target, res) {
  const p = url.parse(target);
  const lib = p.protocol === 'https:' ? https : http;
  const opts = {
    hostname: p.hostname,
    port: p.port || (p.protocol === 'https:' ? 443 : 80),
    path: p.path,
    method: 'GET',
    headers: {
      'User-Agent': 'Mozilla/5.0 (Linux; Android 10) Chrome/120.0.0.0 Mobile Safari/537.36',
      'Accept': 'text/html,application/xhtml+xml,*/*;q=0.8',
      'Accept-Language': 'en-IN,en;q=0.9',
      'Accept-Encoding': 'identity',
      'Referer': 'https://stream.testuk.org/',
      'Origin': 'https://stream.testuk.org'
    },
    rejectUnauthorized: false
  };

  const req = lib.request(opts, (r) => {
    const headers = Object.assign({}, cors);
    if (r.headers['content-type']) headers['content-type'] = r.headers['content-type'];
    res.writeHead(r.statusCode, headers);
    r.pipe(res);
  });
  req.on('error', (e) => {
    res.writeHead(500, cors);
    res.end(JSON.stringify({ error: e.message }));
  });
  req.end();
}

http.createServer((req, res) => {
  if (req.method === 'OPTIONS') {
    res.writeHead(200, cors);
    res.end();
    return;
  }

  const q = url.parse(req.url, true);
  const path = q.pathname;

  console.log(new Date().toISOString(), req.method, path);

  // Health check
  if (path === '/' || path === '/health') {
    res.writeHead(200, { ...cors, 'Content-Type': 'application/json' });
    res.end(JSON.stringify({
      status: 'ok',
      name: 'Creative PW Proxy',
      message: '✅ Server chal raha hai!'
    }));
    return;
  }

  // Proxy any URL
  if (path === '/proxy' && q.query.url) {
    proxy(q.query.url, res);
    return;
  }

  // Open batch by ID
  if (path.startsWith('/batch/')) {
    const batchId = path.replace('/batch/', '').split('?')[0];
    const name = q.query.name || 'Batch';
    const target = 'https://stream.testuk.org/subjects?batchId=' + batchId + '&batchName=' + encodeURIComponent(name);
    proxy(target, res);
    return;
  }

  // Get batches list
  if (path === '/batches') {
    proxy('https://rarestudy.github.io/rarestudy/batches.json', res);
    return;
  }

  res.writeHead(404, cors);
  res.end(JSON.stringify({ error: 'Not found' }));

}).listen(PORT, '0.0.0.0', () => {
  console.log('=====================================');
  console.log('👑 Creative PW Proxy Server');
  console.log('✅ Port:', PORT);
  console.log('=====================================');
});

process.on('uncaughtException', (err) => {
  console.error('Error:', err.message);
});
