"""Fix remaining garbled Arabic - byte-level hex replacements."""
import os

BASE = os.path.dirname(os.path.abspath(__file__))

def hex_replace(fpath, replacements):
    """replacements: list of (old_hex, new_text_or_hex, is_hex)"""
    with open(fpath, 'rb') as f:
        raw = f.read()
    
    count = 0
    for old_hex, new_val, is_hex in replacements:
        old_bytes = bytes.fromhex(old_hex)
        new_bytes = bytes.fromhex(new_val) if is_hex else new_val.encode('utf-8')
        
        n = raw.count(old_bytes)
        if n > 0:
            raw = raw.replace(old_bytes, new_bytes)
            count += n
            print(f"  [{n}x] replaced {old_hex[:40]}...")
    
    if count > 0:
        with open(fpath, 'wb') as f:
            f.write(raw)
    
    return count

total = 0

# --- profile/page.tsx ---
profile = os.path.join(BASE, "frontend", "src", "app", "(portal)", "portal", "profile", "page.tsx")
print(f"\n=== {os.path.relpath(profile, BASE)} ===")
n = hex_replace(profile, [
    # Line 48: "â€" ظ„ط§ ظٹظ…ظƒظ† تغيير كلمة المرور" → "— لا يمكن تغيير كلمة المرور"
    # Replace the garbled prefix "â€" ظ„ط§ ظٹظ…ظƒظ† " with "— لا يمكن "
    (
        'c3a2e282ace2809d20d8b8e2809ed8b7c2a720d8b8d9b9d8b8e280a6d8b8c692d8b8e280a020',
        '— لا يمكن ', False
    ),
    # All remaining â€" (garbled em-dash) → — 
    ('c3a2e282ace2809d', 'e28094', True),
])
total += n

# --- portal/page.tsx ---
portal = os.path.join(BASE, "frontend", "src", "app", "(portal)", "portal", "page.tsx")
print(f"\n=== {os.path.relpath(portal, BASE)} ===")
n = hex_replace(portal, [
    # Line 97: garbled "تجديد" = d8b7dabed8b7c2acd8b7c2afd8b8d9b9d8b7c2af → تجديد
    # Full garbled section: "â€" ظ„ط§ ظٹظ…ظƒظ† طھط¬ط¯ظٹط¯" → "— لا يمكن تجديد"
    (
        'c3a2e282ace2809d20d8b8e2809ed8b7c2a720d8b8d9b9d8b8e280a6d8b8c692d8b8e280a020d8b7dabed8b7c2acd8b7c2afd8b8d9b9d8b7c2af',
        '— لا يمكن تجديد', False
    ),
    # All remaining â€" → —
    ('c3a2e282ace2809d', 'e28094', True),
])
total += n

# --- invoices/page.tsx ---
invoices = os.path.join(BASE, "frontend", "src", "app", "(portal)", "portal", "invoices", "page.tsx")
print(f"\n=== {os.path.relpath(invoices, BASE)} ===")
n = hex_replace(invoices, [
    # Line 71: "ط¬ظ…ظٹط¹ظ‡ط§ مدفوعط© âœ"" → "جميعها مدفوعة ✓"
    # Garbled "جميعها" = d8b7c2acd8b8e280a6d8b8d9b9d8b7c2b9d8b8e280a1d8b7c2a7
    (
        'd8b7c2acd8b8e280a6d8b8d9b9d8b7c2b9d8b8e280a1d8b7c2a7',
        'جميعها', False
    ),
    # Garbled "ة" = d8b7c2a9 → ة
    ('d8b7c2a9', 'd8a9', True),
    # Garbled "✓" = c3a2c593e2809c → ✓
    ('c3a2c593e2809c', 'e29c93', True),
])
total += n

print(f"\n=== Total: {total} replacements ===")
