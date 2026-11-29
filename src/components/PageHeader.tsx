import type { ReactNode } from 'react';

export function PageHeader({
  eyebrow = 'GESTÃO PRO', title, description, icon, action,
}: {
  eyebrow?: string;
  title: string;
  description: string;
  icon?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className="feature-heading">
      {icon && <span className="feature-heading-icon">{icon}</span>}
      <div className="feature-heading-copy">
        <div className="feature-eyebrow">{eyebrow}</div>
        <h1>{title}</h1>
        <p>{description}</p>
      </div>
      {action && <div className="feature-heading-action">{action}</div>}
    </div>
  );
}
