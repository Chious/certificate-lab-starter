import http from 'node:http';
import https from 'node:https';
import tls from 'node:tls';
import { readFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';

const TIMEOUT = 3500;
const profiles = new Set(['system', 'self', 'manual', 'step']);
const names = { lab: 'web.lab.test', wrong: 'wrong.lab.test' };
const err = e => ({ code: e.code || 'ERROR', message: e.message });
function peerChain(cert) {
  const list = [], seen = new Set();
  while (cert?.fingerprint256 && !seen.has(cert.fingerprint256) && list.length < 8) {
    seen.add(cert.fingerprint256);
    list.push({ subject: cert.subject, issuer: cert.issuer, serial: cert.serialNumber,
      fingerprint: cert.fingerprint256, validFrom: cert.valid_from, validTo: cert.valid_to, san: cert.subjectaltname || null });
    cert = cert.issuerCertificate;
  }
  return list;
}
// Diagnostic only: read presented certificate, never send application data on this socket.
function inspect(host, port, name) {
  return new Promise(resolve => {
    const socket = tls.connect({ host, port, servername: name, rejectUnauthorized: false });
    const finish = result => { clearTimeout(timer); socket.destroy(); resolve(result); };
    const timer = setTimeout(() => finish({ error: { code:'TIMEOUT', message:'TLS inspection timed out' } }), TIMEOUT);
    socket.once('error', e => finish({ error: err(e) }));
    socket.once('secureConnect', () => finish({ chain: peerChain(socket.getPeerCertificate(true)), tls: socket.getProtocol(), cipher: socket.getCipher()?.name, note: 'Peer metadata only; not a trust decision' }));
  });
}
function request(module, options) {
  return new Promise(resolve => {
    let timer;
    const finish = data => { clearTimeout(timer); resolve(data); };
    const req = module.request({ ...options, path: '/api/connection', method: 'GET', agent: false }, res => {
      let body = '';
      res.setEncoding('utf8');
      res.on('data', chunk => { body += chunk; if (body.length > 16384) req.destroy(new Error('Response too large')); });
      res.on('error', e => finish({ error: err(e) }));
      res.on('end', () => {
        let info = null; try { info = JSON.parse(body); } catch {}
        const accepted = res.statusCode === 200 && info && typeof info.protocol === 'string';
        finish({ status: res.statusCode, accepted: !!accepted, connection: accepted ? info : null });
      });
    });
    timer = setTimeout(() => req.destroy(Object.assign(new Error('Request timed out'), {code:'TIMEOUT'})), TIMEOUT);
    req.on('error', e => finish({ error: err(e) })); req.end();
  });
}
export async function probe({profile='system', target='lab', host='proxy', httpPort=80, httpsPort=443, trustDir=process.env.TRUST_DIR || '/trust', publicHost=process.env.LAB_PUBLIC_HOST || ''}={}) {
  if (!profiles.has(profile) || !['lab','wrong','public'].includes(target)) throw new Error('Unsupported probe option');
  const name = target === 'public' ? publicHost : names[target];
  if (!name || !/^[a-zA-Z0-9][a-zA-Z0-9.-]{0,252}$/.test(name)) throw new Error('Configure LAB_PUBLIC_HOST first');
  const base = { hostname: host, headers: {Host:name} };
  let ca, trustError;
  if (profile !== 'system') {
    try { ca = await readFile(`${trustDir}/${profile}.crt`); } catch { trustError = { code:'TRUST_NOT_READY', message:`${profile} public trust anchor not generated; run the corresponding lab command.` }; }
  }
  const [plain, presented, verified] = await Promise.all([
    request(http, {...base, port:httpPort}), inspect(host, httpsPort, name),
    trustError ? Promise.resolve({error:trustError}) : request(https, {...base, port:httpsPort, servername:name, ca, rejectUnauthorized:true, checkServerIdentity: (_, cert) => tls.checkServerIdentity(name,cert)})
  ]);
  return { observedAt:new Date().toISOString(), target:name, profile, http:plain, presented, https:verified, note:'Observer has no client certificate. Its trust store is not the browser trust store.' };
}
export function createObserver(options={}) {
  let active = false;
  return http.createServer(async (req,res) => {
    res.setHeader('Content-Type','application/json; charset=utf-8'); res.setHeader('Cache-Control','no-store');
    const send=(status,data)=>{res.writeHead(status);res.end(JSON.stringify(data));};
    const url = new URL(req.url,'http://observer');
    if (req.method !== 'GET' || url.pathname !== '/observer/probe') return send(404,{error:'not found'});
    if (active) return send(429,{error:'Probe in progress; retry shortly'});
    active=true;
    try { send(200,await probe({...options,profile:url.searchParams.get('trust') || 'system',target:url.searchParams.get('target') || 'lab'})); }
    catch(e) { send(400,{error:e.message}); } finally { active=false; }
  });
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) createObserver().listen(3100,'0.0.0.0');
