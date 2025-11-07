const { ASTERISK_STATUS_SECRET } = require("../config/env");

module.exports = (req, res, next) => {
  const headerSecret = req.header("x-asterisk-secret");
  const querySecret = req.query && req.query.secret;
  const secret = headerSecret || querySecret;
  if (!ASTERISK_STATUS_SECRET) {
    return res.status(500).json({ success: false, message: "Server not configured for Asterisk callback auth" });
  }
  if (!secret || secret !== ASTERISK_STATUS_SECRET) {
    return res.status(401).json({ success: false, message: "Unauthorized" });
  }
  next();
};
