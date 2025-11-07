require("dotenv").config();

module.exports = {
  PORT: process.env.PORT || 4000,
  MONGO_URI: process.env.MONGO_URI,
  ASTERISK_URL: process.env.ASTERISK_URL,
  POLL_INTERVAL_MS: Number(process.env.POLL_INTERVAL_MS || 1000),
  PROCESS_SERVER: process.env.PROCESS_SERVER,
  // Asterisk callback secret for /update-status
  ASTERISK_STATUS_SECRET: process.env.ASTERISK_STATUS_SECRET,
  // AMI connectivity (for worker.ami.js)
  ASTERISK_AMI_HOST: process.env.ASTERISK_AMI_HOST,
  ASTERISK_AMI_PORT: Number(process.env.ASTERISK_AMI_PORT || 5038),
  ASTERISK_AMI_USERNAME: process.env.ASTERISK_AMI_USERNAME,
  ASTERISK_AMI_PASSWORD: process.env.ASTERISK_AMI_PASSWORD,
  ASTERISK_AMI_TLS: process.env.ASTERISK_AMI_TLS === "true",
};
