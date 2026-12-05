import mongoose from "mongoose";

export const ACTIVITY_TYPES = [
  "APPLICATION_CREATED",
  "APPLICATION_UPDATED",
  "STATUS_CHANGED",
  "APPLICATION_DELETED",
  "INTERVIEW_SCHEDULED",
  "INTERVIEW_UPDATED",
  "INTERVIEW_COMPLETED",
  "INTERVIEW_DELETED"
];

const activitySchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true
    },
    application: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Application",
      default: null
    },
    interview: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Interview",
      default: null
    },
    type: {
      type: String,
      enum: ACTIVITY_TYPES,
      required: true
    },
    description: {
      type: String,
      required: true,
      trim: true,
      maxlength: 300
    },
    meta: {
      type: mongoose.Schema.Types.Mixed,
      default: {}
    }
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        ret.id = ret._id.toString();
        delete ret._id;
        delete ret.__v;
        return ret;
      }
    }
  }
);

activitySchema.index({ user: 1, createdAt: -1 });

const Activity = mongoose.model("Activity", activitySchema);

export default Activity;
