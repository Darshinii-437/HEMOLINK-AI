export function formatDate(isoStr) {
  if (!isoStr) return 'N/A';
  try {
    const d = new Date(isoStr);
    return d.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  } catch {
    return isoStr;
  }
}

export function formatShortDate(isoStr) {
  if (!isoStr) return 'N/A';
  try {
    const d = new Date(isoStr);
    return d.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    });
  } catch {
    return isoStr;
  }
}

export function getUrgencyBadgeClasses(urgency) {
  switch (urgency?.toLowerCase()) {
    case 'critical':
      return 'bg-red-100 text-red-800 border border-red-300 font-semibold';
    case 'urgent':
      return 'bg-amber-100 text-amber-800 border border-amber-300 font-medium';
    case 'routine':
      return 'bg-slate-100 text-slate-700 border border-slate-300';
    default:
      return 'bg-slate-100 text-slate-700 border border-slate-300';
  }
}

export function getStatusBadgeClasses(status) {
  switch (status) {
    case 'Submitted':
      return 'bg-blue-50 text-blue-700 border border-blue-200';
    case 'Verification Pending':
      return 'bg-purple-50 text-purple-700 border border-purple-200';
    case 'Searching':
      return 'bg-amber-50 text-amber-700 border border-amber-200 animate-pulse';
    case 'Potential Source Found':
      return 'bg-cyan-50 text-cyan-800 border border-cyan-300 font-medium';
    case 'Awaiting Hospital Confirmation':
      return 'bg-indigo-50 text-indigo-700 border border-indigo-200 font-medium';
    case 'Fulfilled':
      return 'bg-emerald-50 text-emerald-700 border border-emerald-200 font-semibold';
    case 'Cancelled':
      return 'bg-rose-50 text-rose-700 border border-rose-200';
    default:
      return 'bg-slate-100 text-slate-700 border border-slate-200';
  }
}
