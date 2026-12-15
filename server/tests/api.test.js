process.env.NODE_ENV = "test";
import "dotenv/config";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import { after, before, beforeEach, describe, it } from "node:test";
import mongoose from "mongoose";
import request from "supertest";
import connectDB from "../config/db.js";
import Activity from "../models/Activity.js";
import Application from "../models/Application.js";
import Interview from "../models/Interview.js";
import User from "../models/User.js";
import { createApp } from "../server.js";
import { setTestEmailTransport } from "../utils/sendEmail.js";

const app = createApp({ enableRateLimit: false });
const createdUserIds = [];
const sentEmails = [];

const STRONG_PASSWORD = "Password@123";
const NEW_STRONG_PASSWORD = "NewPassword#456";

const uniqueEmail = (prefix) =>
  `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}@example.com`;

const extractTokenFromUrl = (text, paramName) => {
  const regex = new RegExp(`${paramName}=([^\\s&"']+)`);
  const match = text.match(regex);
  return match ? decodeURIComponent(match[1]) : null;
};

/**
 * Helper to register a user, capture their verification email, verify them, and log in.
 */
async function registerAndVerifyUser({
  name = "Test User",
  email = uniqueEmail("user"),
  password = STRONG_PASSWORD
} = {}) {
  const regRes = await request(app).post("/api/auth/register").send({
    name,
    email,
    password
  });
  assert.equal(regRes.status, 201);
  assert.equal(regRes.body.token, undefined);
  assert.equal(regRes.body.requiresVerification, true);
  assert.equal(regRes.body.user.isEmailVerified, false);
  createdUserIds.push(regRes.body.user.id);

  const emailPayload = sentEmails.find((item) => item.to === email.toLowerCase());
  assert.ok(emailPayload, "Expected verification email to be sent");

  const verificationToken = extractTokenFromUrl(emailPayload.text, "token");
  assert.ok(verificationToken, "Expected verification token in email link");

  const verifyRes = await request(app)
    .post("/api/auth/verify-email")
    .send({ token: verificationToken });
  assert.equal(verifyRes.status, 200);

  const loginRes = await request(app).post("/api/auth/login").send({
    email,
    password
  });
  assert.equal(loginRes.status, 200);
  assert.ok(loginRes.body.token);

  return {
    user: loginRes.body.user,
    token: loginRes.body.token,
    email,
    password
  };
}

