import json, urllib.request, struct, concurrent.futures
from pathlib import Path
media=json.loads(Path('src/lib/projectMedia.json').read_text())
def inspect(url):
    with urllib.request.urlopen(urllib.request.Request(url,headers={'Range':'bytes=0-23'}),timeout=20) as response:
        header=response.read(24)
    if header[:3] != b'GIF': raise ValueError('Not GIF')
    w,h=struct.unpack('<HH',header[6:10]);return url,{'width':w,'height':h}
with concurrent.futures.ThreadPoolExecutor(max_workers=6) as pool:
    sizes=dict(pool.map(inspect,dict.fromkeys(u for urls in media.values() for u in urls)))
Path('src/lib/projectMediaSizes.json').write_text(json.dumps(sizes,indent=2)+'\n')
print('Recorded dimensions for',len(sizes),'animated assets')
