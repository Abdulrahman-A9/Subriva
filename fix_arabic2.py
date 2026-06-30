"""Fix remaining garbled Arabic text in frontend files."""
import os

BASE = os.path.dirname(os.path.abspath(__file__))
FRONTEND = os.path.join(BASE, "frontend", "src")

# Map of garbled → correct for all remaining occurrences
REPLACEMENTS = {
    # staff/sessions/page.tsx
    'ط¥ط¯ط§ط±ط© ط¬ظ„ط³ط§طھظƒ ظ…ط¹ الأعضاء ط§ظ„ظ…ط´طھط±ظƒظٹظ† ظ…ط¹ظƒ': 'إدارة جلساتك مع الأعضاء المشتركين معك',
    'ط¥ط¶ط§ظپط© جلسة جديدة': 'إضافة جلسة جديدة',
    'الأعضاء ط§ظ„ظ…ط´ط§ط±ظƒظˆظ† *': 'الأعضاء المشاركون *',
    'الأعضاء ط§ظ„ظ…ط´ط§ط±ظƒظˆظ†:': 'الأعضاء المشاركون:',
    'طھط­ط¯ظٹط¯ ظƒمكتملة': 'تحديد كمكتملة',
    
    # staff/page.tsx
    'الأعضاء ط§ظ„نشطظˆظ†': 'الأعضاء النشطون',
    
    # staff/members/page.tsx
    'ط؛ظٹط± نشط': 'غير نشط',
    'ط¹ط±ط¶ ظ‚ط§ط¦ظ…ط© الأعضاء آ· ظ„ظ„ظ‚ط±ط§ط،ط© ظپظ‚ط·': 'عرض قائمة الأعضاء · للقراءة فقط',
    
    # staff/attendance/page.tsx
    'طھظ… تسجيل دخول العضو ط±ظ‚ظ… ': 'تم تسجيل دخول العضو رقم ',
    'طھظ… تسجيل دخول العضو`': 'تم تسجيل دخول العضو`',
    '`طھظ… تسجيل دخول العضو`': '`تم تسجيل دخول العضو`',
    'ظ„ظ… ظٹطھظ… ط§ظ„طھط¹ط±ظپ ط¹ظ„ظ‰ العضو': 'لم يتم التعرف على العضو',
    'ظ…ط­ط·ط© تسجيل الحضور': 'محطة تسجيل الحضور',
    'ظ…ط«ط§ظ„: 05xxxxxxxx': 'مثال: 05xxxxxxxx',
    'تسجيل دخول ظˆط®ط±ظˆط¬ الأعضاء': 'تسجيل دخول وخروج الأعضاء',
    
    # portal/profile/page.tsx
    'ظپظٹ وضع العرض ط§ظ„تجريبي â€" ظ„ط§ ظٹظ…ظƒظ† تغيير كلمة المرور': 'في وضع العرض التجريبي — لا يمكن تغيير كلمة المرور',
    'ط±ظ‚ظ… الهاتف': 'رقم الهاتف',
    'عضو ظ…ظ†ط°': 'عضو منذ',
    'الاشتراك ط§ظ„ط­ط§ظ„ظٹ': 'الاشتراك الحالي',
    
    # platform/tenants/page.tsx
    'ظپظٹ وضع العرض ط§ظ„تجريبي': 'في وضع العرض التجريبي',
    'ظ…ط³ط¬ظ„ آ·': 'مسجل ·',
    '+ ط¥ط¶ط§ظپط© نادي': '+ إضافة نادي',
    'ط¹ط±ط¶ النادي: ': 'عرض النادي: ',
    'ط¹ط±ط¶ النادي': 'عرض النادي',
    
    # portal/page.tsx
    'ظپظٹ وضع العرض ط§ظ„تجريبي â€" ظ„ط§ ظٹظ…ظƒظ† طھط¬ط¯ظٹط¯ الاشتراك': 'في وضع العرض التجريبي — لا يمكن تجديد الاشتراك',
    
    # platform/page.tsx
    'ط§ظ„ط£ظ†ط¯ظٹط© ط§ظ„نشطط©': 'الأندية النشطة',
    'ظ‡ط°ط§ ط§ظ„شهر': 'هذا الشهر',
    
    # portal/invoices/page.tsx
    'ط³ط¬ظ„ مدفوعط§طھ ط§ط´طھط±ط§ظƒط§طھظƒ': 'سجل مدفوعات اشتراكاتك',
    'ط¥ط¬ظ…ط§ظ„ظٹ ط§ظ„مدفوع': 'إجمالي المدفوع',
    'ط¬ظ…ظٹط¹ظ‡ط§ مدفوعط© âœ"': 'جميعها مدفوعة ✔',
    
    # portal/attendance/page.tsx
    'ظˆظ‚طھ ط§ظ„دخول': 'وقت الدخول',
}

def fix_file(filepath):
    try:
        with open(filepath, 'r', encoding='utf-8') as f:
            content = f.read()
    except (UnicodeDecodeError, FileNotFoundError):
        return 0
    
    original = content
    count = 0
    for garbled, correct in REPLACEMENTS.items():
        if garbled in content:
            n = content.count(garbled)
            content = content.replace(garbled, correct)
            count += n
            print(f"  [{n}x] {garbled[:40]}... -> {correct[:40]}...")
    
    if count > 0:
        with open(filepath, 'w', encoding='utf-8') as f:
            f.write(content)
    
    return count

total = 0
for root, dirs, files in os.walk(FRONTEND):
    for fname in files:
        if fname.endswith(('.tsx', '.ts')):
            fpath = os.path.join(root, fname)
            n = fix_file(fpath)
            if n > 0:
                rel = os.path.relpath(fpath, BASE)
                print(f"FIXED {rel}: {n} replacements")
                total += n

print(f"\nTotal: {total} replacements across all files")