describe("SkillTrack Full-Stack API Integration Tests", () => {
  before(async () => {
    setTestEmailTransport(async (mail) => {
      sentEmails.push(mail);
    });
    await connectDB();
  });

  beforeEach(() => {
    sentEmails.length = 0;
  });

  after(async () => {
    setTestEmailTransport(null);
    if (createdUserIds.length > 0) {
      await Promise.all([
        Activity.deleteMany({ user: { $in: createdUserIds } }),
        Interview.deleteMany({ user: { $in: createdUserIds } }),
        Application.deleteMany({ user: { $in: createdUserIds } }),
        User.deleteMany({ _id: { $in: createdUserIds } })
      ]);
    }
    await mongoose.disconnect();
  });

  it("serves health check and OpenAPI specification", async () => {
    const healthRes = await request(app).get("/api/health");
    assert.equal(healthRes.status, 200);
    assert.deepEqual(healthRes.body, { status: "ok" });

    const docsRes = await request(app).get("/api/docs.json");
    assert.equal(docsRes.status, 200);
    assert.equal(docsRes.body.info.title, "SkillTrack API");
    assert.ok(docsRes.body.paths["/auth/verify-email"]);
    assert.ok(docsRes.body.paths["/auth/resend-verification"]);
  });

  it("rejects invalid email formats, weak passwords, and protects private routes", async () => {
    const unauth = await request(app).get("/api/applications");
    assert.equal(unauth.status, 401);

    const invalidEmailReg = await request(app).post("/api/auth/register").send({
      name: "Alice",
      email: "not-an-email",
      password: STRONG_PASSWORD
    });
    assert.equal(invalidEmailReg.status, 400);
    assert.ok(Array.isArray(invalidEmailReg.body.errors));

    const weakPasswordReg = await request(app).post("/api/auth/register").send({
      name: "Alice",
      email: uniqueEmail("weak"),
      password: "weak"
    });
    assert.equal(weakPasswordReg.status, 400);
    assert.ok(Array.isArray(weakPasswordReg.body.errors));
  });

  it("handles email verification, duplicate conflict, login gating, and resend verification", async () => {
    const email = uniqueEmail("verify");

    const regRes = await request(app).post("/api/auth/register").send({
      name: "Alice Tester",
      email,
      password: STRONG_PASSWORD
    });
    assert.equal(regRes.status, 201);
    assert.equal(regRes.body.token, undefined);
    assert.equal(regRes.body.user.isEmailVerified, false);
    createdUserIds.push(regRes.body.user.id);

    // Duplicate email rejected
    const dupRes = await request(app).post("/api/auth/register").send({
      name: "Alice Clone",
      email,
      password: STRONG_PASSWORD
    });
    assert.equal(dupRes.status, 409);

    // Unverified login blocked with 403
    const unverifiedLogin = await request(app).post("/api/auth/login").send({
      email,
      password: STRONG_PASSWORD
    });
    assert.equal(unverifiedLogin.status, 403);
    assert.equal(unverifiedLogin.body.code, "EMAIL_NOT_VERIFIED");

    // Verify stored token in DB is SHA-256 hashed, not plaintext
    const firstEmail = sentEmails.find((m) => m.to === email);
    assert.ok(firstEmail);
    const firstRawToken = extractTokenFromUrl(firstEmail.text, "token");
    assert.ok(firstRawToken);
    const storedUser = await User.findById(regRes.body.user.id).select(
      "+emailVerificationToken +emailVerificationExpire"
    );
    assert.notEqual(storedUser.emailVerificationToken, firstRawToken);
    assert.equal(
      storedUser.emailVerificationToken,
      crypto.createHash("sha256").update(firstRawToken).digest("hex")
    );

    // Invalid verification token rejected
    const invalidVerify = await request(app)
      .post("/api/auth/verify-email")
      .send({ token: "invalid-token-value" });
    assert.equal(invalidVerify.status, 400);

    // Expired verification token rejected
    storedUser.emailVerificationExpire = new Date(Date.now() - 60 * 1000);
    await storedUser.save({ validateBeforeSave: false });
    const expiredVerify = await request(app)
      .post("/api/auth/verify-email")
      .send({ token: firstRawToken });
    assert.equal(expiredVerify.status, 400);

    // Resend verification for unverified user sends a fresh token
    sentEmails.length = 0;
    const resendRes = await request(app)
      .post("/api/auth/resend-verification")
      .send({ email });
    assert.equal(resendRes.status, 200);
    assert.equal(sentEmails.length, 1);
    const freshToken = extractTokenFromUrl(sentEmails[0].text, "token");
    assert.ok(freshToken);
    assert.notEqual(freshToken, firstRawToken);

    // Valid verification succeeds
    const validVerify = await request(app)
      .post("/api/auth/verify-email")
      .send({ token: freshToken });
    assert.equal(validVerify.status, 200);

    // Verification token is single-use
    const reuseVerify = await request(app)
      .post("/api/auth/verify-email")
      .send({ token: freshToken });
    assert.equal(reuseVerify.status, 400);

    // Verified login succeeds and returns JWT
    const loginRes = await request(app).post("/api/auth/login").send({
      email,
      password: STRONG_PASSWORD
    });
    assert.equal(loginRes.status, 200);
    assert.ok(loginRes.body.token);
    assert.equal(loginRes.body.user.isEmailVerified, true);

    // Resend verification for verified user and nonexistent user return identical generic response without sending emails
    sentEmails.length = 0;
    const verifiedResend = await request(app)
      .post("/api/auth/resend-verification")
      .send({ email });
    const missingResend = await request(app)
      .post("/api/auth/resend-verification")
      .send({ email: uniqueEmail("missing") });
    assert.equal(verifiedResend.status, 200);
    assert.equal(missingResend.status, 200);
    assert.equal(verifiedResend.body.message, missingResend.body.message);
    assert.equal(sentEmails.length, 0);
  });

  it("handles forgot password, reset token security, session invalidation, and subsequent login", async () => {
    const { email, token: sessionTokenBeforeReset, user } =
      await registerAndVerifyUser({
        name: "Reset Tester",
        email: uniqueEmail("reset")
      });

    sentEmails.length = 0;

    // Forgot password for nonexistent email returns generic 200 without sending email or exposing token
    const missingForgot = await request(app)
      .post("/api/auth/forgot-password")
      .send({ email: uniqueEmail("noaccount") });
    assert.equal(missingForgot.status, 200);
    assert.equal(missingForgot.body.resetToken, undefined);
    assert.equal(sentEmails.length, 0);

    // Forgot password for existing user returns identical message, sends email, never returns raw token
    const forgotRes = await request(app)
      .post("/api/auth/forgot-password")
      .send({ email });
    assert.equal(forgotRes.status, 200);
    assert.equal(forgotRes.body.resetToken, undefined);
    assert.equal(forgotRes.body.message, missingForgot.body.message);
    assert.equal(sentEmails.length, 1);

    const resetToken = extractTokenFromUrl(sentEmails[0].text, "resetToken");
    assert.ok(resetToken);

    // Verify stored reset token is SHA-256 hashed
    const userWithReset = await User.findById(user.id).select(
      "+resetPasswordToken +resetPasswordExpire"
    );
    assert.notEqual(userWithReset.resetPasswordToken, resetToken);
    assert.equal(
      userWithReset.resetPasswordToken,
      crypto.createHash("sha256").update(resetToken).digest("hex")
    );

    // Invalid reset token rejected
    const invalidReset = await request(app)
      .post("/api/auth/reset-password/nonexistent-token")
      .send({ password: NEW_STRONG_PASSWORD });
    assert.equal(invalidReset.status, 400);

    // Expired reset token rejected
    const originalExpire = userWithReset.resetPasswordExpire;
    userWithReset.resetPasswordExpire = new Date(Date.now() - 60 * 1000);
    await userWithReset.save({ validateBeforeSave: false });
    const expiredReset = await request(app)
      .post(`/api/auth/reset-password/${resetToken}`)
      .send({ password: NEW_STRONG_PASSWORD });
    assert.equal(expiredReset.status, 400);

    // Restore valid expiry for reset test
    userWithReset.resetPasswordExpire = originalExpire;
    await userWithReset.save({ validateBeforeSave: false });

    // Weak password on reset rejected
    const weakReset = await request(app)
      .post(`/api/auth/reset-password/${resetToken}`)
      .send({ password: "short" });
    assert.equal(weakReset.status, 400);

    // Valid reset succeeds
    const resetRes = await request(app)
      .post(`/api/auth/reset-password/${resetToken}`)
      .send({ password: NEW_STRONG_PASSWORD });
    assert.equal(resetRes.status, 200);

    // Reused reset token rejected (single-use)
    const reuseReset = await request(app)
      .post(`/api/auth/reset-password/${resetToken}`)
      .send({ password: "AnotherStrong#789" });
    assert.equal(reuseReset.status, 400);

    // Prior JWT session invalidated after password reset
    const oldSessionCheck = await request(app)
      .get("/api/auth/me")
      .set("Authorization", `Bearer ${sessionTokenBeforeReset}`);
    assert.equal(oldSessionCheck.status, 401);

    // Old password login rejected, new password login succeeds
    const oldLogin = await request(app).post("/api/auth/login").send({
      email,
      password: STRONG_PASSWORD
    });
    assert.equal(oldLogin.status, 401);

    const newLogin = await request(app).post("/api/auth/login").send({
      email,
      password: NEW_STRONG_PASSWORD
    });
    assert.equal(newLogin.status, 200);
    assert.ok(newLogin.body.token);

    const newSessionCheck = await request(app)
      .get("/api/auth/me")
      .set("Authorization", `Bearer ${newLogin.body.token}`);
    assert.equal(newSessionCheck.status, 200);
  });

  it("enforces rate limiting on register, login, forgot-password, and resend-verification", async () => {
    const rateLimitedApp = createApp({ enableRateLimit: true });

    // forgot-password limit is 5 per window
    for (let i = 0; i < 5; i += 1) {
      const res = await request(rateLimitedApp)
        .post("/api/auth/forgot-password")
        .send({ email: uniqueEmail(`rl_forgot_${i}`) });
      assert.equal(res.status, 200);
    }
    const forgotBlocked = await request(rateLimitedApp)
      .post("/api/auth/forgot-password")
      .send({ email: uniqueEmail("rl_forgot_blocked") });
    assert.equal(forgotBlocked.status, 429);

    // resend-verification limit is 5 per window
    for (let i = 0; i < 5; i += 1) {
      const res = await request(rateLimitedApp)
        .post("/api/auth/resend-verification")
        .send({ email: uniqueEmail(`rl_resend_${i}`) });
      assert.equal(res.status, 200);
    }
    const resendBlocked = await request(rateLimitedApp)
      .post("/api/auth/resend-verification")
      .send({ email: uniqueEmail("rl_resend_blocked") });
    assert.equal(resendBlocked.status, 429);

    // login limit is 10 per window
    for (let i = 0; i < 10; i += 1) {
      const res = await request(rateLimitedApp)
        .post("/api/auth/login")
        .send({ email: uniqueEmail(`rl_login_${i}`), password: STRONG_PASSWORD });
      assert.equal(res.status, 401);
    }
    const loginBlocked = await request(rateLimitedApp)
      .post("/api/auth/login")
      .send({ email: uniqueEmail("rl_login_blocked"), password: STRONG_PASSWORD });
    assert.equal(loginBlocked.status, 429);

    // register limit is 10 per window
    for (let i = 0; i < 10; i += 1) {
      const res = await request(rateLimitedApp)
        .post("/api/auth/register")
        .send({ name: "A", email: "invalid-email", password: "weak" });
      assert.equal(res.status, 400);
    }
    const registerBlocked = await request(rateLimitedApp)
      .post("/api/auth/register")
      .send({ name: "A", email: "invalid-email", password: "weak" });
    assert.equal(registerBlocked.status, 429);
  });

  it("handles applications CRUD, pagination, analytics, interviews, activity, and user isolation", async () => {
    const { token: tokenA } = await registerAndVerifyUser({
      name: "User A",
      email: uniqueEmail("usera")
    });
    const { token: tokenB } = await registerAndVerifyUser({
      name: "User B",
      email: uniqueEmail("userb")
    });

    // Create 2 applications for User A
    const app1 = await request(app)
      .post("/api/applications")
      .set("Authorization", `Bearer ${tokenA}`)
      .send({
        company: "Stripe",
        role: "Backend Engineer",
        location: "Remote",
        salary: "$150k",
        appliedDate: "2026-12-01",
        status: "Applied"
      });
    assert.equal(app1.status, 201);

    const app2 = await request(app)
      .post("/api/applications")
      .set("Authorization", `Bearer ${tokenA}`)
      .send({
        company: "Google",
        role: "SWE",
        location: "Bengaluru",
        salary: "30 LPA",
        appliedDate: "2026-12-02",
        status: "Selected"
      });
    assert.equal(app2.status, 201);

    // Update status of app1 -> triggers STATUS_CHANGED activity
    const updateApp1 = await request(app)
      .put(`/api/applications/${app1.body.id}`)
      .set("Authorization", `Bearer ${tokenA}`)
      .send({ status: "Interview" });
    assert.equal(updateApp1.status, 200);
    assert.equal(updateApp1.body.status, "Interview");

    // Pagination & sorting
    const listRes = await request(app)
      .get("/api/applications?page=1&limit=1&sortBy=company&order=asc")
      .set("Authorization", `Bearer ${tokenA}`);
    assert.equal(listRes.status, 200);
    assert.equal(listRes.body.items.length, 1);
    assert.equal(listRes.body.items[0].company, "Google");
    assert.equal(listRes.body.pagination.totalPages, 2);
    assert.equal(listRes.body.summary.totalApplications, 2);

    // Analytics
    const analyticsRes = await request(app)
      .get("/api/applications/analytics")
      .set("Authorization", `Bearer ${tokenA}`);
    assert.equal(analyticsRes.status, 200);
    assert.equal(analyticsRes.body.totalApplications, 2);
    assert.equal(analyticsRes.body.interviewRate, 100);
    assert.equal(analyticsRes.body.successRate, 50);
    assert.equal(analyticsRes.body.monthlyApplications.length, 6);

    // User isolation: User B cannot see or edit User A's data
    const bList = await request(app)
      .get("/api/applications")
      .set("Authorization", `Bearer ${tokenB}`);
    assert.equal(bList.body.items.length, 0);

    const bUpdateA = await request(app)
      .put(`/api/applications/${app1.body.id}`)
      .set("Authorization", `Bearer ${tokenB}`)
      .send({ status: "Selected" });
    assert.equal(bUpdateA.status, 404);

    // Interview CRUD + checklist
    const futureDate = new Date(Date.now() + 86400000).toISOString();
    const intRes = await request(app)
      .post("/api/interviews")
      .set("Authorization", `Bearer ${tokenA}`)
      .send({
        applicationId: app1.body.id,
        round: "System Design",
        scheduledAt: futureDate,
        mode: "Online",
        notes: "Review distributed caching",
        checklist: [{ text: "Practice Redis", completed: false }]
      });
    assert.equal(intRes.status, 201);

    const upcomingRes = await request(app)
      .get("/api/interviews?upcoming=true")
      .set("Authorization", `Bearer ${tokenA}`);
    assert.equal(upcomingRes.status, 200);
    assert.equal(upcomingRes.body.length, 1);

    const completeInt = await request(app)
      .put(`/api/interviews/${intRes.body.id}`)
      .set("Authorization", `Bearer ${tokenA}`)
      .send({
        status: "Completed",
        checklist: [{ text: "Practice Redis", completed: true }]
      });
    assert.equal(completeInt.status, 200);
    assert.equal(completeInt.body.checklist[0].completed, true);

    // Activity history includes APPLICATION_CREATED, STATUS_CHANGED, INTERVIEW_SCHEDULED, INTERVIEW_COMPLETED
    const actRes = await request(app)
      .get("/api/activities")
      .set("Authorization", `Bearer ${tokenA}`);
    assert.equal(actRes.status, 200);
    const types = actRes.body.items.map((item) => item.type);
    assert.ok(types.includes("APPLICATION_CREATED"));
    assert.ok(types.includes("STATUS_CHANGED"));
    assert.ok(types.includes("INTERVIEW_SCHEDULED"));
    assert.ok(types.includes("INTERVIEW_COMPLETED"));

    // Cascading interview delete when application is deleted
    const delApp1 = await request(app)
      .delete(`/api/applications/${app1.body.id}`)
      .set("Authorization", `Bearer ${tokenA}`);
    assert.equal(delApp1.status, 200);

    const intAfterDel = await request(app)
      .get("/api/interviews")
      .set("Authorization", `Bearer ${tokenA}`);
    assert.equal(intAfterDel.body.length, 0);
  });

  it("handles user profile update, password change with session invalidation, and account deletion", async () => {
    const { email, token } = await registerAndVerifyUser({
      name: "Profile User",
      email: uniqueEmail("profile")
    });

    const profileRes = await request(app)
      .put("/api/users/profile")
      .set("Authorization", `Bearer ${token}`)
      .send({
        name: "Updated Name",
        targetRole: "Backend Engineer",
        targetLocation: "Remote"
      });
    assert.equal(profileRes.status, 200);
    assert.equal(profileRes.body.user.name, "Updated Name");
    assert.equal(profileRes.body.user.targetRole, "Backend Engineer");

    const passRes = await request(app)
      .put("/api/users/password")
      .set("Authorization", `Bearer ${token}`)
      .send({
        currentPassword: STRONG_PASSWORD,
        newPassword: NEW_STRONG_PASSWORD
      });
    assert.equal(passRes.status, 200);
    assert.ok(passRes.body.token);

    // Old token invalidated after password change
    const oldTokenCheck = await request(app)
      .get("/api/auth/me")
      .set("Authorization", `Bearer ${token}`);
    assert.equal(oldTokenCheck.status, 401);

    const delRes = await request(app)
      .delete("/api/users/account")
      .set("Authorization", `Bearer ${passRes.body.token}`)
      .send({ password: NEW_STRONG_PASSWORD });
    assert.equal(delRes.status, 200);

    const loginAfterDelete = await request(app).post("/api/auth/login").send({
      email,
      password: NEW_STRONG_PASSWORD
    });
    assert.equal(loginAfterDelete.status, 401);
  });
});
