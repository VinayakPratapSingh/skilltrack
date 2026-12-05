import mongoose from "mongoose";

export const APPLICATION_STATUSES = ["Applied", "OA", "Interview", "Selected"];

const applicationSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true
    },
    company: {
      type: String,
      required: [true, "Company name is required"],
      trim: true,
      maxlength: [120, "Company name cannot exceed 120 characters"]
    },
    role: {
      type: String,
      required: [true, "Role is required"],
      trim: true,
      maxlength: [120, "Role cannot exceed 120 characters"]
    },
    location: {
      type: String,
      trim: true,
      maxlength: [120, "Location cannot exceed 120 characters"],
      default: ""
    },
    salary: {
      type: String,
      trim: true,
      maxlength: [80, "Salary cannot exceed 80 characters"],
      default: ""
    },
    appliedDate: {
      type: Date,
      default: Date.now
    },
    status: {
      type: String,
      enum: {
        values: APPLICATION_STATUSES,
        message: "Status must be one of: Applied, OA, Interview, Selected"
      },
      default: "Applied"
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

applicationSchema.index({ user: 1, appliedDate: -1 });

const Application = mongoose.model("Application", applicationSchema);

export default Application;
