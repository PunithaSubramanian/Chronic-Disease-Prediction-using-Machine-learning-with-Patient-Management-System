import { useState, useCallback, useRef } from 'react';

let _push = null;

export const toast = {
  success: m => _push?.(m, 'success'),
  error:   m => _push?.(m, 'error'),
  info:    m => _push?.(m, 'info'),
};

export function useToasts() {
  const [list, setList] = useState([]);
  const idRef = useRef(0);

  const push = useCallback((msg, type = 'success') => {
    const tid = ++idRef.current;
    setList(l => [...l, { id: tid, msg, type }]);
    setTimeout(() => setList(l => l.filter(x => x.id !== tid)), 3800);
  }, []);

  _push = push;

  return list;
}

const ICON = { success: '✓', error: '✕', info: 'ℹ' };

export default function Toasts({ list }) {
  return (
    <div className="toast-wrap">
      {list.map(t => (
        <div key={t.id} className={`toast toast-${t.type}`}>
          <span style={{ fontWeight: 700 }}>{ICON[t.type]}</span>
          <span>{t.msg}</span>
        </div>
      ))}
    </div>
  );
}
