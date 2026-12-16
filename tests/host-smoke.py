#!/usr/bin/env python3
"""Optional host integration test: Node, Nginx, OpenSSL and curl; no Docker.
Uses a temporary directory and random loopback ports; never touches runtime/.
"""
import os, shutil, socket, subprocess, tempfile, time
from pathlib import Path
import json

ROOT = Path(__file__).resolve().parents[1]
os.environ["NO_PROXY"] = "*"
os.environ["no_proxy"] = "*"

def run(*args, **kw):
    p = subprocess.run(args, text=True, capture_output=True, **kw)
    if p.returncode: raise RuntimeError(f"Command failed: {args}: {p.stderr}")
    return p.stdout

def port():
    with socket.socket() as s:
        s.bind(('127.0.0.1', 0)); return s.getsockname()[1]

def wait(url):
    for _ in range(60):
        if subprocess.run(['curl','-fsS',url], capture_output=True).returncode == 0: return
        time.sleep(.1)
    raise AssertionError(f'Not reachable: {url}')

def fail(*args):
    p = subprocess.run(args, capture_output=True)
    assert p.returncode != 0, f'Unexpected success: {args}'

with tempfile.TemporaryDirectory(prefix='certlab-test-') as td:
    d = Path(td); shutil.copytree(ROOT/'scripts',d/'scripts')
    # Disposable test-only password in a protected temporary directory.
    pw=d/'test-password'; pw.write_text('lab-test-passphrase\n'); pw.chmod(0o600)
    run('bash', str(d/'scripts/pki.sh'), 'init', env={**os.environ,'LAB_ROOT_PASSWORD_FILE':str(pw)})
    run('bash', str(d/'scripts/pki.sh'), 'self')
    run('bash', str(d/'scripts/pki.sh'), 'server','web.lab.test','7')
    run('bash', str(d/'scripts/pki.sh'), 'client','edge-01','7')
    run('bash', str(d/'scripts/pki.sh'), 'client','edge-02','7')
    pki = d/'runtime/pki'; root = pki/'root/root.crt'; server = pki/'server/web.lab.test'; edge = pki/'clients/edge-01'
    trust = d/'observer-trust'; trust.mkdir(); shutil.copy(root,trust/'manual.crt'); shutil.copy(pki/'self/fullchain.pem',trust/'self.crt')
    (pki/'root/root.key').rename(d/'offline-root.key')
    before=run('openssl','x509','-in',str(server/'cert.pem'),'-noout','-serial')
    run('bash',str(d/'scripts/pki.sh'),'server','web.lab.test','7')
    after=run('openssl','x509','-in',str(server/'cert.pem'),'-noout','-serial'); assert before!=after
    print('PASS: two-tier CA, server/client purpose, leaf renewal without root key')
    api, hp, sp = port(),port(),port()
    node = subprocess.Popen(['node',str(ROOT/'server/server.mjs')],env={**os.environ,'PORT':str(api)},stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
    nginx=None
    try:
        wait(f'http://127.0.0.1:{api}/api/health')
        routes=(ROOT/'nginx/routes.conf').read_text().replace('/usr/share/nginx/html',str(ROOT/'web')).replace('http://api:3000',f'http://127.0.0.1:{api}')
        (d/'routes.inc').write_text(routes)
        (d/'challenge').mkdir()
        def launch(mode, certdir=server):
            global nginx
            if nginx: nginx.terminate(); nginx.wait(timeout=5)
            body=(ROOT/f'nginx/{mode}.conf').read_text().replace('listen 80 ',f'listen 127.0.0.1:{hp} ').replace('listen 443 ',f'listen 127.0.0.1:{sp} ').replace('/etc/nginx/conf.d/routes.inc',str(d/'routes.inc')).replace('/var/www/acme',str(d/'challenge')).replace('/etc/lab/tls/fullchain.pem',str(certdir/'fullchain.pem')).replace('/etc/lab/tls/privkey.pem',str(certdir/'privkey.pem')).replace('/etc/lab/tls/client-ca.pem',str(root))
            conf=d/'nginx.conf'
            # Master and workers run as current user. A root process otherwise drops to nobody.
            user='user root;\n' if os.getuid()==0 else ''
            conf.write_text(user+f'pid {d}/nginx.pid; error_log {d}/error.log; events {{}} http {{ access_log off; {body} }}')
            run('nginx','-t','-c',str(conf),'-p',str(d))
            nginx=subprocess.Popen(['nginx','-c',str(conf),'-p',str(d),'-g','daemon off;'], stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
            for _ in range(50):
                try:
                    with socket.create_connection(('127.0.0.1',hp),timeout=.1): break
                except OSError: time.sleep(.1)
            else: raise AssertionError('Nginx not listening')
        http=f'http://127.0.0.1:{hp}/api/connection'; https=f'https://web.lab.test:{sp}/api/connection'; resolve=f'web.lab.test:{sp}:127.0.0.1'
        def observe(profile='system',target='lab'):
            js = f'import {{probe}} from {json.dumps((ROOT/"observer/observer.mjs").as_uri())}; console.log(JSON.stringify(await probe({{host:"127.0.0.1",httpPort:{hp},httpsPort:{sp},trustDir:{json.dumps(str(trust))},profile:{json.dumps(profile)},target:{json.dumps(target)}}})));'
            return json.loads(run('node','--input-type=module','-e',js))
        launch('http'); assert json.loads(run('curl','-fsS',http))['protocol']=='http'
        result=observe(); assert result['http']['accepted'] and not result['https'].get('accepted',False)
        print('PASS: HTTP through Nginx; Observer HTTP-only')
        launch('tls',pki/'self'); fail('curl','-fsS','--resolve',resolve,https)
        assert json.loads(run('curl','-fsS','--resolve',resolve,'--cacert',str(pki/'self/fullchain.pem'),https))['protocol']=='https'
        result=observe(); assert result['presented']['chain'] and not result['https'].get('accepted',False)
        assert observe('self')['https']['accepted']
        print('PASS: self-signed untrusted / explicitly trusted; Observer distinguishes metadata and trust')
        launch('tls'); args=('curl','-fsS','--resolve',resolve,'--cacert',str(root))
        result=json.loads(run(*args,https)); assert result['protocol']=='https' and result['tlsVersion']
        fail('curl','-fsS','--resolve',f'wrong.lab.test:{sp}:127.0.0.1','--cacert',str(root),f'https://wrong.lab.test:{sp}/api/connection')
        fail('curl','-fsS','--resolve',resolve,'--cacert',str(pki/'self/fullchain.pem'),https)
        result=observe('manual'); assert result['https']['accepted'] and len(result['presented']['chain'])>=2
        assert not observe('manual','wrong')['https'].get('accepted',False)
        assert not observe('self')['https'].get('accepted',False)
        assert observe('step')['https']['error']['code']=='TRUST_NOT_READY'
        observed_before=result['presented']['chain'][0]['fingerprint']
        print('PASS: private TLS and negative hostname / trust checks; Observer chain and missing trust anchor')
        def served_serial():
            conn=subprocess.run(['openssl','s_client','-connect',f'127.0.0.1:{sp}','-servername','web.lab.test'],input='',text=True,capture_output=True,check=True)
            return run('openssl','x509','-noout','-serial',input=conn.stdout)
        old=served_serial()
        run('bash',str(d/'scripts/pki.sh'),'server','web.lab.test','7')
        run('nginx','-s','reload','-c',str(d/'nginx.conf'),'-p',str(d))
        for _ in range(50):
            if served_serial()!=old: break
            time.sleep(.1)
        else: raise AssertionError('Reload did not present new serial')
        assert json.loads(run(*args,https))['protocol']=='https'
        assert observe('manual')['presented']['chain'][0]['fingerprint']!=observed_before
        print('PASS: Nginx reload serves a new leaf without changing client trust; Observer fingerprint changes')
        launch('mtls'); fail(*args,https); fail('curl','-fsS',http)
        result=json.loads(run(*args,'--cert',str(edge/'fullchain.pem'),'--key',str(edge/'privkey.pem'),'-H','X-Lab-Client-Subject: fake',https)); assert result['clientVerification']=='SUCCESS' and 'edge-01' in result['clientSubject'] and 'fake' not in result['clientSubject']
        fail(*args,'--cert',str(server/'fullchain.pem'),'--key',str(server/'privkey.pem'),https)
        result=observe('manual'); assert not result['https'].get('accepted',False) and result['http']['status']==403
        print('PASS: mTLS valid client, no client, HTTP bypass, spoofed header, wrong EKU; Observer no-client refusal')
        nginx.terminate(); nginx.wait(timeout=5); nginx=None
        result=observe('manual'); assert result['http'].get('error') and result['https'].get('error')
        print('PASS: Observer reports target outage')
    finally:
        if nginx: nginx.terminate(); nginx.wait(timeout=5)
        node.terminate(); node.wait(timeout=5)
