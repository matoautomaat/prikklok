# the site with my newest files over it: python srv.py port
import http.server,sys,os
W='/home/user/prikklok-r2/web'; O='/tmp/claude-0/s/315604982439/scratchpad/r2_body/out'; T='/tmp/claude-0/s/315604982439/scratchpad/r2_body'
class H(http.server.SimpleHTTPRequestHandler):
    def translate_path(s,p):
        p=p.split('?')[0]; b=os.path.basename(p)
        if b in('crowd.pack','crowd.webp','crowd_s.webp'): return O+'/'+b
        if p.startswith('/my/'): return T+p[3:]
        return W+p
    def do_GET(s):
        if s.path.split('?')[0].endswith('/echo/crowd_body.js'):
            t=open(W+'/sky/echo/crowd_body.js').read()
            if 'loadCrowd' not in t: t="import { loadCrowd } from './crowd_pack.js';\n"+t.replace("loadPack(here('../assets/crowd.pack'))","loadCrowd(here('../assets/crowd.pack')).then(p => ({ scene: { userData: p.extras, traverse: f => Object.entries(p.parts).forEach(([name, geometry]) => f({ isMesh: true, name, geometry })) } }))")
            t=t.replace('P.v = v; const st','P.speed = v; const st')
            b=t.encode(); s.send_response(200); s.send_header('Content-Type','text/javascript'); s.send_header('Content-Length',str(len(b))); s.end_headers(); s.wfile.write(b); return
        super().do_GET()
    def log_message(s,*a): pass
    def end_headers(s): s.send_header('Cache-Control','no-store'); super().end_headers()
http.server.ThreadingHTTPServer(('127.0.0.1',int(sys.argv[1])),H).serve_forever()
