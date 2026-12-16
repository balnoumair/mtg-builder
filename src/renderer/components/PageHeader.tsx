import type { ReactNode } from 'react';

interface Props {
  title: ReactNode;
  summary?: ReactNode;
  actions?: ReactNode;
  children?: ReactNode;
}

export default function PageHeader({ title, summary, actions, children }: Props) {
  return (
    <header className="page-header">
      <div className="page-heading">
        <h1>{title}</h1>
        {summary}
        {actions}
      </div>
      {children}
    </header>
  );
}
