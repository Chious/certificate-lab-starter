import http from 'node:http';

export function connectionInfo(headers) {
  return {
    protocol: headers['x-lab-protocol'] ?? 'unknown',
    tlsVersion: headers['x-lab-tls'] || null,
    cipher: headers['x-lab-cipher'] || null,
    clientVerification: headers['x-lab-client-verify'] || 'NONE',
    clientSubject: headers['x-lab-client-subject'] || null,
    clientSerial: headers['x-lab-client-serial'] || null,
    upstream: 'HTTP (proxy → API)',
    time: new Date().toISOString(),
  };
}
const server = http.createServer((req, res) => {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'GET') { res.writeHead(405); return res.end('{}'); }
  if (req.url === '/api/health') return res.end(JSON.stringify({status: 'ok'}));
  if (req.url === '/api/connection') return res.end(JSON.stringify(connectionInfo(req.headers)));
  res.writeHead(404); res.end(JSON.stringify({error: 'not found'}));
});
server.listen(Number(process.env.PORT || 3000), '0.0.0.0');
