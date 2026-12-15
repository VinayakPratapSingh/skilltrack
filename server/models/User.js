import bcrypt from "bcryptjs";
import crypto from "node:crypto";
import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Name is required"],
      trim: true,
      minlength: [2, "Name must be at least 2 characters"],
      maxlength: [60, "Name cannot exceed 60 characters"]
    },
    email: {
      type: String,
      required: [true, "Email is required"],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, "Please provide a valid email address"]
    },
    password: {
      type: String,
      required: [true, "Password is required"],
      minlength: [8, "Password must be at least 8 characters"],
      select: false
    },
    isEmailVerified: {
      type: Boolean,
      default: false
    },
    emailVerificationToken: {
      type: String,
      select: false
    },
    emailVerificationExpire: {
      type: Date,
      select: false
    },
    tokenVersion: {
      type: Number,
      default: 0
    },
    targetRole: {
      type: String,
      trim: true,
      maxlength: [100, "Target role cannot exceed 100 characters"],
      default: ""
    },
    targetLocation: {
      type: String,
      trim: true,
      maxlength: [100, "Target location cannot exceed 100 characters"],
      default: ""
    },
    resetPasswordToken: {
      type: String,
      select: false
    },
    resetPasswordExpire: {
      type: Date,
      select: false
    }
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        ret.id = ret._id.toString();
        delete ret._id;
        delete ret.__v;
        delete ret.password;
        delete ret.emailVerificationToken;
        delete ret.emailVerificationExpire;
        delete ret.resetPasswordToken;
        delete ret.resetPasswordExpire;
        delete ret.tokenVersion;
        return ret;
      }
    }
  }
);

const generateTimedToken = (expiresInMinutes = 15) => {
  const rawToken = crypto.randomBytes(32).toString("hex");
  const hashedToken = crypto
    .createHash("sha256")
    .update(rawToken)
    .digest("hex");
  const expiresAt = new Date(Date.now() + expiresInMinutes * 60 * 1000);
  return { rawToken, hashedToken, expiresAt };
};

// Hash password automatically before saving when it is new or modified
userSchema.pre("save", async function () {
  if (!this.isModified("password")) return;

  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
});

/**
 * Compares a plain-text password against the user's stored hash.
 */
userSchema.methods.comparePassword = function (candidatePassword) {
  return bcrypt.compare(candidatePassword, this.password);
};

/**
 * Generates a raw email verification token, stores its SHA-256 hash and
 * 15-minute expiry, and returns the raw token for delivery to the user.
 */
userSchema.methods.createEmailVerificationToken = function () {
  const { rawToken, hashedToken, expiresAt } = generateTimedToken(15);
  this.emailVerificationToken = hashedToken;
  this.emailVerificationExpire = expiresAt;
  return rawToken;
};

/**
 * Generates a raw reset token, stores its SHA-256 hash and 15-minute expiry,
 * and returns the raw token for delivery to the user.
 */
userSchema.methods.createPasswordResetToken = function () {
  const { rawToken, hashedToken, expiresAt } = generateTimedToken(15);
  this.resetPasswordToken = hashedToken;
  this.resetPasswordExpire = expiresAt;
  return rawToken;
};

const User = mongoose.model("User", userSchema);

export default User;
