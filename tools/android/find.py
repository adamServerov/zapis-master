import re, sys
x = sys.stdin.read(); want = sys.argv[1].split('|')
for w in want:
    for n in re.findall(r'<node [^>]*>', x):
        a = dict(re.findall(r'([\w-]+)="([^"]*)"', n))
        if w.lower() in (a.get('text', '') + ' ' + a.get('content-desc', '')).lower():
            l, t, r, b = map(int, re.findall(r'\d+', a['bounds']))
            if r > l and b > t: print((l + r) // 2, (t + b) // 2); sys.exit()
sys.exit(1)
