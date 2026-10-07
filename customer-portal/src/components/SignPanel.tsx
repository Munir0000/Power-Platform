// The navy sign panel that names the page, like a sign on the wall.
import type { ReactNode } from 'react';

interface SignPanelProps {
  title: string;
  description?: ReactNode;
  back?: ReactNode;
  actions?: ReactNode;
  children?: ReactNode;
}

export function SignPanel({ title, description, back, actions, children }: SignPanelProps) {
  return (
    <div className="sign-panel">
      <div className="sign-panel__inner">
        {back && <div className="sign-panel__back">{back}</div>}
        <div className="sign-panel__row">
          <div className="sign-panel__heading">
            <h1 className="sign-panel__title">{title}</h1>
            {description && <p className="sign-panel__description">{description}</p>}
          </div>
          {actions && <div className="sign-panel__actions">{actions}</div>}
        </div>
        {children}
      </div>
    </div>
  );
}
