const mongoose = require("mongoose");

const voicemailSchema = new mongoose.Schema(
  {
    PhoneTo: { type: String, required: true },
    PhoneFrom: { type: String, required: true },
    SendMissedCall: { type: Boolean, default: false },
    MissedCallFrom: { type: String },

    VMAccessPhone: { type: String, required: true },
    VMAudio: { type: String, required: true },

    Provider: { type: String, required: true },
    Carrier: { type: String },

    DropId: { type: String, required: true, unique: true, index: true },
    CampaignId: Number,
    CustomerId: Number,
    EnvironmentId: Number,

    RecordCall: { type: Boolean, default: false },
    SourceType: { type: String },

    Status: {
      type: String,
      enum: [
        "Sent",
        "Queue",
        "Completed",
        "Not-Detected",
        "Invalid-Carrier",
        "VM-Unreachable",
        "Sip-Error",
      ],
      default: "Sent",
      index: true,
    },

    ProcessServer: String,
    ClaimedAt: Date,
    RecordingURL: String,
    IsSipError: Boolean,
    SipError: String,
  },
  {
    timestamps: true,
  }
);

// optimized indexes for future queue processing
voicemailSchema.index({ Status: 1, createdAt: 1 });

module.exports = mongoose.model("Voicemail", voicemailSchema);
