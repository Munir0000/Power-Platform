// Toast feedback built on Base UI Toast (screen-reader announced, swipe and Escape to dismiss).
import { Toast } from '@base-ui/react/toast';
import { AlertIcon, CheckIcon, CloseIcon } from './Icons';

export type ToastTone = 'success' | 'error';

export function useNotify() {
  const manager = Toast.useToastManager();
  return (title: string, tone: ToastTone = 'success', description?: string) =>
    manager.add({ title, description, type: tone, priority: tone === 'error' ? 'high' : 'low' });
}

function ToastList() {
  const { toasts } = Toast.useToastManager();
  return toasts.map((toast) => (
    <Toast.Root key={toast.id} toast={toast} className="toast" data-tone={toast.type}>
      <Toast.Content className="toast__content">
        <span className="toast__icon" aria-hidden="true">
          {toast.type === 'error' ? <AlertIcon size={18} /> : <CheckIcon size={18} strokeWidth={2.25} />}
        </span>
        <div className="toast__text">
          <Toast.Title className="toast__title" />
          <Toast.Description className="toast__description" />
        </div>
        <Toast.Close className="toast__close" aria-label="Dismiss notification">
          <CloseIcon size={16} />
        </Toast.Close>
      </Toast.Content>
    </Toast.Root>
  ));
}

export function ToastViewport() {
  return (
    <Toast.Portal>
      <Toast.Viewport className="toast-viewport">
        <ToastList />
      </Toast.Viewport>
    </Toast.Portal>
  );
}
