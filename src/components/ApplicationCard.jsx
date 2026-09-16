function ApplicationCard({ application, onDelete, onEdit }) {
  return (
    <div className="application-card">

      <div className="application-header">

        <div>
          <h2>{application.company}</h2>
          <h3>{application.role}</h3>
        </div>

        <span className={`status-badge ${application.status.toLowerCase()}`}>
          {application.status}
        </span>

      </div>

      <div className="application-actions">

        <button onClick={() => onEdit(application)}>
          Edit
        </button>

        <button onClick={() => onDelete(application.id)}>
          Delete
        </button>

      </div>

    </div>
  );
}

export default ApplicationCard;