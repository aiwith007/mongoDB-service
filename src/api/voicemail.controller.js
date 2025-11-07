const Voicemail = require("../models/voicemail.model");
const { success, error } = require("../utils/response");

const ALLOWED_FINAL = new Set([
  "Completed",
  "Not-Detected",
  "Invalid-Carrier",
  "VM-Unreachable",
  "Sip-Error",
]);

function normalizeStatus(input) {
  if (!input) return null;
  const s = String(input).trim().toLowerCase();
  switch (s) {
    case "completed":
      return "Completed";
    case "not-detected":
      return "Not-Detected";
    case "invalid-carrier":
      return "Invalid-Carrier";
    case "vm-unreachable":
      return "VM-Unreachable";
    case "sip-error":
      return "Sip-Error";
    default:
      return null;
  }
}

exports.acceptVoicemail = async (req, res) => {
  console.log("[ACCEPT] Hit /accept", { body: req.body });
  try {
    const data = { ...req.body, Status: "Sent" };

    const saved = await Voicemail.create(data);
    console.log("[ACCEPT] Saved", { DropId: saved.DropId, Status: saved.Status, _id: String(saved._id) });

    return success(res, "Voicemail request accepted", {
      DropId: saved.DropId,
      Status: saved.Status
    });
  } catch (err) {
    if (err.code === 11000) {
      console.warn("[ACCEPT] Duplicate DropId", { DropId: req.body && req.body.DropId });
      return error(res, "DropId already exists", 409);
    }
    console.error("[ACCEPT] Error", err);
    return error(res, "Server Error", 500, err.message);
  }
};

exports.updateStatus = async (req, res) => {
  const payload = {
    ...req.query,
    ...req.body,
  };
  console.log("[STATUS] Hit /update-status", { payload });
  try {
    const DropId = payload.DropId || payload.dropId;
    const rawStatus = payload.Status || payload.status;
    const recordingUrl = payload.recordingUrl || payload.RecordingURL;
    const processServer = payload.processServer || payload.ProcessServer;
    const isSipError = payload.isSipError;
    const errorMessage = payload.errorMessage || payload.SipError;

    if (!DropId || !rawStatus) {
      console.warn("[STATUS] Missing fields", { DropId, rawStatus });
      return error(res, "DropId and Status are required", 400);
    }

    const normalized = normalizeStatus(rawStatus);
    const finalStatus = normalized || (ALLOWED_FINAL.has(rawStatus) ? rawStatus : "Sip-Error");
    const doc = await Voicemail.findOne({ DropId });
    if (!doc) {
      console.warn("[STATUS] Record not found", { DropId });
      return error(res, "Record not found", 404);
    }

    const update = {
      Status: finalStatus,
      ProcessServer: processServer || doc.ProcessServer,
      IsSipError: finalStatus === "Sip-Error" || String(isSipError).toLowerCase() === "true",
      SipError: errorMessage || undefined,
    };

    if (doc.RecordCall && recordingUrl) {
      update.RecordingURL = recordingUrl;
    }

    await Voicemail.updateOne({ _id: doc._id }, { $set: update });

    console.log("[STATUS] Updated", {
      DropId,
      Status: update.Status,
      ProcessServer: update.ProcessServer,
      RecordingURL: update.RecordingURL || null,
      IsSipError: update.IsSipError || false,
    });

    return success(res, "Status updated", {
      DropId,
      Status: update.Status,
      ProcessServer: update.ProcessServer,
      RecordingURL: update.RecordingURL || null,
      IsSipError: update.IsSipError || false,
    });
  } catch (err) {
    console.error("[STATUS] Error", err);
    return error(res, "Server Error", 500, err.message);
  }
};
