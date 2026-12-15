const openApiSpec = {
  openapi: "3.0.3",
  info: {
    title: "SkillTrack API",
    version: "1.0.0",
    description:
      "REST API for SkillTrack — Job Application, Interview, Analytics, and Career Tracking Platform."
  },
  servers: [
    {
      url: "/api",
      description: "API Base Path"
    }
  ],
  components: {
    securitySchemes: {
      bearerAuth: {
        type: "http",
        scheme: "bearer",
        bearerFormat: "JWT"
      }
    }
  },
  paths: {
    "/health": {
      get: {
        tags: ["Health"],
        summary: "API health check",
        responses: {
          200: { description: "Server is healthy" }
        }
      }
    },
    "/auth/register": {
      post: {
        tags: ["Authentication"],
        summary: "Register a new user account and send verification email",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["name", "email", "password"],
                properties: {
                  name: { type: "string" },
                  email: { type: "string", format: "email" },
                  password: { type: "string", minLength: 8 }
                }
              }
            }
          }
        },
        responses: {
          201: { description: "User registered; verification email sent" },
          400: { description: "Validation error" },
          409: { description: "Email already exists" },
          429: { description: "Too many registration attempts" }
        }
      }
    },
    "/auth/verify-email": {
      post: {
        tags: ["Authentication"],
        summary: "Verify user email address using verification token",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["token"],
                properties: {
                  token: { type: "string" }
                }
              }
            }
          }
        },
        responses: {
          200: { description: "Email verified successfully" },
          400: { description: "Invalid or expired verification token" }
        }
      }
    },
    "/auth/verify-email/{token}": {
      get: {
        tags: ["Authentication"],
        summary: "Verify user email address using URL token parameter",
        parameters: [
          {
            name: "token",
            in: "path",
            required: true,
            schema: { type: "string" }
          }
        ],
        responses: {
          200: { description: "Email verified successfully" },
          400: { description: "Invalid or expired verification token" }
        }
      }
    },
    "/auth/resend-verification": {
      post: {
        tags: ["Authentication"],
        summary: "Resend email verification link",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["email"],
                properties: {
                  email: { type: "string", format: "email" }
                }
              }
            }
          }
        },
        responses: {
          200: { description: "Generic confirmation returned" },
          429: { description: "Too many verification email requests" }
        }
      }
    },
    "/auth/login": {
      post: {
        tags: ["Authentication"],
        summary: "Log in with verified email and password",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["email", "password"],
                properties: {
                  email: { type: "string", format: "email" },
                  password: { type: "string" }
                }
              }
            }
          }
        },
        responses: {
          200: { description: "Authenticated with JWT" },
          401: { description: "Invalid credentials" },
          403: { description: "Email not verified" },
          429: { description: "Too many login attempts" }
        }
      }
    },
    "/auth/me": {
      get: {
        tags: ["Authentication"],
        summary: "Get current authenticated user",
        security: [{ bearerAuth: [] }],
        responses: {
          200: { description: "User profile" },
          401: { description: "Unauthorized" }
        }
      }
    },
    "/auth/forgot-password": {
      post: {
        tags: ["Authentication"],
        summary: "Send password reset email if account exists",
        responses: {
          200: { description: "Generic confirmation returned" },
          429: { description: "Too many password reset requests" }
        }
      }
    },
    "/auth/reset-password/{token}": {
      post: {
        tags: ["Authentication"],
        summary: "Reset password using reset token and invalidate prior JWT sessions",
        parameters: [
          {
            name: "token",
            in: "path",
            required: true,
            schema: { type: "string" }
          }
        ],
        responses: {
          200: { description: "Password reset successful" },
          400: { description: "Invalid or expired token" }
        }
      }
    },
    "/applications": {
      get: {
        tags: ["Applications"],
        summary: "List user applications with search, filter, sort & pagination",
        security: [{ bearerAuth: [] }],
        parameters: [
          { name: "search", in: "query", schema: { type: "string" } },
          {
            name: "status",
            in: "query",
            schema: {
              type: "string",
              enum: ["All", "Applied", "OA", "Interview", "Selected"]
            }
          },
          {
            name: "sortBy",
            in: "query",
            schema: {
              type: "string",
              enum: ["appliedDate", "createdAt", "company", "role", "status"]
            }
          },
          {
            name: "order",
            in: "query",
            schema: { type: "string", enum: ["asc", "desc"] }
          },
          { name: "page", in: "query", schema: { type: "integer" } },
          { name: "limit", in: "query", schema: { type: "integer" } }
        ],
        responses: {
          200: { description: "Paginated applications + summary" }
        }
      },
      post: {
        tags: ["Applications"],
        summary: "Create a job application",
        security: [{ bearerAuth: [] }],
        responses: {
          201: { description: "Created application" }
        }
      }
    },
    "/applications/analytics": {
      get: {
        tags: ["Applications"],
        summary: "Get dashboard analytics, rates, and 6-month trend",
        security: [{ bearerAuth: [] }],
        responses: {
          200: { description: "Analytics metrics" }
        }
      }
    },
    "/applications/{id}": {
      put: {
        tags: ["Applications"],
        summary: "Update an application",
        security: [{ bearerAuth: [] }],
        parameters: [
          {
            name: "id",
            in: "path",
            required: true,
            schema: { type: "string" }
          }
        ],
        responses: {
          200: { description: "Updated application" },
          404: { description: "Not found" }
        }
      },
      delete: {
        tags: ["Applications"],
        summary: "Delete an application and its linked interviews",
        security: [{ bearerAuth: [] }],
        parameters: [
          {
            name: "id",
            in: "path",
            required: true,
            schema: { type: "string" }
          }
        ],
        responses: {
          200: { description: "Deleted application" },
          404: { description: "Not found" }
        }
      }
    },
    "/interviews": {
      get: {
        tags: ["Interviews"],
        summary: "List interviews (supports ?upcoming=true, ?status=, ?applicationId=)",
        security: [{ bearerAuth: [] }],
        responses: {
          200: { description: "Interview list" }
        }
      },
      post: {
        tags: ["Interviews"],
        summary: "Schedule an interview",
        security: [{ bearerAuth: [] }],
        responses: {
          201: { description: "Created interview" }
        }
      }
    },
    "/interviews/{id}": {
      put: {
        tags: ["Interviews"],
        summary: "Update interview details or preparation checklist",
        security: [{ bearerAuth: [] }],
        parameters: [
          {
            name: "id",
            in: "path",
            required: true,
            schema: { type: "string" }
          }
        ],
        responses: {
          200: { description: "Updated interview" }
        }
      },
      delete: {
        tags: ["Interviews"],
        summary: "Delete an interview",
        security: [{ bearerAuth: [] }],
        parameters: [
          {
            name: "id",
            in: "path",
            required: true,
            schema: { type: "string" }
          }
        ],
        responses: {
          200: { description: "Deleted interview" }
        }
      }
    },
    "/activities": {
      get: {
        tags: ["Activity"],
        summary: "List paginated user activity history",
        security: [{ bearerAuth: [] }],
        responses: {
          200: { description: "Paginated activity items" }
        }
      }
    },
    "/users/profile": {
      put: {
        tags: ["Users"],
        summary: "Update profile details",
        security: [{ bearerAuth: [] }],
        responses: {
          200: { description: "Profile updated" }
        }
      }
    },
    "/users/password": {
      put: {
        tags: ["Users"],
        summary: "Change password",
        security: [{ bearerAuth: [] }],
        responses: {
          200: { description: "Password changed" }
        }
      }
    },
    "/users/account": {
      delete: {
        tags: ["Users"],
        summary: "Permanently delete user account and all associated records",
        security: [{ bearerAuth: [] }],
        responses: {
          200: { description: "Account deleted" }
        }
      }
    }
  }
};

export default openApiSpec;
