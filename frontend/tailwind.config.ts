import type { Config } from 'tailwindcss';

const config: Config = {
  darkMode: 'class',
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
    './src/layouts/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      // CSS Variables mapped to Tailwind — enables dynamic white-label theming
      colors: {
        primary:            'hsl(var(--primary) / <alpha-value>)',
        'primary-foreground':'hsl(var(--primary-foreground) / <alpha-value>)',
        secondary:          'hsl(var(--secondary) / <alpha-value>)',
        'secondary-foreground': 'hsl(var(--secondary-foreground) / <alpha-value>)',
        accent:             'hsl(var(--accent) / <alpha-value>)',
        'accent-foreground':'hsl(var(--accent-foreground) / <alpha-value>)',
        background:         'hsl(var(--background) / <alpha-value>)',
        foreground:         'hsl(var(--foreground) / <alpha-value>)',
        muted:              'hsl(var(--muted) / <alpha-value>)',
        'muted-foreground': 'hsl(var(--muted-foreground) / <alpha-value>)',
        card:               'hsl(var(--card) / <alpha-value>)',
        'card-foreground':  'hsl(var(--card-foreground) / <alpha-value>)',
        border:             'hsl(var(--border) / <alpha-value>)',
        ring:               'hsl(var(--ring) / <alpha-value>)',
        input:              'hsl(var(--border) / <alpha-value>)',
        destructive:        'hsl(var(--destructive) / <alpha-value>)',
        'destructive-foreground': 'hsl(var(--foreground) / <alpha-value>)',
        success:            'hsl(var(--success) / <alpha-value>)',
        warning:            'hsl(var(--warning) / <alpha-value>)',
      },
      borderRadius: {
        xl:  'calc(var(--radius) + 4px)',
        lg:  'var(--radius)',
        md:  'calc(var(--radius) - 2px)',
        sm:  'calc(var(--radius) - 4px)',
      },
      fontFamily: {
        sans: ['var(--font-sans)', 'sans-serif'],
        arabic: ['var(--font-arabic)', 'sans-serif'],
      },
      animation: {
        'fade-in':   'fadeIn 0.5s ease-in-out',
        'slide-up':  'slideUp 0.4s ease-out',
        'glow':      'glow 3s ease-in-out infinite',
        'pulse-slow': 'pulse 4s cubic-bezier(0.4, 0, 0.6, 1) infinite',
      },
      keyframes: {
        fadeIn:  { '0%': { opacity: '0' }, '100%': { opacity: '1' } },
        slideUp: { '0%': { opacity: '0', transform: 'translateY(16px)' }, '100%': { opacity: '1', transform: 'translateY(0)' } },
        glow:    { '0%, 100%': { opacity: '0.4' }, '50%': { opacity: '0.9' } },
      },
    },
  },
  plugins: [],
};

export default config;
