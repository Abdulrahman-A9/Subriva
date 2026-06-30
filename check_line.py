"""Check what hex pattern is on sessions line 317."""
import os

BASE = os.path.dirname(os.path.abspath(__file__))
fpath = os.path.join(BASE, "frontend", "src", "app", "(staff)", "staff", "sessions", "page.tsx")

with open(fpath, 'rb') as f:
    raw = f.read()

# Check old hex
old = bytes.fromhex('c3a2e282ace2809d')
print('Standard garbled hex count:', raw.count(old))

lines = raw.split(b'\n')
for i, line in enumerate(lines, 1):
    if i == 317:
        print(f'Line {i} hex: {line.hex()}')
        decoded = line.decode('utf-8', errors='replace')
        print(f'Line {i} text: {decoded}')
