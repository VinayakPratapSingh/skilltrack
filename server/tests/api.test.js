process.env.NODE_ENV = "test";
import "dotenv/config";
import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import mongoose from "mongoose";
import request from "supertest";
import connectDB from "../config/db.js";
import Activity from "../models/Activity.js";
import Application from "../models/Application.js";
import Interview from "../models/Interview.js";
import User from "../models/User.js";
import { createApp } from "../server.js";

const app = createApp();
const createdUserIds = [];

const uniqueEmail = (prefix) =>
  `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}@example.com`;

describe("SkillTrack Full-Stack API Integration Tests", () => {
  before(async () => {
    await connectDB();
  });

  after(async () => {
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
  });

  it("rejects invalid auth payloads and protects private routes", async () => {
    const unauth = await request(app).get("/api/applications");
    assert.equal(unauth.status, 401);

    const badReg = await request(app).post("/api/auth/register").send({
      name: "A",
      email: "not-an-email",
      password: "123"
    });
    assert.equal(badReg.status, 400);
    assert.ok(Array.isArray(badReg.body.errors));
  });

  it("handles register, duplicate conflict, login, forgot/reset password", async () => {
    const email = uniqueEmail("auth");

    const regRes = await request(app).post("/api/auth/register").send({
      name: "Alice Tester",
      email,
      password: "password123"
    });
    assert.equal(regRes.status, 201);
    assert.ok(regRes.body.token);
    createdUserIds.push(regRes.body.user.id);

    const dupRes = await request(app).post("/api/auth/register").send({
      name: "Alice Clone",
      email,
      password: "password123"
    });
    assert.equal(dupRes.status, 409);

    const forgotRes = await request(app)
      .post("/api/auth/forgot-password")
      .send({ email });
    assert.equal(forgotRes.status, 200);
    assert.ok(forgotRes.body.resetToken);

    const resetRes = await request(app)
      .post(`/api/auth/reset-password/${forgotRes.body.resetToken}`)
      .send({ password: "newpassword456" });
    assert.equal(resetRes.status, 200);

    const oldLogin = await request(app).post("/api/auth/login").send({
      email,
      password: "password123"
    });
    assert.equal(oldLogin.status, 401);

    const newLogin = await request(app).post("/api/auth/login").send({
      email,
      password: "newpassword456"
    });
    assert.equal(newLogin.status, 200);
    assert.ok(newLogin.body.token);
  });

  it("handles applications CRUD, pagination, analytics, interviews, activity, and user isolation", async () => {
    const userARes = await request(app).post("/api/auth/register").send({
      name: "User A",
      email: uniqueEmail("usera"),
      password: "password123"
    });
    const userBRes = await request(app).post("/api/auth/register").send({
      name: "User B",
      email: uniqueEmail("userb"),
      password: "password123"
    });

    const tokenA = userARes.body.token;
    const tokenB = userBRes.body.token;
    createdUserIds.push(userARes.body.user.id, userBRes.body.user.id);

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

  it("handles user profile update, password change, and account deletion", async () => {
    const email = uniqueEmail("profile");
    const regRes = await request(app).post("/api/auth/register").send({
      name: "Profile User",
      email,
      password: "password123"
    });
    const token = regRes.body.token;
    const userId = regRes.body.user.id;
    createdUserIds.push(userId);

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
        currentPassword: "password123",
        newPassword: "newsecret789"
      });
    assert.equal(passRes.status, 200);

    const delRes = await request(app)
      .delete("/api/users/account")
      .set("Authorization", `Bearer ${token}`)
      .send({ password: "newsecret789" });
    assert.equal(delRes.status, 200);

    const loginAfterDelete = await request(app).post("/api/auth/login").send({
      email,
      password: "newsecret789"
    });
    assert.equal(loginAfterDelete.status, 401);
  });
});
