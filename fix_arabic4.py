"""Fix remaining garbled Arabic - line-level replacement with hex matching."""
import os

BASE = os.path.dirname(os.path.abspath(__file__))

def fix_line_containing(fpath, garbled_fragment_hex, old_line_part, new_line_part):
    """Find line containing garbled hex bytes and replace with correct text."""
    with open(fpath, 'rb') as f:
        raw = f.read()
    
    garbled_bytes = bytes.fromhex(garbled_fragment_hex)
    if garbled_bytes not in raw:
        print(f"  [!] Hex pattern not found in {os.path.relpath(fpath, BASE)}")
        return False
    
    # Decode, find lines containing this text, and replace
    lines = raw.split(b'\n')
    fixed = False
    for i, line in enumerate(lines):
        if garbled_bytes in line:
            # Replace the entire garbled portion of the line
            old_text = line.decode('utf-8', errors='replace')
            # We know what the line should look like
            new_text = old_text
            for old_part, new_part in zip(old_line_part, new_line_part):
                # Can't do string replace (encoding issue), so use bytes
                pass
            # Instead, just replace at the byte level
            new_line = line
            for old_hex, new_str in zip(old_line_part, new_line_part):
                old_b = bytes.fromhex(old_hex)
                new_b = new_str.encode('utf-8')
                new_line = new_line.replace(old_b, new_b)
            lines[i] = new_line
            fixed = True
            print(f"  Fixed line {i+1} in {os.path.relpath(fpath, BASE)}")
    
    if fixed:
        with open(fpath, 'wb') as f:
            f.write(b'\n'.join(lines))
    return fixed

# From the hex dumps, extract the garbled byte sequences

# Profile page.tsx line 48:
# "â€" ظ„ط§ ظٹظ…ظƒظ† تغيير كلمة المرور"
# Hex: c3a2e282ace2809d20d8b8e2809ed8b7c2a720d8b8d9b9d8b8e280a6d8b8c283d8b8e2809820d8aad8bad98ad98ad8b120d983d984d985d8a920d8a7d984d985d8b1d988d8b1
# Should be: "— لا يمكن تغيير كلمة المرور"

# Let me take a simpler approach - replace the entire garbled string using its hex
profile_path = os.path.join(BASE, "frontend", "src", "app", "(portal)", "portal", "profile", "page.tsx")      
portal_path = os.path.join(BASE, "frontend", "src", "app", "(portal)", "portal", "page.tsx")
invoices_path = os.path.join(BASE, "frontend", "src", "app", "(portal)", "portal", "invoices", "page.tsx")

def replace_hex_in_file(fpath, old_hex, new_text):
    """Replace a hex byte sequence in a file with new UTF-8 text."""
    with open(fpath, 'rb') as f:
        raw = f.read()
    
    old_bytes = bytes.fromhex(old_hex)
    new_bytes = new_text.encode('utf-8')
    
    if old_bytes not in raw:
        print(f"  [!] NOT FOUND in {os.path.relpath(fpath, BASE)}: {old_hex[:40]}...")
        return False
    
    count = raw.count(old_bytes)
    raw = raw.replace(old_bytes, new_bytes)
    
    with open(fpath, 'wb') as f:
        f.write(raw)
    
    print(f"  [{count}x] FIXED in {os.path.relpath(fpath, BASE)}")
    return True

total = 0

# First, let me find the hex for the garbled parts by reading the files
for fpath, label in [(profile_path, "profile"), (portal_path, "portal"), (invoices_path, "invoices")]:
    with open(fpath, 'rb') as f:
        raw = f.read()
    
    lines = raw.split(b'\n')
    for i, line in enumerate(lines):
        line_hex = line.hex()
        # Look for the distinctive garbled pattern c3a2e282ace2809d (â€") 
        if 'c3a2e282ace2809d' in line_hex or 'd8b7c2ac' in line_hex:
            print(f"\n{label} line {i+1}:")
            print(f"  HEX: {line_hex}")
            print(f"  TEXT: {line.decode('utf-8', errors='replace').strip()[:120]}")

print("\n---\nNow fixing...\n")

# Profile page.tsx line 48:
# The garbled part is: â€" ظ„ط§ ظٹظ…ظƒظ† تغيير كلمة المرور
# From hex: c3a2e282ace2809d20 + garbled_arabic + d8aad8bad98ad98ad8b120d983d984d985d8a920d8a7d984d985d8b1d988d8b1
# We need everything from â€" to المرور
# Actually let me look for the full garbled section between the quotes

# Strategy: find the string between quotes that contains the garbled text
# The correct replacements should work if we match the exact garbled bytes

# Let me extract exact garbled bytes from the files
for fpath, search_text, replacement in [
    (profile_path, None, None),
    (portal_path, None, None),  
    (invoices_path, None, None),
]:
    with open(fpath, 'rb') as f:
        raw = f.read()
    lines = raw.split(b'\n')
    for i, line in enumerate(lines):
        hex_line = line.hex()
        if 'c3a2e282ace2809d' in hex_line:
            # Find the garbled section - everything between c3a2e282ace2809d and the end of the Arabic text
            start_idx = hex_line.index('c3a2e282ace2809d')
            # Find the closing quote (27 = ')
            end_search = hex_line[start_idx:]
            quote_idx = end_search.index('27')  # single quote
            garbled_hex = end_search[:quote_idx]
            print(f"File: {os.path.relpath(fpath, BASE)}, line {i+1}")
            print(f"  Garbled hex: {garbled_hex}")
            print()
        elif 'd8b7c2ac' in hex_line:
            # invoices page - starts with ط¬
            # Find the garbled section
            start_idx = hex_line.index('d8b7c2ac')
            end_search = hex_line[start_idx:]
            # Find </p> or the closing tag
            # Look for 3c2f70 (= </p)
            tag_idx = end_search.index('3c2f70')
            garbled_hex = end_search[:tag_idx]
            print(f"File: {os.path.relpath(fpath, BASE)}, line {i+1}")
            print(f"  Garbled hex: {garbled_hex}")
            print()
