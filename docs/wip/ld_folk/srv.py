import http.server,sys
W='/home/user/prikklok-lands/web'; T='/tmp/claude-0/s/315604982439/scratchpad/ld_folk'
class H(http.server.SimpleHTTPRequestHandler):
    def translate_path(s,p): p=p.split('?')[0]; return T+p[3:] if p.startswith('/my/') else W+p
    def log_message(s,*a): pass
    def end_headers(s): s.send_header('Cache-Control','no-store'); super().end_headers()
http.server.ThreadingHTTPServer(('127.0.0.1',int(sys.argv[1])),H).serve_forever()
