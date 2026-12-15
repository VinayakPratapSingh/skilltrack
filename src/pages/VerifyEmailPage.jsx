import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Link, useSearchParams } from "react-router-dom";
import { clearAuthMessages, resendVerification } from "../redux/authSlice";
import { authApi } from "../services/api";

// Deduplicates verification requests across React StrictMode double-mounts
const inFlightVerifications = new Map();

function verifyOnce(token) {
  if (!inFlightVerifications.has(token)) {
    inFlightVerifications.set(token, authApi.verifyEmail(token));
  }
  return inFlightVerifications.get(token);
}

function VerifyEmailPage() {
  const dispatch = useDispatch();
  const [searchParams] = useSearchParams();
  const token = (searchParams.get("token") || "").trim();

  const { loading } = useSelector((state) => state.auth);
  const [status, setStatus] = useState(token ? "verifying" : "error");
  const [message, setMessage] = useState(
    token ? "" : "Verification link is missing or invalid."
  );
  const [resendEmail, setResendEmail] = useState("");
  const [resendStatus, setResendStatus] = useState({ type: "", text: "" });

  useEffect(() => {
    dispatch(clearAuthMessages());
    if (!token) return;

    let active = true;

    verifyOnce(token)
      .then((data) => {
        if (!active) return;
        setStatus("success");
        setMessage(
          data?.message || "Email verified successfully. You can now log in."
        );
      })
      .catch((err) => {
        if (!active) return;
        setStatus("error");
        setMessage(
          err?.message ||
            "Verification link is invalid or has expired. Please request a new one."
        );
      });

    return () => {
      active = false;
    };
  }, [token, dispatch]);

  const handleResend = async (e) => {
    e.preventDefault();
    if (!resendEmail.trim()) {
      setResendStatus({
        type: "error",
        text: "Please enter your email address."
      });
      return;
    }

    setResendStatus({ type: "", text: "" });
    try {
      const result = await dispatch(
        resendVerification(resendEmail.trim())
      ).unwrap();
      setResendStatus({ type: "success", text: result.message });
    } catch (err) {
      setResendStatus({ type: "error", text: err });
    }
  };

  return (
    <div className="auth-wrapper">
      <section className="section auth-card">
        <h2>Email Verification</h2>

        {status === "verifying" && (
          <p className="empty-message">Verifying your email address...</p>
        )}

        {status === "success" && (
          <>
            <p className="form-success">{message}</p>
            <Link to="/login" className="auth-cta-link">
              Go to Login
            </Link>
          </>
        )}

        {status === "error" && (
          <>
            <p className="form-error">{message}</p>

            <div className="auth-info-box">
              <p>Need a new verification link?</p>
              {resendStatus.text && (
                <p
                  className={
                    resendStatus.type === "error" ? "form-error" : "form-success"
                  }
                >
                  {resendStatus.text}
                </p>
              )}
              <form className="auth-form" onSubmit={handleResend}>
                <input
                  type="email"
                  placeholder="Enter your email address"
                  value={resendEmail}
                  onChange={(e) => setResendEmail(e.target.value)}
                />
                <button type="submit" disabled={loading}>
                  {loading ? "Sending..." : "Resend Verification Email"}
                </button>
              </form>
            </div>

            <div className="auth-links">
              <Link to="/login" className="link-button">
                Back to Login
              </Link>
            </div>
          </>
        )}
      </section>
    </div>
  );
}

export default VerifyEmailPage;
