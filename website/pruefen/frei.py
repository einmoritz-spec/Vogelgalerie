# Ersatz für das Freistellen von Cloudflare Images, nur zum Testen auf dem eigenen Rechner (Port 9000)
from http.server import BaseHTTPRequestHandler,ThreadingHTTPServer
import io
from PIL import Image
from rembg import remove,new_session
s=new_session('isnet-general-use')
class H(BaseHTTPRequestHandler):
    def do_POST(self):
        d=self.rfile.read(int(self.headers['content-length']));i=Image.open(io.BytesIO(d)).convert('RGB');o=remove(i,session=s);b=io.BytesIO();o.save(b,'WEBP',quality=90);b=b.getvalue()
        self.send_response(200);self.send_header('content-type','image/webp');self.send_header('content-length',str(len(b)));self.end_headers();self.wfile.write(b)
    def log_message(self,*a): pass
print('bereit',flush=True);ThreadingHTTPServer(('127.0.0.1',9000),H).serve_forever()
