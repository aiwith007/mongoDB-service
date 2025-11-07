const express = require("express");
const router = express.Router();

const validateRequest = require("../middlewares/validateRequest");
const { acceptVoicemail } = require("../api/voicemail.controller");

router.post("/accept", validateRequest, acceptVoicemail);

module.exports = router;
