"""Replace ALL garbled em-dashes â€" (c3a2e282ace2809d) with — (e28094) in all tsx/ts files."""
import os

BASE = os.path.dirname(os.path.abspath(__file__))
FRONTEND = os.path.join(BASE, "frontend", "src")

OLD = bytes.fromhex('c3a2e282ace2809d')
NEW = bytes.fromhex('e28094')

total = 0
for root, dirs, files in os.walk(FRONTEND):
    for fname in files:
        if fname.endswith(('.tsx', '.ts')):
            fpath = os.path.join(root, fname)
            with open(fpath, 'rb') as f:
                raw = f.read()
            n = raw.count(OLD)
            if n > 0:
                raw = raw.replace(OLD, NEW)
                with open(fpath, 'wb') as f:
                    f.write(raw)
                rel = os.path.relpath(fpath, BASE)
                print(f"  [{n}x] {rel}")
                total += n

print(f"\nTotal: {total} em-dash fixes")
