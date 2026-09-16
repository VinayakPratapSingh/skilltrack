import { useEffect, useState } from "react";
import { useSelector, useDispatch } from "react-redux";
import {
  addApplication,
  deleteApplication,
  editApplication
} from "./redux/applicationSlice";
import StatCard from "./components/StatCard";
import PipelineCard from "./components/PipelineCard";
import ApplicationCard from "./components/ApplicationCard";



function App() {

  const applications = useSelector(
    (state) => state.applications
  );

  const dispatch = useDispatch();

  const [company, setCompany] = useState("");
  const [role, setRole] = useState("");
  const [status, setStatus] = useState("Applied");
  const [editingId, setEditingId] = useState(null);
  const [search, setSearch] = useState("");
  const [filterStatus, setFilterStatus] = useState("All");
  const [showForm, setShowForm] = useState(false);

  useEffect(() => {
    localStorage.setItem(
      "applications",
      JSON.stringify(applications)
    );
  }, [applications]);


  // ADD APPLICATION
  const handleApplicationSubmit = () => {

    if (editingId !== null) {

      dispatch(
        editApplication({
          id: editingId,
          company: company,
          role: role,
          status: status
        })
      );

      setEditingId(null);

    } else {

      const newApplication = {
        id: Date.now(),
        company: company,
        role: role,
        status: status
      };

      dispatch(addApplication(newApplication));
    }

    setCompany("");
    setRole("");
    setStatus("Applied");
    setShowForm(false);
  };


  // DELETE APPLICATION
  const handleDeleteApplication = (id) => {
    dispatch(deleteApplication(id));
  };
  const handleEditApplication = (application) => {
    setCompany(application.company);
    setRole(application.role);
    setStatus(application.status);
    setEditingId(application.id);
    setShowForm(true);
  };


  // STATISTICS
  const totalApplications = applications.length;

  const totalInterviews = applications.filter(
    (application) => application.status === "Interview"
  ).length;

  const totalOffers = applications.filter(
    (application) => application.status === "Selected"
  ).length;


  // PIPELINE DATA
  const pipelineData = [
    {
      status: "Applied",
      count: applications.filter(
        (application) => application.status === "Applied"
      ).length
    },

    {
      status: "OA",
      count: applications.filter(
        (application) => application.status === "OA"
      ).length
    },

    {
      status: "Interview",
      count: applications.filter(
        (application) => application.status === "Interview"
      ).length
    },

    {
      status: "Selected",
      count: applications.filter(
        (application) => application.status === "Selected"
      ).length
    }
  ];
  const filteredApplications = applications.filter((application) => {

    const matchesSearch =
      application.company.toLowerCase().includes(search.toLowerCase()) ||
      application.role.toLowerCase().includes(search.toLowerCase());

    const matchesStatus =
      filterStatus === "All" ||
      application.status === filterStatus;

    return matchesSearch && matchesStatus;
  });


  return (
    <div className="app">

      {/* Navbar */}
      <header className="navbar">

        <div>
          <h1>SkillTrack</h1>
          <p>Placement Command Center</p>
        </div>

        <button onClick={() => setShowForm(true)}>
          + Add Application
        </button>

      </header>


      {/* Main Content */}
      <main className="main-content">


        {/* Statistics */}
        <div className="stats">

          <StatCard
            title="Applications"
            value={totalApplications}
          />

          <StatCard
            title="Interviews"
            value={totalInterviews}
          />

          <StatCard
            title="Offers"
            value={totalOffers}
          />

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


        {/* Add Application */}

        {showForm && (
          <section className="section">

            <h2>
              {editingId !== null
                ? "Edit Application"
                : "Add Application"}
            </h2>

            <input
              type="text"
              placeholder="Company"
              value={company}
              onChange={(e) => setCompany(e.target.value)}
            />

            <input
              type="text"
              placeholder="Role"
              value={role}
              onChange={(e) => setRole(e.target.value)}
            />

            <select
              value={status}
              onChange={(e) => setStatus(e.target.value)}
            >

              <option value="Applied">Applied</option>
              <option value="OA">OA</option>
              <option value="Interview">Interview</option>
              <option value="Selected">Selected</option>

            </select>

            <button onClick={handleApplicationSubmit}>
              {editingId !== null ? "Update Application" : "Add Application"}
            </button>
            {editingId !== null && (
              <button
                onClick={() => {
                  setEditingId(null);
                  setCompany("");
                  setRole("");
                  setStatus("Applied");
                  setShowForm(false);
                }}
              >
                Cancel
              </button>
            )}

          </section>)}


        {/* Recent Applications */}
        <section className="section">

          <h2>Recent Applications</h2>
          <input
            type="text"
            placeholder="Search company or role..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
          >
            <option value="All">All</option>
            <option value="Applied">Applied</option>
            <option value="OA">OA</option>
            <option value="Interview">Interview</option>
            <option value="Selected">Selected</option>
          </select>

          <div className="application-list">

            {filteredApplications.length > 0 ? (

              filteredApplications.map((application) => (

                <ApplicationCard
                  key={application.id}
                  application={application}
                  onDelete={handleDeleteApplication}
                  onEdit={handleEditApplication}
                />

              ))

            ) : (

              <p className="empty-message">
                No applications found.
              </p>

            )}

          </div>

        </section>


      </main>

    </div>
  );
}

export default App;