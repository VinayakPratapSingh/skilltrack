import { useCallback, useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import {
  clearInterviewError,
  createInterview,
  fetchInterviews,
  fetchUpcomingInterviews,
  removeInterview,
  updateInterview
} from "../redux/interviewSlice";
import { applicationsApi } from "../services/api";

const toLocalInputDateTime = (isoString) => {
  if (!isoString) return "";
  const date = new Date(isoString);
  const offsetMs = date.getTimezoneOffset() * 60 * 1000;
  return new Date(date.getTime() - offsetMs).toISOString().slice(0, 16);
};

function InterviewsPage() {
  const dispatch = useDispatch();
  const {
    items: interviews,
    loading,
    submitting,
    error
  } = useSelector((state) => state.interviews);

  const [applications, setApplications] = useState([]);
  const [filterMode, setFilterMode] = useState("All");
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);

  const [applicationId, setApplicationId] = useState("");
  const [round, setRound] = useState("");
  const [scheduledAt, setScheduledAt] = useState("");
  const [mode, setMode] = useState("Online");
  const [status, setStatus] = useState("Scheduled");
  const [notes, setNotes] = useState("");
  const [checklist, setChecklist] = useState([]);
  const [newTaskText, setNewTaskText] = useState("");
  const [formError, setFormError] = useState("");

  const loadInterviews = useCallback(() => {
    if (filterMode === "Upcoming") {
      dispatch(fetchInterviews({ upcoming: true }));
    } else {
      dispatch(fetchInterviews({ status: filterMode }));
    }
  }, [dispatch, filterMode]);

  useEffect(() => {
    loadInterviews();
  }, [loadInterviews]);

  useEffect(() => {
    let active = true;
    applicationsApi
      .getAll({ limit: 100, sortBy: "company", order: "asc" })
      .then((data) => {
        if (active) {
          setApplications(data.items || []);
        }
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, []);

  const resetForm = () => {
    setEditingId(null);
    setApplicationId(applications[0]?.id || "");
    setRound("");
    setScheduledAt("");
    setMode("Online");
    setStatus("Scheduled");
    setNotes("");
    setChecklist([]);
    setNewTaskText("");
    setFormError("");
    setShowForm(false);
    dispatch(clearInterviewError());
  };

  const openCreateForm = () => {
    setEditingId(null);
    setApplicationId(applications[0]?.id || "");
    setRound("");
    setScheduledAt("");
    setMode("Online");
    setStatus("Scheduled");
    setNotes("");
    setChecklist([]);
    setNewTaskText("");
    setFormError("");
    setShowForm(true);
  };

  const handleAddChecklistItem = () => {
    const trimmed = newTaskText.trim();
    if (!trimmed) return;
    setChecklist((prev) => [...prev, { text: trimmed, completed: false }]);
    setNewTaskText("");
  };

  const handleRemoveChecklistItem = (indexToRemove) => {
    setChecklist((prev) => prev.filter((_, idx) => idx !== indexToRemove));
  };

  const handleSubmit = async () => {
    if (!applicationId || !round.trim() || !scheduledAt) {
      setFormError("Please select an application, enter a round, and pick a date/time.");
      return;
    }

    setFormError("");

    const payload = {
      applicationId,
      round: round.trim(),
      scheduledAt: new Date(scheduledAt).toISOString(),
      mode,
      status,
      notes: notes.trim(),
      checklist
    };

    try {
      if (editingId !== null) {
        await dispatch(updateInterview({ id: editingId, ...payload })).unwrap();
      } else {
        await dispatch(createInterview(payload)).unwrap();
      }
      resetForm();
      loadInterviews();
      dispatch(fetchUpcomingInterviews());
    } catch {
      // Error is handled in interviewSlice
    }
  };

  const handleEdit = (interview) => {
    setEditingId(interview.id);
    setApplicationId(interview.application?.id || "");
    setRound(interview.round);
    setScheduledAt(toLocalInputDateTime(interview.scheduledAt));
    setMode(interview.mode || "Online");
    setStatus(interview.status || "Scheduled");
    setNotes(interview.notes || "");
    setChecklist(interview.checklist || []);
    setNewTaskText("");
    setFormError("");
    setShowForm(true);
  };

  const handleDelete = async (id) => {
    try {
      await dispatch(removeInterview(id)).unwrap();
      dispatch(fetchUpcomingInterviews());
    } catch {
      // Error is handled in interviewSlice
    }
  };

  const handleToggleChecklistItem = async (interview, indexToToggle) => {
    const updatedChecklist = (interview.checklist || []).map((item, idx) =>
      idx === indexToToggle ? { ...item, completed: !item.completed } : item
    );

    try {
      await dispatch(
        updateInterview({
          id: interview.id,
          checklist: updatedChecklist
        })
      ).unwrap();
      dispatch(fetchUpcomingInterviews());
    } catch {
      // Error is handled in interviewSlice
    }
  };

  return (
    <>
      <section className="section">
        <div className="analytics-header">
          <h2>Interview Management</h2>

          <div className="navbar-actions">
            <select
              aria-label="Filter interviews"
              value={filterMode}
              onChange={(e) => setFilterMode(e.target.value)}
            >
              <option value="All">All Interviews</option>
              <option value="Upcoming">Upcoming</option>
              <option value="Scheduled">Scheduled</option>
              <option value="Completed">Completed</option>
              <option value="Cancelled">Cancelled</option>
            </select>

            <button
              type="button"
              onClick={openCreateForm}
              disabled={applications.length === 0}
            >
              + Schedule Interview
            </button>
          </div>
        </div>

        {applications.length === 0 && (
          <p className="empty-message">
            Add at least one job application on the Dashboard before scheduling an interview.
          </p>
        )}

        {(error && !showForm) && <p className="form-error">{error}</p>}
      </section>

      {showForm && (
        <section className="section">
          <h2>{editingId ? "Edit Interview" : "Schedule Interview"}</h2>

          {(formError || error) && (
            <p className="form-error">{formError || error}</p>
          )}

          <div className="form-grid">
            <select
              aria-label="Select Application"
              value={applicationId}
              onChange={(e) => setApplicationId(e.target.value)}
            >
              <option value="">Select Application *</option>
              {applications.map((appItem) => (
                <option key={appItem.id} value={appItem.id}>
                  {appItem.company} — {appItem.role}
                </option>
              ))}
            </select>

            <input
              type="text"
              placeholder="Round (e.g. Technical Round 1) *"
              value={round}
              onChange={(e) => setRound(e.target.value)}
            />

            <input
              type="datetime-local"
              aria-label="Scheduled Date and Time"
              value={scheduledAt}
              onChange={(e) => setScheduledAt(e.target.value)}
            />

            <select value={mode} onChange={(e) => setMode(e.target.value)}>
              <option value="Online">Online</option>
              <option value="Onsite">Onsite</option>
              <option value="Phone">Phone</option>
            </select>

            <select value={status} onChange={(e) => setStatus(e.target.value)}>
              <option value="Scheduled">Scheduled</option>
              <option value="Completed">Completed</option>
              <option value="Cancelled">Cancelled</option>
            </select>
          </div>

          <textarea
            className="textarea-field"
            rows={3}
            placeholder="Interview notes, topics, interviewer details..."
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
          />

          <div className="checklist-builder">
            <h3>Preparation Checklist</h3>
            <div className="controls-bar">
              <input
                type="text"
                placeholder="Add prep task (e.g. Revise System Design)"
                value={newTaskText}
                onChange={(e) => setNewTaskText(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    handleAddChecklistItem();
                  }
                }}
              />
              <button
                type="button"
                className="secondary-button"
                onClick={handleAddChecklistItem}
              >
                Add Task
              </button>
            </div>

            {checklist.length > 0 && (
              <ul className="checklist-list">
                {checklist.map((item, idx) => (
                  <li key={`${item.text}-${idx}`} className="checklist-row">
                    <span>{item.text}</span>
                    <button
                      type="button"
                      className="link-button"
                      onClick={() => handleRemoveChecklistItem(idx)}
                    >
                      Remove
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="form-actions">
            <button type="button" onClick={handleSubmit} disabled={submitting}>
              {submitting
                ? "Saving..."
                : editingId
                  ? "Update Interview"
                  : "Schedule Interview"}
            </button>
            <button type="button" onClick={resetForm} disabled={submitting}>
              Cancel
            </button>
          </div>
        </section>
      )}

      <section className="section">
        <h2>Interviews ({interviews.length})</h2>

        {loading ? (
          <p className="empty-message">Loading interviews...</p>
        ) : interviews.length === 0 ? (
          <p className="empty-message">No interviews found for this filter.</p>
        ) : (
          <div className="interview-grid">
            {interviews.map((interview) => {
              const formattedDate = new Date(
                interview.scheduledAt
              ).toLocaleString();
              const completedCount = (interview.checklist || []).filter(
                (item) => item.completed
              ).length;

              return (
                <div key={interview.id} className="application-card">
                  <div className="application-header">
                    <div>
                      <h2>{interview.application?.company || "Application"}</h2>
                      <h3>
                        {interview.application?.role || ""} • {interview.round}
                      </h3>
                    </div>
                    <span
                      className={`status-badge ${interview.status.toLowerCase()}`}
                    >
                      {interview.status}
                    </span>
                  </div>

                  <div className="application-meta">
                    <span>When: {formattedDate}</span>
                    <span>Mode: {interview.mode}</span>
                  </div>

                  {interview.notes && (
                    <p className="interview-notes">{interview.notes}</p>
                  )}

                  {interview.checklist?.length > 0 && (
                    <div className="checklist-box">
                      <p className="checklist-title">
                        Prep Checklist ({completedCount}/
                        {interview.checklist.length})
                      </p>
                      {interview.checklist.map((item, idx) => (
                        <label
                          key={`${interview.id}-${idx}`}
                          className="checklist-item"
                        >
                          <input
                            type="checkbox"
                            checked={item.completed}
                            onChange={() =>
                              handleToggleChecklistItem(interview, idx)
                            }
                          />
                          <span className={item.completed ? "done-text" : ""}>
                            {item.text}
                          </span>
                        </label>
                      ))}
                    </div>
                  )}

                  <div className="application-actions">
                    <button type="button" onClick={() => handleEdit(interview)}>
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(interview.id)}
                    >
                      Delete
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </>
  );
}

export default InterviewsPage;
