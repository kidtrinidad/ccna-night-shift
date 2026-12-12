# Copies the game page and adds the app (PWA) tags. Usage: python3 build.py path/to/game.html
import sys
s=open(sys.argv[1],encoding='utf8').read()
head='<link rel="manifest" href="manifest.webmanifest">\n<meta name="theme-color" content="#071b22">\n<link rel="apple-touch-icon" href="icons/apple-touch-icon.png">\n<link rel="icon" href="icons/icon-192.png">\n'
s=s.replace('<link rel="preconnect"',head+'<link rel="preconnect"',1)
s=s.replace('</body>','<script>if("serviceWorker" in navigator)navigator.serviceWorker.register("sw.js")</script>\n</body>',1)
open(sys.argv[2] if len(sys.argv)>2 else 'game.html','w',encoding='utf8').write(s)
