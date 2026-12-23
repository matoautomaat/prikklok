import http.server,sys,os
os.chdir('/tmp/claude-0/s/315604982439/scratchpad/kn_heroes/stage')
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a): pass
    def end_headers(s): s.send_header('Cache-Control','no-store'); super().end_headers()
http.server.ThreadingHTTPServer(('127.0.0.1',8237),H).serve_forever()
