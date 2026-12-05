import { useCallback, useEffect, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Link } from "react-router-dom";
import AnalyticsSection from "../components/AnalyticsSection";
import ApplicationCard from "../components/ApplicationCard";
import ApplicationForm from "../components/ApplicationForm";
import PipelineCard from "../components/PipelineCard";
import StatCard from "../components/StatCard";
import {
  clearApplicationError,
  createApplication,
  fetchAnalytics,
  fetchApplications,
  removeApplication,
  updateApplication
} from "../redux/applicationSlice";
import { fetchUpcomingInterviews } from "../redux/interviewSlice";

const PAGE_LIMIT = 9;

function DashboardPage({
  showForm,
  setShowForm,
  editingApplication,
  setEditingApplication,
  formResetKey
}) {
  const dispatch = useDispatch();

  const { user } = useSelector((state) => state.auth);
  const {
    items: applications,
    pagination,
    summary,
    analytics,
    loading: applicationsLoading,
    analyticsLoading,
    submitting,
    error: applicationsError
  } = useSelector((state) => state.applications);
  const { upcoming, upcomingLoading } = useSelector(
    (state) => state.interviews
  );

  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [filterStatus, setFilterStatus] = useState("All");
  const [sortOption, setSortOption] = useState("appliedDate:desc");
  const [page, setPage] = useState(1);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search);
    }, 250);

    return () => clearTimeout(timer);
  }, [search]);

  const queryParams = useMemo(() => {
    const [sortBy, order] = sortOption.split(":");
    return {
      search: debouncedSearch,
      status: filterStatus,
      sortBy,
      order,
      page,
      limit: PAGE_LIMIT
    };
  }, [debouncedSearch, filterStatus, sortOption, page]);

  useEffect(() => {
    if (user) {
      dispatch(fetchApplications(queryParams));
    }
  }, [user, queryParams, dispatch]);

  useEffect(() => {
    if (user) {
      dispatch(fetchAnalytics());
      dispatch(fetchUpcomingInterviews());
    }
  }, [user, dispatch]);

  const closeForm = useCallback(() => {
    setEditingApplication(null);
    setShowForm(false);
    dispatch(clearApplicationError());
  }, [dispatch, setEditingApplication, setShowForm]);

  const handleApplicationSubmit = async (payload) => {
    try {
      if (editingApplication) {
        await dispatch(
          updateApplication({ id: editingApplication.id, ...payload })
        ).unwrap();
        closeForm();
        dispatch(fetchApplications(queryParams));
        dispatch(fetchAnalytics());
      } else {
        await dispatch(createApplication(payload)).unwrap();
        closeForm();
        dispatch(fetchAnalytics());
        if (page !== 1) {
          setPage(1);
        } else {
          dispatch(fetchApplications(queryParams));
        }
      }
    } catch {
      // Error banner is handled by applicationSlice
    }
  };

  const handleDeleteApplication = async (id) => {
    try {
      await dispatch(removeApplication(id)).unwrap();
      dispatch(fetchApplications(queryParams));
      dispatch(fetchAnalytics());
      dispatch(fetchUpcomingInterviews());
    } catch {
      // Error banner is handled by applicationSlice
    }
  };

  const handleEditApplication = (application) => {
    setEditingApplication(application);
    setShowForm(true);
  };

  const totalApplications = summary.totalApplications;
  const totalInterviews = summary.statusCounts.Interview;
  const totalOffers = summary.statusCounts.Selected;

  const pipelineData = [
    { status: "Applied", count: summary.statusCounts.Applied },
    { status: "OA", count: summary.statusCounts.OA },
    { status: "Interview", count: summary.statusCounts.Interview },
    { status: "Selected", count: summary.statusCounts.Selected }
  ];

  const startIndex =
    pagination.total === 0 ? 0 : (pagination.page - 1) * pagination.limit + 1;
  const endIndex = Math.min(
    pagination.total,
    pagination.page * pagination.limit
  );

  return (
    <>
      {/* Statistics */}
      <div className="stats">
        <StatCard title="Applications" value={totalApplications} />
        <StatCard title="Interviews" value={totalInterviews} />
        <StatCard title="Offers" value={totalOffers} />
        <StatCard title="Success Rate" value={`${analytics.successRate}%`} />
      </div>

      {/* Application Pipeline */}
      <section className="section">
        <h2>Application Pipeline</h2>

        <div className="pipeline">
          {pipelineData.map((item) => (
            <PipelineCard
              key={item.status}
              status={item.status}
              count={item.count}
            />
          ))}
        </div>
      </section>

      {/* Upcoming Interviews Preview */}
      <section className="section">
        <div className="analytics-header">
          <h2>Upcoming Interviews</h2>
          <Link to="/interviews" className="link-button">
            Manage Interviews
          </Link>
        </div>

        {upcomingLoading ? (
          <p className="empty-message">Loading upcoming interviews...</p>
        ) : upcoming.length === 0 ? (
          <p className="empty-message">No upcoming interviews scheduled.</p>
        ) : (
          <div className="upcoming-list">
            {upcoming.slice(0, 3).map((interview) => (
              <div key={interview.id} className="upcoming-item">
                <div>
                  <strong>{interview.application?.company || "Company"}</strong>
                  <span className="upcoming-sub">
                    {" "}
                    — {interview.round} ({interview.mode})
                  </span>
                </div>
                <span className="upcoming-date">
                  {new Date(interview.scheduledAt).toLocaleString()}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Analytics & Charts */}
      <AnalyticsSection analytics={analytics} loading={analyticsLoading} />

      {/* Add / Edit Application */}
      {showForm && (
        <ApplicationForm
          key={`${formResetKey}-${editingApplication?.id || "new"}`}
          initialApplication={editingApplication}
          submitting={submitting}
          serverError={applicationsError}
          onSubmit={handleApplicationSubmit}
          onCancel={closeForm}
        />
      )}

      {/* Recent Applications */}
      <section className="section">
        <h2>Recent Applications</h2>

        {!showForm && applicationsError && (
          <p className="form-error">{applicationsError}</p>
        )}

        <div className="controls-bar">
          <input
            type="text"
            placeholder="Search company, role, or location..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
          />
          <select
            value={filterStatus}
            onChange={(e) => {
              setFilterStatus(e.target.value);
              setPage(1);
            }}
          >
            <option value="All">All</option>
            <option value="Applied">Applied</option>
            <option value="OA">OA</option>
            <option value="Interview">Interview</option>
            <option value="Selected">Selected</option>
          </select>
          <select
            aria-label="Sort applications"
            value={sortOption}
            onChange={(e) => {
              setSortOption(e.target.value);
              setPage(1);
            }}
          >
            <option value="appliedDate:desc">Newest Applied</option>
            <option value="appliedDate:asc">Oldest Applied</option>
            <option value="company:asc">Company (A–Z)</option>
            <option value="company:desc">Company (Z–A)</option>
          </select>
        </div>

        <div className="application-list">
          {applicationsLoading ? (
            <p className="empty-message">Loading applications...</p>
          ) : applications.length > 0 ? (
            applications.map((application) => (
              <ApplicationCard
                key={application.id}
                application={application}
                onDelete={handleDeleteApplication}
                onEdit={handleEditApplication}
              />
            ))
          ) : (
            <p className="empty-message">No applications found.</p>
          )}
        </div>

        {pagination.total > 0 && (
          <div className="pagination-bar">
            <span className="pagination-info">
              Showing {startIndex}–{endIndex} of {pagination.total}
            </span>

            <div className="pagination-actions">
              <button
                type="button"
                disabled={pagination.page <= 1 || applicationsLoading}
                onClick={() => setPage(Math.max(1, pagination.page - 1))}
              >
                Previous
              </button>
              <span className="pagination-page">
                Page {pagination.page} of {pagination.totalPages}
              </span>
              <button
                type="button"
                disabled={
                  pagination.page >= pagination.totalPages ||
                  applicationsLoading
                }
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
    </>
  );
}

export default DashboardPage;
