import re, sys
x = sys.stdin.read(); want = sys.argv[1].split('|')
if want[0].startswith('edit:'):
    e = [n for n in re.findall(r'<node [^>]*>', x) if 'class="android.widget.EditText"' in n]
    if len(e) > int(want[0][5:]):
        l, t, r, b = map(int, re.findall(r'\d+', re.search(r'bounds="([^"]*)"', e[int(want[0][5:])])[1])); print((l + r) // 2, (t + b) // 2); sys.exit()
    sys.exit(1)
nodes = [dict(re.findall(r'([\w-]+)="([^"]*)"', n)) for n in re.findall(r'<node [^>]*>', x)]
for exact in (True, False):
    for w in want:
        for a in nodes:
            names = [a.get('text', '').strip().lower(), a.get('content-desc', '').strip().lower()]
            if (w.lower() in names) if exact else any(w.lower() in n for n in names):
                l, t, r, b = map(int, re.findall(r'\d+', a['bounds']))
                if r > l and b > t: print((l + r) // 2, (t + b) // 2); sys.exit()
sys.exit(1)
