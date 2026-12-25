from storage import *
import hashlib,datetime as dt
from cryptography import x509
from cryptography.x509.oid import NameOID, ExtendedKeyUsageOID
from cryptography.hazmat.primitives import serialization, hashes
from cryptography.hazmat.primitives.asymmetric import rsa,padding
from cryptography.hazmat.primitives.serialization.pkcs7 import load_der_pkcs7_certificates
sha=lambda b:hashlib.sha256(b).digest()
sig='\x05DigitalSignature'
def digest(st):
 return sha(b''.join(st[n] for n in sorted(st,key=lambda k:enc(k).encode('utf-16le')) if n!=sig)+cls)
def num(n):return n.to_bytes(max(1,(n.bit_length()+7)//8),'big')
def tag(t,b):return bytes([t])+(bytes([len(b)]) if len(b)<128 else bytes([128+len(num(len(b)))])+num(len(b)))+b
def seq(*a):return tag(48,b''.join(a))
def dset(*a):return tag(49,b''.join(sorted(a)))
def integer(n):
 raw=num(n);return tag(2,(b'\x00' if raw[0]&128 else b'')+raw)
def octets(b):return tag(4,b)
def obj(s):return tag(6,bytes.fromhex(s))
def a0(b):return tag(160,b)
alg=seq(obj('608648016503040201'),tag(5,b''))
msi=obj('2b06010401823702011e')
spc=obj('2b060104018237020104')
def indirect(d):
 sip=seq(integer(1),octets(bytes.fromhex('f1100c0000000000c000000000000046')),integer(0),integer(0),integer(0),integer(0),integer(0))
 return seq(msi,sip)+seq(alg,octets(d))
assert sha(indirect(bytes.fromhex('7a45b1cc8e2cf7cdb5c2e3d5e6ce141e6b0d42b4adaf1b79daf55def67ee3653'))).hex()=='698288472286219a09b436458cc3ce51b4ab37c88a3042e67ac67d7e638a985a'
def sign(st):
 key=rsa.generate_private_key(public_exponent=65537,key_size=3072)
 name=x509.Name([x509.NameAttribute(NameOID.COMMON_NAME,'Codex Glass - Local Test Signing (Untrusted)')])
 today=dt.datetime.now(dt.timezone.utc)
 cert=(x509.CertificateBuilder().subject_name(name).issuer_name(name).public_key(key.public_key())
 .serial_number(x509.random_serial_number()).not_valid_before(today-dt.timedelta(days=1)).not_valid_after(today+dt.timedelta(days=365))
 .add_extension(x509.BasicConstraints(ca=False,path_length=None),critical=True)
 .add_extension(x509.KeyUsage(True,False,False,False,False,False,False,False,False),critical=True)
 .add_extension(x509.ExtendedKeyUsage([ExtendedKeyUsageOID.CODE_SIGNING]),critical=False)
 .add_extension(x509.SubjectKeyIdentifier.from_public_key(key.public_key()),critical=False)
 .sign(key,hashes.SHA256()))
 data=indirect(digest(st))
 attrs=dset(seq(obj('2a864886f70d010903'),dset(spc)),seq(obj('2a864886f70d010904'),dset(octets(sha(data)))),seq(obj('2b06010401823702010b'),dset(seq(obj('2b060104018237020115')))))
 signature=key.sign(attrs,padding.PKCS1v15(),hashes.SHA256())
 signer=seq(integer(1),seq(cert.issuer.public_bytes(),integer(cert.serial_number)),alg,b'\xa0'+attrs[1:],seq(obj('2a864886f70d010101'),tag(5,b'')),octets(signature))
 der=seq(obj('2a864886f70d010702'),a0(seq(integer(1),dset(alg),seq(spc,a0(seq(data))),a0(cert.public_bytes(serialization.Encoding.DER)),dset(signer))))
 st[sig]=der
 cert.public_key().verify(signature,attrs,padding.PKCS1v15(),hashes.SHA256())
 Path('signature.der').write_bytes(der);Path('content.der').write_bytes(data)
 Path('attributes.der').write_bytes(attrs);Path('signature.bin').write_bytes(signature)
 Path('pub.pem').write_bytes(cert.public_key().public_bytes(serialization.Encoding.PEM,serialization.PublicFormat.SubjectPublicKeyInfo))
 print('SHA-256 test certificate',cert.fingerprint(hashes.SHA256()).hex())
 return st
if __name__=='__main__':
 from package import st
 out=cfb(sign(st))
 final=read(out);assert seq(indirect(digest(final))) in final[sig]
 Path('../CodexGlass-Setup-0.1.8-x64.msi').write_bytes(out)
 print('MSI',len(out),sha(out).hex())
