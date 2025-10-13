"use client";
import { createContext, useCallback, useMemo, useRef, useState, ReactNode } from "react";

type ToastType = "success" | "error" | "info" | "warning";

interface Toast {
  id: number;
  message: string;
  type: ToastType;
}

interface ToastContextType {
  showToast: (message: string, type?: ToastType, durationMs?: number) => void;
}

export const ToastContext = createContext<ToastContextType | null>(null);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const toastIdRef = useRef(0);
  const timersRef = useRef<Record<number, number>>({});

  const removeToast = useCallback((id: number) => {
    if (timersRef.current[id]) {
      window.clearTimeout(timersRef.current[id]);
      delete timersRef.current[id];
    }
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback(
    (message: string, type: ToastType = "info", durationMs: number = 3000) => {
      const trimmed = message.trim();
      // Evitar duplicados y reprogramar auto-cierre en caso de existir
      let targetId: number | null = null;
      setToasts((prev) => {
        // Si es éxito, remover toasts de error activos
        let working = prev;
        if (type === "success") {
          const errorIds = working.filter((t) => t.type === "error").map((t) => t.id);
          if (errorIds.length) {
            errorIds.forEach((id) => {
              if (timersRef.current[id]) {
                window.clearTimeout(timersRef.current[id]);
                delete timersRef.current[id];
              }
            });
            working = working.filter((t) => t.type !== "error");
          }
        }
        const existing = prev.find((t) => t.message === trimmed && t.type === type);
        if (existing) {
          targetId = existing.id;
          return working; // no duplicar, pero mantener lista actualizada
        }
        const id = ++toastIdRef.current;
        targetId = id;
        return [...working, { id, message: trimmed, type }];
      });
      if (targetId !== null) {
        // Reiniciar temporizador de autocierre
        const id = targetId as number;
        if (timersRef.current[id]) {
          window.clearTimeout(timersRef.current[id]);
        }
        timersRef.current[id] = window.setTimeout(() => removeToast(id), durationMs);
      }
    },
    [removeToast]
  );

  const value = useMemo(() => ({ showToast }), [showToast]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div style={{ position: "fixed", top: 16, right: 16, zIndex: 9999, display: "flex", flexDirection: "column", gap: 8 }}>
        {toasts.map((toast) => (
          <div
            key={toast.id}
            role="status"
            aria-live="polite"
            style={{
              minWidth: 240,
              maxWidth: 360,
              padding: "12px 14px",
              borderRadius: 8,
              color: "#0b1021",
              background: toast.type === "success" ? "#d1fae5" : toast.type === "error" ? "#fee2e2" : toast.type === "warning" ? "#fef3c7" : "#e5e7eb",
              border: "1px solid rgba(0,0,0,0.08)",
              boxShadow: "0 10px 15px -3px rgba(0,0,0,0.1), 0 4px 6px -2px rgba(0,0,0,0.05)",
              fontSize: 14,
              lineHeight: 1.4,
            }}
          >
            {toast.message}
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}


