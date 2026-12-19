import { useEffect, useState } from 'react';
import { Sun, Moon } from 'lucide-react';
export default function ThemeToggle() {
 const [theme,setTheme] = useState<'light'|'dark'>(() => { try { const saved=localStorage.getItem('vyntex-theme'); if(saved==='light'||saved==='dark') return saved; } catch {} return 'light'; });
 useEffect(()=>{document.documentElement.dataset.theme=theme; try {localStorage.setItem('vyntex-theme',theme)} catch {}},[theme]);
 return <button type="button" className="theme-switch" onClick={()=>setTheme(t=>t==='light'?'dark':'light')} aria-label={`Switch to ${theme==='light'?'dark':'light'} mode`} title={`Switch to ${theme==='light'?'dark':'light'} mode`}>{theme==='light'?<Moon size={18}/>:<Sun size={18}/>}<span>{theme==='light'?'Dark':'Light'}</span></button>;
}
