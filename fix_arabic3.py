"""Fix remaining garbled Arabic - round 2."""
import os

BASE = os.path.dirname(os.path.abspath(__file__))

FIXES = [
    (
        os.path.join(BASE, "frontend", "src", "app", "(portal)", "portal", "profile", "page.tsx"),
        'â€" ظ„ط§ ظٹظ…ظƒظ† تغيير كلمة المرور',
        '— لا يمكن تغيير كلمة المرور',
    ),
    (
        os.path.join(BASE, "frontend", "src", "app", "(portal)", "portal", "page.tsx"),
        'â€" ظ„ط§ ظٹظ…ظƒظ† طھط¬ط¯ظٹط¯ الاشتراك',
        '— لا يمكن تجديد الاشتراك',
    ),
    (
        os.path.join(BASE, "frontend", "src", "app", "(portal)", "portal", "invoices", "page.tsx"),
        'ط¬ظ…ظٹط¹ظ‡ط§ مدفوعط© âœ"',
        'جميعها مدفوعة ✔',
    ),
]

total = 0
for fpath, old, new in FIXES:
    with open(fpath, 'r', encoding='utf-8') as f:
        content = f.read()
    if old in content:
        content = content.replace(old, new)
        with open(fpath, 'w', encoding='utf-8') as f:
            f.write(content)
        rel = os.path.relpath(fpath, BASE)
        print(f"FIXED {rel}: '{old[:40]}...' -> '{new[:40]}...'")
        total += 1
    else:
        rel = os.path.relpath(fpath, BASE)
        print(f"NOT FOUND in {rel}: '{old[:40]}...'")

print(f"\nTotal: {total} fixes")
