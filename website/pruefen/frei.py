# Ersatz für das Freistellen von Cloudflare Images, nur zum Testen auf dem eigenen Rechner (Port 9000)
# Cloudflare benutzt BiRefNet. Für den Rundgang reicht das schnelle ISNet; um die Güte mit echten Fotos zu beurteilen:
# FREI_MODELL=birefnet-general python3 website/pruefen/frei.py (rund 20 Sekunden und 8 GB je Bild, immer nur eins gleichzeitig)
from http.server import BaseHTTPRequestHandler,ThreadingHTTPServer
import io,os,threading
import numpy as np
from PIL import Image
from rembg import remove,new_session
M=os.environ.get('FREI_MODELL','isnet-general-use');eins=threading.Lock()
if M.startswith('birefnet'):
    import onnxruntime as o
    from rembg.sessions import sessions_class
    # Eigene Sitzung mit sparsamem Speicher, die von rembg braucht mehr als 14 GB
    q=o.SessionOptions();q.enable_cpu_mem_arena=False;q.enable_mem_pattern=False
    s=o.InferenceSession(next(k for k in sessions_class if k.name()==M).download_models(),q,providers=['CPUExecutionProvider'])
    def frei(i):
        a=np.asarray(i.resize((1024,1024),Image.LANCZOS),np.float32)/255;a=((a-[.485,.456,.406])/[.229,.224,.225]).astype(np.float32).transpose(2,0,1)[None]
        with eins: p=1/(1+np.exp(-s.run(None,{s.get_inputs()[0].name:a})[0][0,0]))
        i=i.copy();i.putalpha(Image.fromarray((p*255).astype('uint8')).resize(i.size,Image.LANCZOS));return i
else:
    s=new_session(M);frei=lambda i:remove(i,session=s)
class H(BaseHTTPRequestHandler):
    def do_POST(self):
        d=self.rfile.read(int(self.headers['content-length']));o=frei(Image.open(io.BytesIO(d)).convert('RGB'));b=io.BytesIO();o.save(b,'WEBP',quality=90);b=b.getvalue()
        self.send_response(200);self.send_header('content-type','image/webp');self.send_header('content-length',str(len(b)));self.end_headers();self.wfile.write(b)
    def log_message(self,*a): pass
print('bereit',flush=True);ThreadingHTTPServer(('127.0.0.1',9000),H).serve_forever()
