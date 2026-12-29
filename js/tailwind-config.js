tailwind.config = {
  darkMode: 'class',
  theme: {
    extend: {
      fontFamily: { sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'] },
      colors: {
        accent: {
          50: 'var(--accent-50)',
          100: 'var(--accent-100)',
          500: 'var(--accent-500)',
          600: 'var(--accent-600)',
        },
        calm: { 50: '#f3f7fa', 100: '#e5eef4', 500: '#3b6e8c', 600: '#2f5a73' },
        sage: { 50: '#f2f7f5', 100: '#e1eee9', 500: '#4d8b7a', 600: '#3e7062' },
        warm: { 50: '#fbf6ef', 100: '#f5e8d6', 500: '#c98a3a', 600: '#a66f2b' },
        terra: { 50: '#fbf2f0', 500: '#c26356', 600: '#9e4c41' },
        plum: { 50: '#f5f3f8', 100: '#e8e3f0', 500: '#7a6896', 600: '#62527a' }
      }
    }
  }
};
