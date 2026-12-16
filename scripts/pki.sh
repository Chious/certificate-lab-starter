#!/usr/bin/env bash
set -euo pipefail
umask 077
cd "$(dirname "$0")/.."
p=runtime/pki
mkdir -p "$p"/{root,issuing,server,clients,self}
case ${1:-} in
  init)
    [[ ! -e $p/root/root.key && ! -e $p/root/root.crt && ! -e $p/issuing/ca.key && ! -e $p/issuing/ca.crt ]] || { echo 'CA exists; refusing overwrite' >&2; exit 1; }
    passout=(); passin=()
    if [[ -n ${LAB_ROOT_PASSWORD_FILE:-} ]]; then
      [[ -r $LAB_ROOT_PASSWORD_FILE ]] || exit 1
      passout=(-pass "file:$LAB_ROOT_PASSWORD_FILE")
      passin=(-passin "file:$LAB_ROOT_PASSWORD_FILE")
    fi
    openssl genpkey -algorithm RSA -pkeyopt rsa_keygen_bits:3072 -aes-256-cbc "${passout[@]}" -out "$p/root/root.key"
    openssl req -new -x509 -key "$p/root/root.key" "${passin[@]}" -sha256 -days 3650 -subj '/CN=Lab Root CA' \
      -addext 'basicConstraints=critical,CA:TRUE,pathlen:1' -addext 'keyUsage=critical,keyCertSign,cRLSign' -addext 'subjectKeyIdentifier=hash' -out "$p/root/root.crt"
    openssl genpkey -algorithm RSA -pkeyopt rsa_keygen_bits:3072 -out "$p/issuing/ca.key"
    openssl req -new -key "$p/issuing/ca.key" -subj '/CN=Lab Issuing CA' -out "$p/issuing/ca.csr"
    cat > "$p/issuing/extensions.cnf" <<'EXT'
basicConstraints=critical,CA:TRUE,pathlen:0
keyUsage=critical,keyCertSign,cRLSign
subjectKeyIdentifier=hash
authorityKeyIdentifier=keyid,issuer
EXT
    openssl x509 -req -in "$p/issuing/ca.csr" -CA "$p/root/root.crt" -CAkey "$p/root/root.key" "${passin[@]}" -set_serial "0x$(openssl rand -hex 16)" -days 1825 -sha256 -extfile "$p/issuing/extensions.cnf" -out "$p/issuing/ca.crt"
    echo 'Root key is encrypted; move it to offline storage before continuing.'
    ;;
  self)
    openssl req -new -x509 -newkey rsa:2048 -nodes -sha256 -days 7 -subj '/CN=web.lab.test' \
      -addext 'basicConstraints=critical,CA:FALSE' -addext 'keyUsage=critical,digitalSignature,keyEncipherment' -addext 'extendedKeyUsage=serverAuth' -addext 'subjectAltName=DNS:web.lab.test' \
      -keyout "$p/self/privkey.pem" -out "$p/self/fullchain.pem"
    ;;
  server|client)
    kind=$1; name=${2:-web.lab.test}; days=${3:-7}
    [[ $name =~ ^[a-zA-Z0-9][a-zA-Z0-9.-]{0,62}$ && $days =~ ^[1-9][0-9]*$ && $days -le 90 ]] || { echo 'Invalid name or days (1–90)' >&2; exit 1; }
    if [[ $kind == server ]]; then
      dir=$p/server/$name; usage=serverAuth; san="DNS:$name"
      # Only DNS SAN in this lab. IP SAN is a separate exercise.
    else
      dir=$p/clients/$name; usage=clientAuth; san="URI:urn:certificate-lab:device:$name"
    fi
    mkdir -p "$dir"
    openssl genpkey -algorithm RSA -pkeyopt rsa_keygen_bits:2048 -out "$dir/privkey.pem"
    openssl req -new -key "$dir/privkey.pem" -subj "/CN=$name" -out "$dir/request.csr"
    printf 'basicConstraints=critical,CA:FALSE\nkeyUsage=critical,digitalSignature,keyEncipherment\nextendedKeyUsage=%s\nsubjectAltName=%s\nsubjectKeyIdentifier=hash\nauthorityKeyIdentifier=keyid,issuer\n' "$usage" "$san" > "$dir/extensions.cnf"
    openssl x509 -req -in "$dir/request.csr" -CA "$p/issuing/ca.crt" -CAkey "$p/issuing/ca.key" -set_serial "0x$(openssl rand -hex 16)" -days "$days" -sha256 -extfile "$dir/extensions.cnf" -out "$dir/cert.pem"
    cat "$dir/cert.pem" "$p/issuing/ca.crt" > "$dir/fullchain.pem"
    openssl verify -purpose "ssl${kind}" -CAfile "$p/root/root.crt" -untrusted "$p/issuing/ca.crt" "$dir/cert.pem"
    ;;
  p12)
    name=${2:-edge-01}; [[ $name =~ ^[a-zA-Z0-9][a-zA-Z0-9.-]{0,62}$ ]] || exit 1
    dir=$p/clients/$name
    openssl pkcs12 -export -inkey "$dir/privkey.pem" -in "$dir/cert.pem" -certfile "$p/issuing/ca.crt" -name "$name" -out "$dir/$name.p12"
    ;;
  *) echo 'Usage: pki.sh init|self|server NAME DAYS|client NAME DAYS|p12 NAME'; exit 2;;
esac
