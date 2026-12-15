import { useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useParams, useSearchParams } from "react-router-dom";
import {
  clearAuthMessages,
  forgotPassword,
  loginUser,
  registerUser,
  resendVerification,
  resetPassword
} from "../redux/authSlice";
import {
  PASSWORD_REQUIREMENTS_HINT,
  validateStrongPassword
} from "../utils/passwordValidation";

function AuthForm({ initialMode = null }) {
  const dispatch = useDispatch();
  const { token: paramResetToken } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const urlResetToken =
    paramResetToken ||
    searchParams.get("resetToken") ||
    searchParams.get("token") ||
    "";

  const {
    loading,
    error,
    resetMessage,
    authMessage,
    verificationPendingEmail,
    unverifiedEmail
  } = useSelector((state) => state.auth);

  const resolvedInitialMode =
    initialMode || (urlResetToken ? "reset" : "login");

  const [mode, setMode] = useState(resolvedInitialMode); // "login" | "register" | "verifyPending" | "forgot" | "reset" | "resend"
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [resetToken, setResetToken] = useState(urlResetToken);
  const [localError, setLocalError] = useState("");

  const switchMode = (nextMode, keepMessages = false) => {
    setMode(nextMode);
    setLocalError("");
    setPassword("");
    setConfirmPassword("");
    if (
      nextMode !== "reset" &&
      (searchParams.has("resetToken") || searchParams.has("token"))
    ) {
      setSearchParams({}, { replace: true });
    }
    if (!keepMessages) {
      dispatch(clearAuthMessages());
    }
  };

  const handleResendForEmail = async (targetEmail) => {
    if (!targetEmail?.trim()) {
      setLocalError("Please enter your email address.");
      return;
    }
    setLocalError("");
    try {
      await dispatch(resendVerification(targetEmail.trim())).unwrap();
    } catch {
      // Error state is handled in authSlice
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
      if (!name.trim() || !email.trim()) {
        setLocalError("Please enter your name and email address.");
        return;
      }
      const passwordError = validateStrongPassword(password, "Password");
      if (passwordError) {
        setLocalError(passwordError);
        return;
      }
      if (password !== confirmPassword) {
        setLocalError("Passwords do not match.");
        return;
      }
      try {
        await dispatch(
          registerUser({
            name: name.trim(),
            email: email.trim(),
            password
          })
        ).unwrap();
        setPassword("");
        setConfirmPassword("");
        setMode("verifyPending");
      } catch {
        // Error state is handled in authSlice
      }
      return;
    }

    if (mode === "resend") {
      await handleResendForEmail(email);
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
        setLocalError(
          "Reset token is missing. Please open the link from your email or request a new reset link."
        );
        return;
      }
      const passwordError = validateStrongPassword(password, "New password");
      if (passwordError) {
        setLocalError(passwordError);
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
  const displayedSuccess = resetMessage || authMessage;
  const pendingEmail = verificationPendingEmail || email.trim();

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
            className={
              mode === "register" || mode === "verifyPending"
                ? "auth-tab active"
                : "auth-tab"
            }
            onClick={() => switchMode("register")}
          >
            Register
          </button>
        </div>

        <h2>
          {mode === "login" && "Welcome Back"}
          {mode === "register" && "Create Your Account"}
          {mode === "verifyPending" && "Verify Your Email"}
          {mode === "resend" && "Resend Verification Email"}
          {mode === "forgot" && "Forgot Password"}
          {mode === "reset" && "Reset Password"}
        </h2>

        {displayedError && <p className="form-error">{displayedError}</p>}
        {displayedSuccess && (
          <p className="form-success">{displayedSuccess}</p>
        )}

        {mode === "login" && unverifiedEmail && (
          <div className="auth-info-box">
            <p>
              Your email <strong>{unverifiedEmail}</strong> is not verified yet.
            </p>
            <button
              type="button"
              className="secondary-button"
              disabled={loading}
              onClick={() => handleResendForEmail(unverifiedEmail)}
            >
              {loading ? "Sending..." : "Resend Verification Email"}
            </button>
          </div>
        )}

        {mode === "verifyPending" ? (
          <div className="auth-info-box">
            <p>
              We sent a verification link to{" "}
              <strong>{pendingEmail || "your email address"}</strong>. Open the
              link within 15 minutes to activate your account before logging in.
            </p>
            <div className="auth-form">
              <button
                type="button"
                disabled={loading || !pendingEmail}
                onClick={() => handleResendForEmail(pendingEmail)}
              >
                {loading ? "Sending..." : "Resend Verification Email"}
              </button>
              <button
                type="button"
                className="secondary-button"
                onClick={() => switchMode("login")}
              >
                Back to Login
              </button>
            </div>
          </div>
        ) : (
          <form className="auth-form" onSubmit={handleSubmit}>
            {mode === "register" && (
              <input
                type="text"
                placeholder="Full Name"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            )}

            {(mode === "login" ||
              mode === "register" ||
              mode === "forgot" ||
              mode === "resend") && (
              <input
                type="email"
                placeholder="Email Address"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            )}

            {mode === "reset" && !urlResetToken && (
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
                placeholder={
                  mode === "reset"
                    ? "New Password (8+ chars, strong)"
                    : mode === "register"
                      ? "Password (8+ chars, strong)"
                      : "Password"
                }
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            )}

            {(mode === "register" || mode === "reset") && (
              <>
                <input
                  type="password"
                  placeholder={
                    mode === "reset"
                      ? "Confirm New Password"
                      : "Confirm Password"
                  }
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                />
                <p className="auth-hint">{PASSWORD_REQUIREMENTS_HINT}</p>
              </>
            )}

            <button type="submit" disabled={loading}>
              {loading
                ? "Please wait..."
                : mode === "login"
                  ? "Login"
                  : mode === "register"
                    ? "Create Account"
                    : mode === "resend"
                      ? "Send Verification Link"
                      : mode === "forgot"
                        ? "Send Reset Link"
                        : "Update Password"}
            </button>
          </form>
        )}

        <div className="auth-links">
          {mode === "login" && (
            <>
              <button
                type="button"
                className="link-button"
                onClick={() => switchMode("forgot")}
              >
                Forgot password?
              </button>
              <button
                type="button"
                className="link-button"
                onClick={() => switchMode("resend")}
              >
                Resend verification email
              </button>
            </>
          )}

          {mode === "register" && (
            <button
              type="button"
              className="link-button"
              onClick={() => switchMode("resend")}
            >
              Need to resend verification email?
            </button>
          )}

          {(mode === "forgot" || mode === "resend" || mode === "reset") && (
            <button
              type="button"
              className="link-button"
              onClick={() => switchMode("login")}
            >
              Back to Login
            </button>
          )}

          {mode === "reset" && (
            <button
              type="button"
              className="link-button"
              onClick={() => switchMode("forgot")}
            >
              Request new reset link
            </button>
          )}
        </div>
      </section>
    </div>
  );
}

export default AuthForm;
