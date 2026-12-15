import { useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import {
  changePassword,
  deleteAccount,
  updateProfile
} from "../redux/authSlice";
import {
  PASSWORD_REQUIREMENTS_HINT,
  validateStrongPassword
} from "../utils/passwordValidation";

function SettingsPage() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { user, loading } = useSelector((state) => state.auth);

  const [name, setName] = useState(user?.name || "");
  const [email, setEmail] = useState(user?.email || "");
  const [targetRole, setTargetRole] = useState(user?.targetRole || "");
  const [targetLocation, setTargetLocation] = useState(
    user?.targetLocation || ""
  );
  const [profileStatus, setProfileStatus] = useState({ type: "", text: "" });

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordStatus, setPasswordStatus] = useState({ type: "", text: "" });

  const [deletePassword, setDeletePassword] = useState("");
  const [deleteError, setDeleteError] = useState("");

  const handleProfileSubmit = async (e) => {
    e.preventDefault();
    if (!name.trim() || !email.trim()) {
      setProfileStatus({
        type: "error",
        text: "Name and email are required."
      });
      return;
    }

    setProfileStatus({ type: "", text: "" });

    try {
      const result = await dispatch(
        updateProfile({
          name: name.trim(),
          email: email.trim(),
          targetRole: targetRole.trim(),
          targetLocation: targetLocation.trim()
        })
      ).unwrap();
      setProfileStatus({ type: "success", text: result.message });
    } catch (err) {
      setProfileStatus({ type: "error", text: err });
    }
  };

  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    if (!currentPassword) {
      setPasswordStatus({
        type: "error",
        text: "Please enter your current password."
      });
      return;
    }
    const passwordError = validateStrongPassword(newPassword, "New password");
    if (passwordError) {
      setPasswordStatus({
        type: "error",
        text: passwordError
      });
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordStatus({
        type: "error",
        text: "New passwords do not match."
      });
      return;
    }

    setPasswordStatus({ type: "", text: "" });

    try {
      const result = await dispatch(
        changePassword({ currentPassword, newPassword })
      ).unwrap();
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setPasswordStatus({ type: "success", text: result.message });
    } catch (err) {
      setPasswordStatus({ type: "error", text: err });
    }
  };

  const handleDeleteAccount = async (e) => {
    e.preventDefault();
    if (!deletePassword) {
      setDeleteError("Enter your password to confirm account deletion.");
      return;
    }

    setDeleteError("");

    try {
      await dispatch(deleteAccount(deletePassword)).unwrap();
      navigate("/login", { replace: true });
    } catch (err) {
      setDeleteError(err);
    }
  };

  return (
    <div className="settings-stack">
      <section className="section">
        <h2>Profile Settings</h2>

        {profileStatus.text && (
          <p
            className={
              profileStatus.type === "error" ? "form-error" : "form-success"
            }
          >
            {profileStatus.text}
          </p>
        )}

        <form onSubmit={handleProfileSubmit}>
          <div className="form-grid">
            <input
              type="text"
              placeholder="Full Name *"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
            <input
              type="email"
              placeholder="Email Address *"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
            <input
              type="text"
              placeholder="Target Role (e.g. Backend Engineer)"
              value={targetRole}
              onChange={(e) => setTargetRole(e.target.value)}
            />
            <input
              type="text"
              placeholder="Preferred Location (e.g. Remote, Bengaluru)"
              value={targetLocation}
              onChange={(e) => setTargetLocation(e.target.value)}
            />
          </div>

          <p className="auth-hint">{PASSWORD_REQUIREMENTS_HINT}</p>

          <button type="submit" disabled={loading}>
            {loading ? "Saving..." : "Save Profile"}
          </button>
        </form>
      </section>

      <section className="section">
        <h2>Change Password</h2>

        {passwordStatus.text && (
          <p
            className={
              passwordStatus.type === "error" ? "form-error" : "form-success"
            }
          >
            {passwordStatus.text}
          </p>
        )}

        <form onSubmit={handlePasswordSubmit}>
          <div className="form-grid">
            <input
              type="password"
              placeholder="Current Password *"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
            />
            <input
              type="password"
              placeholder="New Password (8+ chars, strong) *"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
            />
            <input
              type="password"
              placeholder="Confirm New Password *"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
            />
          </div>

          <p className="auth-hint">{PASSWORD_REQUIREMENTS_HINT}</p>

          <button type="submit" disabled={loading}>
            {loading ? "Updating..." : "Update Password"}
          </button>
        </form>
      </section>

      <section className="section danger-zone">
        <h2>Delete Account</h2>
        <p className="danger-note">
          Permanently deletes your account, job applications, interviews, and
          activity history. This action cannot be undone.
        </p>

        {deleteError && <p className="form-error">{deleteError}</p>}

        <form className="controls-bar" onSubmit={handleDeleteAccount}>
          <input
            type="password"
            placeholder="Confirm with your password"
            value={deletePassword}
            onChange={(e) => setDeletePassword(e.target.value)}
          />
          <button type="submit" className="danger-button" disabled={loading}>
            Delete Account
          </button>
        </form>
      </section>
    </div>
  );
}

export default SettingsPage;
