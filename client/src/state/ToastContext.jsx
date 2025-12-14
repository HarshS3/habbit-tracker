import React, { createContext, useContext, useEffect, useState } from 'react';

const ToastContext = createContext(null);

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  useEffect(() => {
    function onApiError(e) {
      const error = e.detail;
      const message =
        error?.response?.data?.message || error?.message || 'Something went wrong';
      addToast({ type: 'error', message });
    }
    window.addEventListener('api-error', onApiError);
    return () => window.removeEventListener('api-error', onApiError);
  }, []);

  function addToast(toast) {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev, { id, ...toast }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4000);
  }

  const value = { addToast };

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div className="fixed bottom-4 right-4 z-50 flex flex-col gap-2">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`min-w-[220px] rounded-md border px-3 py-2 text-xs shadow-lg ${
              t.type === 'error'
                ? 'border-red-500/60 bg-red-950/80 text-red-100'
                : 'border-emerald-500/60 bg-emerald-950/80 text-emerald-100'
            }`}
          >
            {t.message}
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used within ToastProvider');
  return ctx;
}
