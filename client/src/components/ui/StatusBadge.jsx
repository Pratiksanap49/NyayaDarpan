const statusDetails = {
  draft: {
    label: "Draft",
    className: "bg-slate-100 text-slate-700",
  },
  submitted: {
    label: "Submitted",
    className: "bg-blue-100 text-blue-800",
  },
  needs_correction: {
    label: "Needs correction",
    className: "bg-amber-100 text-amber-800",
  },
  resubmitted: {
    label: "Resubmitted",
    className: "bg-cyan-100 text-cyan-800",
  },
  approved: {
    label: "Approved",
    className: "bg-green-100 text-green-800",
  },
};

function StatusBadge({ status }) {
  const details = statusDetails[status] || {
    label: "Not created",
    className: "bg-slate-100 text-slate-700",
  };

  return (
    <span
      className={`inline-flex rounded-full px-2.5 py-1 text-xs font-bold ${details.className}`}
    >
      {details.label}
    </span>
  );
}

export default StatusBadge;
