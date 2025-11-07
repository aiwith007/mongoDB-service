require("dotenv").config();
const os = require("os");
const axios = require("axios");
const connectDB = require("../database/mongodb");
const { ASTERISK_URL, POLL_INTERVAL_MS, PROCESS_SERVER } = require("../config/env");
const Voicemail = require("../models/voicemail.model");

const processServerName = PROCESS_SERVER || os.hostname();

const sleep = (ms) => new Promise((res) => setTimeout(res, ms));

function mapStatus(status) {
  const allowed = new Set([
    "Completed",
    "Not-Detected",
    "Invalid-Carrier",
    "VM-Unreachable",
    "Sip-Error",
  ]);
  if (!status || !allowed.has(status)) return "Sip-Error";
  return status;
}

async function claimOne() {
  return Voicemail.findOneAndUpdate(
    { Status: "Sent" },
    {
      $set: {
        Status: "Queue",
        ProcessServer: processServerName,
        ClaimedAt: new Date(),
      },
    },
    { sort: { createdAt: 1 }, new: true }
  ).lean();
}

function buildPayload(doc) {
  return {
    PhoneTo: doc.PhoneTo,
    PhoneFrom: doc.PhoneFrom,
    VMAccessPhone: doc.VMAccessPhone,
    VMAudio: doc.VMAudio,
    Provider: doc.Provider,
    RecordCall: !!doc.RecordCall,
    DropId: doc.DropId,
  };
}

async function sendToAsterisk(doc) {
  const payload = buildPayload(doc);
  const res = await axios.post(ASTERISK_URL, payload, { timeout: 30000 });
  return res.data || {};
}

async function processOne() {
  const doc = await claimOne();
  if (!doc) return false; // nothing to do

  try {
    const data = await sendToAsterisk(doc);
    const status = mapStatus(data.status);

    const serverFromAsterisk = data.processServer;
    const update = {
      Status: status,
      ProcessServer: serverFromAsterisk || processServerName,
    };

    if (doc.RecordCall && data.recordingUrl) {
      update.RecordingURL = data.recordingUrl;
    }

    if (status === "Sip-Error" || data.isSipError) {
      update.IsSipError = true;
      if (data.errorMessage) update.SipError = data.errorMessage;
    } else {
      update.IsSipError = false;
      update.SipError = undefined;
    }

    await Voicemail.updateOne({ _id: doc._id }, { $set: update });
    console.log(
      `Processed DropId=${doc.DropId} PhoneTo=${doc.PhoneTo} => ${update.Status}`
    );
  } catch (err) {
    await Voicemail.updateOne(
      { _id: doc._id },
      {
        $set: {
          Status: "Sip-Error",
          IsSipError: true,
          SipError: err.message,
          ProcessServer: processServerName,
        },
      }
    );
    console.error(`Worker error DropId=${doc.DropId}:`, err.message);
  }

  return true;
}

async function main() {
  if (!ASTERISK_URL) {
    console.error("ASTERISK_URL is not set in environment");
    process.exit(1);
  }

  await connectDB();
  console.log(
    `Worker started. Poll=${POLL_INTERVAL_MS}ms, Asterisk=${ASTERISK_URL}, Server=${processServerName}`
  );

  while (true) {
    try {
      await processOne();
    } catch (e) {
      console.error("Unexpected worker loop error:", e.message);
    }
    await sleep(POLL_INTERVAL_MS);
  }
}

main().catch((e) => {
  console.error("Fatal worker error:", e);
  process.exit(1);
});
