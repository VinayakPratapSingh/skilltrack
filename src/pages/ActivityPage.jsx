import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { fetchActivities } from "../redux/activitySlice";

const ACTIVITY_LABELS = {
  APPLICATION_CREATED: "Application Added",
  APPLICATION_UPDATED: "Application Updated",
  STATUS_CHANGED: "Status Changed",
  APPLICATION_DELETED: "Application Deleted",
  INTERVIEW_SCHEDULED: "Interview Scheduled",
  INTERVIEW_UPDATED: "Interview Updated",
  INTERVIEW_COMPLETED: "Interview Completed",
  INTERVIEW_DELETED: "Interview Deleted"
};

function ActivityPage() {
  const dispatch = useDispatch();
  const { items, pagination, loading, error } = useSelector(
    (state) => state.activities
  );

  const [typeFilter, setTypeFilter] = useState("All");
  const [page, setPage] = useState(1);

  useEffect(() => {
    dispatch(fetchActivities({ type: typeFilter, page, limit: 15 }));
  }, [dispatch, typeFilter, page]);

  return (
    <section className="section">
      <div className="analytics-header">
        <h2>Activity History</h2>

        <select
          aria-label="Filter activity by type"
          value={typeFilter}
          onChange={(e) => {
            setTypeFilter(e.target.value);
            setPage(1);
          }}
        >
          <option value="All">All Activity</option>
          {Object.entries(ACTIVITY_LABELS).map(([key, label]) => (
            <option key={key} value={key}>
              {label}
            </option>
          ))}
        </select>
      </div>

      {error && <p className="form-error">{error}</p>}

      {loading ? (
        <p className="empty-message">Loading activity history...</p>
      ) : items.length === 0 ? (
        <p className="empty-message">
          No activity recorded yet. Changes to applications and interviews will appear here.
        </p>
      ) : (
        <div className="activity-timeline">
          {items.map((activity) => (
            <div key={activity.id} className="activity-item">
              <div className="activity-main">
                <span className="metric-pill">
                  {ACTIVITY_LABELS[activity.type] || activity.type}
                </span>
                <p className="activity-desc">{activity.description}</p>
              </div>
              <span className="upcoming-date">
                {new Date(activity.createdAt).toLocaleString()}
              </span>
            </div>
          ))}
        </div>
      )}

      {pagination.total > 0 && (
        <div className="pagination-bar">
          <span className="pagination-info">
            Total events: {pagination.total}
          </span>

          <div className="pagination-actions">
            <button
              type="button"
              disabled={pagination.page <= 1 || loading}
              onClick={() => setPage(Math.max(1, pagination.page - 1))}
            >
              Previous
            </button>
            <span className="pagination-page">
              Page {pagination.page} of {pagination.totalPages}
            </span>
            <button
              type="button"
              disabled={pagination.page >= pagination.totalPages || loading}
              onClick={() =>
                setPage(Math.min(pagination.totalPages, pagination.page + 1))
              }
            >
              Next
            </button>
          </div>
        </div>
      )}
    </section>
  );
}

export default ActivityPage;
