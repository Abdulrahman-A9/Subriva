"""Fix remaining garbled Arabic - byte-level approach."""
import os, re

BASE = os.path.dirname(os.path.abspath(__file__))

FILES = [
    os.path.join(BASE, "frontend", "src", "app", "(portal)", "portal", "profile", "page.tsx"),
    os.path.join(BASE, "frontend", "src", "app", "(portal)", "portal", "page.tsx"),
    os.path.join(BASE, "frontend", "src", "app", "(portal)", "portal", "invoices", "page.tsx"),
]

total = 0
for fpath in FILES:
    with open(fpath, 'rb') as f:
        raw = f.read()
    
    rel = os.path.relpath(fpath, BASE)
    
    # Show hex around known garbled patterns to debug
    # Look for sequences with common garbled Arabic byte patterns
    # The garbled text contains sequences like: d8 b7 (ط) followed by mixed bytes
    
    text = raw.decode('utf-8', errors='replace')
    lines = text.split('\n')
    for i, line in enumerate(lines, 1):
        # Check for the specific garbled double-encoding patterns
        if any(c in line for c in ['ظ„ط§', 'ط¬ظ…', 'طھط¬', 'ظٹظ…']):
            # Print the hex of this line for debugging
            line_bytes = lines[i-1].encode('utf-8')
            print(f"Line {i} in {rel}:")
            print(f"  TEXT: {line.strip()[:100]}")
            # Show hex pairs
            hex_str = line_bytes.hex()
            print(f"  HEX:  {hex_str[:200]}")
            print()

print("---")
print("Now attempting replacements...")

# Strategy: Read as utf-8 and replace character by character
for fpath in FILES:
    with open(fpath, 'r', encoding='utf-8') as f:
        content = f.read()
    
    rel = os.path.relpath(fpath, BASE)
    original = content
    
    # These are the garbled Arabic patterns we need to find
    # Let's search for them using character codes
    
    # Find lines containing both 'ظ' and 'ط' characters (garbled markers)
    for i, line in enumerate(content.split('\n'), 1):
        if 'ظ' in line and 'ط' in line:
            # Check if it's actually garbled (not legitimate Arabic)
            # Garbled text has patterns like طھ, ط§, ظ„, ظ… etc. followed by more Arabic
            has_garbled = False
            for pattern in ['ط§', 'طھ', 'ط¬', 'ط¯', 'ط±', 'ط³', 'ط¹', 'ط­', 'ط¨', 'ط؛', 'ط¶', 'ط®', 'ظ„', 'ظ…', 'ظˆ', 'ظٹ', 'ظپ', 'ظ‚', 'ظ†', 'ظ‡', 'ظƒ', 'ظ…ظ†', 'ط©']:
                if pattern in line:
                    has_garbled = True
                    break
            if has_garbled:
                print(f"  Garbled at line {i}: {line.strip()[:80]}")
    
print(f"\nSearched {len(FILES)} files")
