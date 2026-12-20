import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { Check } from "lucide-react";
import "./toast-provider.css";

type ToastContextValue = (message: string) => void;
type ToastItem = {
  id: number;
  message: string;
  count: number;
  exiting: boolean;
};

const ToastContext = createContext<ToastContextValue | null>(null);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const toastList = useRef<ToastItem[]>([]);
  const nextId = useRef(0);
  const timers = useRef(new Map<number, ReturnType<typeof setTimeout>>());

  const dismiss = useCallback((id: number) => {
    if (!toastList.current.some((toast) => toast.id === id)) return;
    window.clearTimeout(timers.current.get(id));
    toastList.current = toastList.current.map((toast) =>
      toast.id === id ? { ...toast, exiting: true } : toast,
    );
    setToasts(toastList.current);
    timers.current.set(
      id,
      window.setTimeout(() => {
        toastList.current = toastList.current.filter(
          (toast) => toast.id !== id,
        );
        setToasts(toastList.current);
        timers.current.delete(id);
      }, 180),
    );
  }, []);

  const notify = useCallback(
    (nextMessage: string) => {
      const existing = toastList.current.find(
        (toast) => toast.message === nextMessage,
      );
      const id = existing?.id ?? nextId.current++;
      const nextToasts = existing
        ? toastList.current.map((toast) =>
            toast.id === id
              ? { ...toast, count: toast.count + 1, exiting: false }
              : toast,
          )
        : [
            ...toastList.current,
            { id, message: nextMessage, count: 1, exiting: false },
          ];
      toastList.current = nextToasts;
      setToasts(nextToasts);
      window.clearTimeout(timers.current.get(id));
      timers.current.set(
        id,
        window.setTimeout(() => dismiss(id), 2400),
      );
    },
    [dismiss],
  );

  useEffect(
    () => () => {
      timers.current.forEach((timer) => window.clearTimeout(timer));
      timers.current.clear();
      toastList.current = [];
    },
    [],
  );

  return (
    <ToastContext.Provider value={notify}>
      {children}
      <div
        className="toast-viewport"
        aria-live="polite"
        aria-relevant="additions"
      >
        {toasts.map(({ id, message, count, exiting }) => (
          <div className={`toast${exiting ? " toast-exiting" : ""}`} key={id}>
            <Check aria-hidden="true" size={18} strokeWidth={2} />
            <span>{message}</span>
            {count > 1 && (
              <span
                className="toast-count"
                aria-label={`${count} repeated notifications`}
              >
                {count}
              </span>
            )}
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const notify = useContext(ToastContext);
  if (!notify) throw new Error("useToast must be used within ToastProvider");
  return notify;
}
