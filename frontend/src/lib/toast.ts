/**
 * Lightweight toast notification — no external deps needed.
 * Works in any client component by injecting a styled div into document.body.
 */
export function showToast(
  message: string,
  type: 'success' | 'error' | 'info' = 'success',
) {
  if (typeof document === 'undefined') return;

  const colorMap = {
    success: { bg: '#052e16', border: '#166534', text: '#4ade80' },
    error:   { bg: '#2d0a0a', border: '#7f1d1d', text: '#f87171' },
    info:    { bg: '#0a1628', border: '#1e40af', text: '#93c5fd' },
  };
  const c = colorMap[type];

  const div = document.createElement('div');
  div.textContent = message;
  div.style.cssText = [
    'position:fixed',
    'top:1.25rem',
    'right:1.25rem',
    'z-index:9999',
    `background:${c.bg}`,
    `color:${c.text}`,
    `border:1px solid ${c.border}`,
    'padding:12px 20px',
    'border-radius:12px',
    'font-size:14px',
    'font-family:inherit',
    'box-shadow:0 8px 32px rgba(0,0,0,0.6)',
    'transition:opacity 0.3s',
    'direction:rtl',
  ].join(';');

  document.body.appendChild(div);
  setTimeout(() => {
    div.style.opacity = '0';
    setTimeout(() => div.remove(), 300);
  }, 2500);
}
