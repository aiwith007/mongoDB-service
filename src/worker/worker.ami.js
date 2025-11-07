require("dotenv").config();
const os = require("os");

const AmiClient = require("asterisk-ami-client");
const connectDB = require("../database/mongodb");

const {
  POLL_INTERVAL_MS,
  PROCESS_SERVER,
  ASTERISK_AMI_HOST,
  ASTERISK_AMI_PORT,
  ASTERISK_AMI_USERNAME,
  ASTERISK_AMI_PASSWORD,
  ASTERISK_AMI_TLS,
} = require("../config/env");
const Voicemail = require("../models/voicemail.model");

const processServerName = PROCESS_SERVER || os.hostname();
const sleep = (ms) => new Promise((res) => setTimeout(res, ms));

async function initAmi() {
  const client = new AmiClient({ reconnect: true, keepAlive: true });
  await client.connect(ASTERISK_AMI_USERNAME, ASTERISK_AMI_PASSWORD, {
    host: ASTERISK_AMI_HOST,
    port: ASTERISK_AMI_PORT,
    tls: ASTERISK_AMI_TLS,
  });
  console.log(`AMI connected to ${ASTERISK_AMI_HOST}:${ASTERISK_AMI_PORT} TLS=${ASTERISK_AMI_TLS}`);
  return client;
}

async function claimOne() {
  return Voicemail.findOneAndUpdate(
    { Status: "Sent" },
    { $set: { Status: "Queue", ProcessServer: processServerName, ClaimedAt: new Date() } },
    { sort: { createdAt: 1 }, new: true }
  ).lean();
}

function buildVars(doc) {
  return [
    `PhoneTo=${doc.PhoneTo}`,
    `DropId=${doc.DropId}`,
    `Provider=${doc.Provider}`,
    `AudioURL=${doc.VMAudio}`,
    `RecordCall=${doc.RecordCall ? "true" : "false"}`,
    `ARG1=${doc.PhoneTo}`,
    `ARG2=${doc.DropId}`,
    `ARG3=${doc.Provider}`,
    `ARG4=${doc.VMAudio}`,
  ];
}

async function originate(client, doc) {
  const vars = buildVars(doc);
  return client.action({
    Action: "Originate",
    Channel: `Local/${doc.PhoneTo}@voicemail-entry`,
    Context: "voicemail-entry",
    Exten: `${doc.PhoneTo}`,
    Priority: 1,
    CallerID: doc.PhoneFrom || "",
    Timeout: 30000,
    Variable: vars,
    Async: true,
  });
}

async function processOne(client) {
  const doc = await claimOne();
  if (!doc) return false;

  try {
    await originate(client, doc);
    console.log(`AMI originate sent for DropId=${doc.DropId} VMAccessPhone=${doc.VMAccessPhone}`);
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
    console.error(`AMI originate error DropId=${doc.DropId}:`, err.message);
  }

  return true;
}

async function main() {
  if (!ASTERISK_AMI_HOST || !ASTERISK_AMI_USERNAME || !ASTERISK_AMI_PASSWORD) {
    console.error("AMI environment is not configured (ASTERISK_AMI_HOST/USERNAME/PASSWORD)");
    process.exit(1);
  }

  await connectDB();
  const client = await initAmi();

  console.log(`Worker(AMI) started. Poll=${POLL_INTERVAL_MS}ms, Server=${processServerName}`);

  while (true) {
    try {
      await processOne(client);
    } catch (e) {
      console.error("Unexpected AMI worker loop error:", e.message);
    }
    await sleep(POLL_INTERVAL_MS);
  }
}

main().catch((e) => {
  console.error("Fatal worker AMI error:", e);
  process.exit(1);
});
