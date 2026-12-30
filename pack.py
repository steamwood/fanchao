"""Rebuild and verify the compact offline zip. No server or network access."""
from pathlib import Path
from hashlib import sha256
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED
from io import BytesIO
import sys

root=Path(__file__).resolve().parent
dest=root.parent / '交钥匙-离线版.zip'
files=['index.html','先读我.txt']
out=BytesIO()
with ZipFile(out,'w') as z:
    for name in files:
        member=ZipInfo('交钥匙/'+name, date_time=(2026,12,30,0,0,0))
        member.compress_type=ZIP_DEFLATED
        member.external_attr=0o644<<16
        z.writestr(member,(root/name).read_bytes(),compresslevel=7)
if dest.exists() and dest.read_bytes()!=out.getvalue():
    sys.exit('同名文件内容不同，请先保留上一个版本。')
if not dest.exists():
    with dest.open('xb') as f:
        f.write(out.getvalue())
with ZipFile(dest) as z:
    assert z.testzip() is None
    assert z.namelist()==['交钥匙/'+f for f in files]
    for f in files:
        assert (root/f).read_bytes()==z.read('交钥匙/'+f)
for p in [root/'index.html',dest]:
    print(sha256(p.read_bytes()).hexdigest(),p.stat().st_size,p.name)

