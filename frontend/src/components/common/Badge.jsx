import React from 'react';
import { getStatusBadgeClasses, getUrgencyBadgeClasses } from '../../utils/formatters';

export function StatusBadge({ status }) {
  const classes = getStatusBadgeClasses(status);
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${classes}`}>
      <span className="w-1.5 h-1.5 mr-1.5 rounded-full bg-current opacity-70"></span>
      {status}
    </span>
  );
}

export function UrgencyBadge({ urgency }) {
  const classes = getUrgencyBadgeClasses(urgency);
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded text-xs uppercase tracking-wide ${classes}`}>
      {urgency}
    </span>
  );
}
