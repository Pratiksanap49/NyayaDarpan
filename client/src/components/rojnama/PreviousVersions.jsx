import { formatDateTime } from "../../utils/dateFormat.js";

// Pass the record's revisions to show its saved history or the existing empty state.
function PreviousVersions({ revisions = [] }) {
  return (
    <section className="mt-6 border-t border-brand-border pt-6">
      <h2 className="text-lg font-bold text-brand-navy">Previous versions</h2>
      {revisions.length === 0 ? (
        <p className="mt-3 text-sm text-brand-muted">No previous versions</p>
      ) : (
        <div className="mt-3 space-y-3">
          {[...revisions].reverse().map((revision) => (
            <div
              key={revision.version}
              className="rounded-md border border-brand-border bg-slate-50 p-3"
            >
              <p className="text-sm font-semibold text-brand-navy">
                Version {revision.version}
              </p>
              <p className="mt-1 text-sm text-brand-gray">
                Returned remark: {revision.returnedRemark}
              </p>
              <p className="mt-1 text-xs text-brand-muted">
                Saved {formatDateTime(revision.savedAt)}
              </p>
              <p className="mt-2 whitespace-pre-wrap text-sm text-brand-gray">
                {revision.purpose || "-"} • {revision.business || "-"} •{" "}
                {revision.orderDirections || "-"}
              </p>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

export default PreviousVersions;
