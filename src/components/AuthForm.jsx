import { useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useSearchParams } from "react-router-dom";
import {
  clearAuthMessages,
  forgotPassword,
  loginUser,
  registerUser,
  resetPassword
} from "../redux/authSlice";

function AuthForm() {
  const dispatch = useDispatch();
  const [searchParams, setSearchParams] = useSearchParams();
  const initialToken = searchParams.get("resetToken") || "";

  const { loading, error, resetMessage, devResetToken } = useSelector(
    (state) => state.auth
  );

  const [mode, setMode] = useState(initialToken ? "reset" : "login"); // "login" | "register" | "forgot" | "reset"
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [resetToken, setResetToken] = useState(initialToken);
  const [localError, setLocalError] = useState("");

  const switchMode = (nextMode, keepResetMessage = false) => {
    setMode(nextMode);
    setLocalError("");
    setPassword("");
    setConfirmPassword("");
    if (nextMode !== "reset" && searchParams.has("resetToken")) {
      setSearchParams({}, { replace: true });
    }
    if (!keepResetMessage) {
      dispatch(clearAuthMessages());
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLocalError("");

    if (mode === "login") {
      if (!email.trim() || !password) {
        setLocalError("Please enter your email and password.");
        return;
      }
      dispatch(loginUser({ email: email.trim(), password }));
      return;
    }

    if (mode === "register") {
      if (!name.trim() || !email.trim() || password.length < 6) {
        setLocalError("Please enter your name, email, and a password (6+ characters).");
        return;
      }
      dispatch(registerUser({ name: name.trim(), email: email.trim(), password }));
      return;
    }

    if (mode === "forgot") {
      if (!email.trim()) {
        setLocalError("Please enter your account email.");
        return;
      }
      dispatch(forgotPassword(email.trim()));
      return;
    }

    if (mode === "reset") {
      if (!resetToken.trim()) {
        setLocalError("Please enter your reset token.");
        return;
      }
      if (password.length < 6) {
        setLocalError("New password must be at least 6 characters.");
        return;
      }
      if (password !== confirmPassword) {
        setLocalError("Passwords do not match.");
        return;
      }

      try {
        await dispatch(
          resetPassword({ token: resetToken.trim(), password })
        ).unwrap();
        setResetToken("");
        switchMode("login", true);
      } catch {
        // Error state is handled in authSlice
      }
    }
  };

  const displayedError = localError || error;

  return (
    <div className="auth-wrapper">
      <section className="section auth-card">
        <div className="auth-tabs">
          <button
            type="button"
            className={mode === "login" ? "auth-tab active" : "auth-tab"}
            onClick={() => switchMode("login")}
          >
            Login
          </button>
          <button
            type="button"
            className={mode === "register" ? "auth-tab active" : "auth-tab"}
            onClick={() => switchMode("register")}
          >
            Register
          </button>
        </div>

        <h2>
          {mode === "login" && "Welcome Back"}
          {mode === "register" && "Create Your Account"}
          {mode === "forgot" && "Forgot Password"}
          {mode === "reset" && "Reset Password"}
        </h2>

        {displayedError && <p className="form-error">{displayedError}</p>}
        {resetMessage && <p className="form-success">{resetMessage}</p>}

        {mode === "forgot" && devResetToken && (
          <div className="dev-token-box">
            <p>
              <strong>Dev Reset Token:</strong> <code>{devResetToken}</code>
            </p>
            <button
              type="button"
              className="secondary-button"
              onClick={() => {
                setResetToken(devResetToken);
                switchMode("reset");
              }}
            >
              Use Token & Reset Password
            </button>
          </div>
        )}

        <form className="auth-form" onSubmit={handleSubmit}>
          {mode === "register" && (
            <input
              type="text"
              placeholder="Full Name"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          )}

          {(mode === "login" || mode === "register" || mode === "forgot") && (
            <input
              type="email"
              placeholder="Email Address"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          )}

          {mode === "reset" && (
            <input
              type="text"
              placeholder="Paste Reset Token"
              value={resetToken}
              onChange={(e) => setResetToken(e.target.value)}
            />
          )}

          {(mode === "login" || mode === "register" || mode === "reset") && (
            <input
              type="password"
              placeholder={mode === "reset" ? "New Password (6+ chars)" : "Password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          )}

          {mode === "reset" && (
            <input
              type="password"
              placeholder="Confirm New Password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
            />
          )}

          <button type="submit" disabled={loading}>
            {loading
              ? "Please wait..."
              : mode === "login"
                ? "Login"
                : mode === "register"
                  ? "Create Account"
                  : mode === "forgot"
                    ? "Generate Reset Token"
                    : "Update Password"}
          </button>
        </form>

        <div className="auth-links">
          {mode === "login" && (
            <button
              type="button"
              className="link-button"
              onClick={() => switchMode("forgot")}
            >
              Forgot password?
            </button>
          )}

          {mode === "forgot" && (
            <>
              <button
                type="button"
                className="link-button"
                onClick={() => switchMode("reset")}
              >
                Already have a reset token?
              </button>
              <button
                type="button"
                className="link-button"
                onClick={() => switchMode("login")}
              >
                Back to Login
              </button>
            </>
          )}

          {mode === "reset" && (
            <button
              type="button"
              className="link-button"
              onClick={() => switchMode("login")}
            >
              Back to Login
            </button>
          )}
        </div>
      </section>
    </div>
  );
}

export default AuthForm;
