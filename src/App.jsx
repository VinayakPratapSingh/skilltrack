import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Navigate, NavLink, Route, Routes, useNavigate } from "react-router-dom";
import AuthForm from "./components/AuthForm";
import ProtectedRoute from "./components/ProtectedRoute";
import ActivityPage from "./pages/ActivityPage";
import DashboardPage from "./pages/DashboardPage";
import InterviewsPage from "./pages/InterviewsPage";
import SettingsPage from "./pages/SettingsPage";
import VerifyEmailPage from "./pages/VerifyEmailPage";
import { fetchCurrentUser, logout } from "./redux/authSlice";

function App() {
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const { user, token, authChecking } = useSelector((state) => state.auth);
  const [showAppForm, setShowAppForm] = useState(false);
  const [editingApplication, setEditingApplication] = useState(null);
  const [formResetKey, setFormResetKey] = useState(0);

  // Restore logged-in user session when a saved JWT exists
  useEffect(() => {
    if (token && !user) {
      dispatch(fetchCurrentUser());
    }
  }, [token, user, dispatch]);

  const handleOpenAddForm = () => {
    setEditingApplication(null);
    setFormResetKey((prev) => prev + 1);
    setShowAppForm(true);
    navigate("/");
  };

  const handleLogout = () => {
    setShowAppForm(false);
    setEditingApplication(null);
    dispatch(logout());
    navigate("/login", { replace: true });
  };

  return (
    <div className="app">
      {/* Navbar */}
      <header className="navbar">
        <div>
          <h1>SkillTrack</h1>
          <p>Placement Command Center</p>
        </div>

        {user && (
          <div className="navbar-actions">
            <nav className="navbar-links" aria-label="Primary navigation">
              <NavLink
                to="/"
                end
                className={({ isActive }) =>
                  isActive ? "nav-link active" : "nav-link"
                }
              >
                Dashboard
              </NavLink>
              <NavLink
                to="/interviews"
                className={({ isActive }) =>
                  isActive ? "nav-link active" : "nav-link"
                }
              >
                Interviews
              </NavLink>
              <NavLink
                to="/activity"
                className={({ isActive }) =>
                  isActive ? "nav-link active" : "nav-link"
                }
              >
                Activity
              </NavLink>
              <NavLink
                to="/settings"
                className={({ isActive }) =>
                  isActive ? "nav-link active" : "nav-link"
                }
              >
                Settings
              </NavLink>
            </nav>

            <span className="navbar-user">Hi, {user.name}</span>

            <button type="button" onClick={handleOpenAddForm}>
              + Add Application
            </button>

            <button
              type="button"
              className="navbar-logout"
              onClick={handleLogout}
            >
              Logout
            </button>
          </div>
        )}
      </header>

      {/* Main Content */}
      <main className="main-content">
        <Routes>
          <Route
            path="/login"
            element={
              authChecking ? (
                <section className="section">
                  <p className="empty-message">Checking session...</p>
                </section>
              ) : user ? (
                <Navigate to="/" replace />
              ) : (
                <AuthForm />
              )
            }
          />
          <Route path="/verify-email" element={<VerifyEmailPage />} />
          <Route
            path="/reset-password"
            element={
              authChecking ? (
                <section className="section">
                  <p className="empty-message">Checking session...</p>
                </section>
              ) : user ? (
                <Navigate to="/" replace />
              ) : (
                <AuthForm initialMode="reset" />
              )
            }
          />
          <Route
            path="/reset-password/:token"
            element={
              authChecking ? (
                <section className="section">
                  <p className="empty-message">Checking session...</p>
                </section>
              ) : user ? (
                <Navigate to="/" replace />
              ) : (
                <AuthForm initialMode="reset" />
              )
            }
          />

          <Route element={<ProtectedRoute />}>
            <Route
              path="/"
              element={
                <DashboardPage
                  showForm={showAppForm}
                  setShowForm={setShowAppForm}
                  editingApplication={editingApplication}
                  setEditingApplication={setEditingApplication}
                  formResetKey={formResetKey}
                />
              }
            />
            <Route path="/interviews" element={<InterviewsPage />} />
            <Route path="/activity" element={<ActivityPage />} />
            <Route path="/settings" element={<SettingsPage />} />
          </Route>

          <Route
            path="*"
            element={<Navigate to={user ? "/" : "/login"} replace />}
          />
        </Routes>
      </main>
    </div>
  );
}

export default App;
