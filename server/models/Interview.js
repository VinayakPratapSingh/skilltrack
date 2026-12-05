import mongoose from "mongoose";

export const INTERVIEW_MODES = ["Online", "Onsite", "Phone"];
export const INTERVIEW_STATUSES = ["Scheduled", "Completed", "Cancelled"];

const checklistItemSchema = new mongoose.Schema(
  {
    text: {
      type: String,
      required: [true, "Checklist item text is required"],
      trim: true,
      maxlength: [200, "Checklist item cannot exceed 200 characters"]
    },
    completed: {
      type: Boolean,
      default: false
    }
  },
  { _id: false }
);

const interviewSchema = new mongoose.Schema(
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
      required: [true, "Application is required"],
      index: true
    },
    round: {
      type: String,
      required: [true, "Interview round is required"],
      trim: true,
      maxlength: [100, "Round name cannot exceed 100 characters"]
    },
    scheduledAt: {
      type: Date,
      required: [true, "Scheduled date and time is required"]
    },
    mode: {
      type: String,
      enum: {
        values: INTERVIEW_MODES,
        message: "Mode must be one of: Online, Onsite, Phone"
      },
      default: "Online"
    },
    status: {
      type: String,
      enum: {
        values: INTERVIEW_STATUSES,
        message: "Status must be one of: Scheduled, Completed, Cancelled"
      },
      default: "Scheduled"
    },
    notes: {
      type: String,
      trim: true,
      maxlength: [2000, "Notes cannot exceed 2000 characters"],
      default: ""
    },
    checklist: {
      type: [checklistItemSchema],
      default: []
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

interviewSchema.index({ user: 1, scheduledAt: 1 });

const Interview = mongoose.model("Interview", interviewSchema);

export default Interview;
