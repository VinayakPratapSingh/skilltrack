import nodemailer from "nodemailer";

let customTransportHandler = null;

/**
 * Registers a custom email handler for automated tests.
 * Only active when NODE_ENV === "test".
 */
export const setTestEmailTransport = (handler) => {
  if (process.env.NODE_ENV !== "test") {
    throw new Error("Test email transport can only be set in test mode");
  }
  customTransportHandler = handler;
};

/**
 * Resolves the canonical frontend base URL without a trailing slash.
 */
export const getClientUrl = () => {
  const rawUrl =
    process.env.CLIENT_URL ||
    (process.env.CLIENT_ORIGIN ? process.env.CLIENT_ORIGIN.split(",")[0] : "") ||
    "http://localhost:5173";
  return rawUrl.trim().replace(/\/+$/, "");
};

/**
 * Returns true when SMTP configuration (or a test transport) is available.
 */
export const isEmailConfigured = () => {
  if (process.env.NODE_ENV === "test" && customTransportHandler) {
    return true;
  }
  return Boolean(
    process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS
  );
};

/**
 * Sends a transactional email using SMTP environment configuration.
 */
export const sendEmail = async ({ to, subject, text, html }) => {
  const from =
    process.env.EMAIL_FROM || process.env.SMTP_FROM || process.env.SMTP_USER;

  if (process.env.NODE_ENV === "test" && customTransportHandler) {
    await customTransportHandler({ from, to, subject, text, html });
    return;
  }

  if (!isEmailConfigured()) {
    const err = new Error("Email delivery service is not configured");
    err.statusCode = 503;
    throw err;
  }

  const port = Number(process.env.SMTP_PORT || 587);
  const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port,
    secure: port === 465,
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS
    }
  });

  await transporter.sendMail({
    from,
    to,
    subject,
    text,
    html
  });
};
