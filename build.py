"""Build a double-clickable offline edition from original plates and recordings."""
from pathlib import Path
import base64,json,subprocess,shutil
root = Path(__file__).resolve().parent
src, prod, assets = root/'src',root/'production',root/'assets'
assets.mkdir(exist_ok=True)
def inline(path,mime):
    return 'data:'+mime+';base64,'+base64.b64encode(path.read_bytes()).decode('ascii')
def read(name):
    return (src/name).read_text(encoding='utf-8')
media={}
for p in sorted((prod/'plates').glob('*.png')):
    out=assets/(p.stem+'.webp')
    if not out.exists() or p.stat().st_mtime>out.stat().st_mtime:
        subprocess.run(['ffmpeg','-loglevel','error','-y','-i',str(p),'-c:v','libwebp','-quality','96','-compression_level','4',str(out)],check=True)
    media[p.stem]=inline(out,'image/webp')
for wav in sorted((prod/'foley').glob('*.wav')):
    out = assets/(wav.stem+'.mp3')
    if not out.exists() or wav.stat().st_mtime>out.stat().st_mtime:
        subprocess.run(['ffmpeg','-v','error','-y','-i',str(wav),'-c:a','libmp3lame','-q:a','2',str(out)],check=True)
    media[wav.stem]=inline(out,'audio/mpeg')
doc=read('screen.html')
for key,value in [('style',read('style.css')),('plan',read('plan.svg')),('cover',media['lit']),('media',json.dumps(media,separators=(',',':'))),('scene',read('scene.js')),('audio',read('audio.js')),('weather',read('weather.js')),('game',read('game.js'))]:
    doc=doc.replace('@@'+key+'@@',value)
assert '@@' not in doc
(root/'index.html').write_text(doc,encoding='utf8')
print('index.html', (root/'index.html').stat().st_size)
