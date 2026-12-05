import { useState } from "react";

const getTodayInputDate = () => new Date().toISOString().slice(0, 10);

function ApplicationForm({
  initialApplication,
  submitting,
  serverError,
  onSubmit,
  onCancel
}) {
  const isEditing = Boolean(initialApplication);

  const [company, setCompany] = useState(initialApplication?.company || "");
  const [role, setRole] = useState(initialApplication?.role || "");
  const [location, setLocation] = useState(initialApplication?.location || "");
  const [salary, setSalary] = useState(initialApplication?.salary || "");
  const [appliedDate, setAppliedDate] = useState(
    initialApplication?.appliedDate
      ? initialApplication.appliedDate.slice(0, 10)
      : getTodayInputDate()
  );
  const [status, setStatus] = useState(initialApplication?.status || "Applied");
  const [formError, setFormError] = useState("");

  const handleSubmit = () => {
    const trimmedCompany = company.trim();
    const trimmedRole = role.trim();

    if (!trimmedCompany || !trimmedRole) {
      setFormError("Please enter both a company name and a role.");
      return;
    }

    setFormError("");
    onSubmit({
      company: trimmedCompany,
      role: trimmedRole,
      location: location.trim(),
      salary: salary.trim(),
      appliedDate: appliedDate || getTodayInputDate(),
      status
    });
  };

  return (
    <section className="section">
      <h2>{isEditing ? "Edit Application" : "Add Application"}</h2>

      {(formError || serverError) && (
        <p className="form-error">{formError || serverError}</p>
      )}

      <div className="form-grid">
        <input
          type="text"
          placeholder="Company *"
          value={company}
          onChange={(e) => setCompany(e.target.value)}
        />

        <input
          type="text"
          placeholder="Role *"
          value={role}
          onChange={(e) => setRole(e.target.value)}
        />

        <input
          type="text"
          placeholder="Location (e.g. Bengaluru, Remote)"
          value={location}
          onChange={(e) => setLocation(e.target.value)}
        />

        <input
          type="text"
          placeholder="Salary (e.g. 18 LPA, $120k)"
          value={salary}
          onChange={(e) => setSalary(e.target.value)}
        />

        <input
          type="date"
          aria-label="Application Date"
          value={appliedDate}
          onChange={(e) => setAppliedDate(e.target.value)}
        />

        <select value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="Applied">Applied</option>
          <option value="OA">OA</option>
          <option value="Interview">Interview</option>
          <option value="Selected">Selected</option>
        </select>
      </div>

      <div className="form-actions">
        <button onClick={handleSubmit} disabled={submitting}>
          {submitting
            ? "Saving..."
            : isEditing
              ? "Update Application"
              : "Add Application"}
        </button>

        <button type="button" onClick={onCancel} disabled={submitting}>
          Cancel
        </button>
      </div>
    </section>
  );
}

export default ApplicationForm;
