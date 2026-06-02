interface StatusBadgeProps {
  status: 'active' | 'resolved' | 'expired';
}

export default function StatusBadge({ status }: StatusBadgeProps) {
  const labels = { active: 'Active', resolved: 'Resolved', expired: 'Expired' };
  return (
    <span className={`status-badge status-${status}`}>
      <span className="w-1.5 h-1.5 rounded-full bg-current" />
      {labels[status]}
    </span>
  );
}
