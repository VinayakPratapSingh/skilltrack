import { useSelector } from "react-redux";
import { Navigate, Outlet } from "react-router-dom";

function ProtectedRoute() {
  const { user, authChecking } = useSelector((state) => state.auth);

  if (authChecking) {
    return (
      <section className="section">
        <p className="empty-message">Checking session...</p>
      </section>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  return <Outlet />;
}

export default ProtectedRoute;
