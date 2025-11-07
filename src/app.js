const express = require("express");
const cors = require("cors");
const helmet = require("helmet");

const voicemailRoutes = require("./routes/voicemail.routes");
// for now i want to go with simple authentication so comment out the asteriskAuth
const asteriskAuth = require("./middlewares/asteriskAuth");
const { updateStatus } = require("./api/voicemail.controller");

const app = express();

app.use(cors());
app.use(helmet());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use((req, res, next) => {
  console.log(`[API] ${new Date().toISOString()} ${req.method} ${req.originalUrl}`);
  if (req.body && Object.keys(req.body).length) console.log("[API] Body:", req.body);
  if (req.query && Object.keys(req.query).length) console.log("[API] Query:", req.query);
  next();
});

app.use("/", voicemailRoutes);

app.post("/update-status",  updateStatus);
app.get("/update-status",  updateStatus);

app.get("/health", (req, res) => res.json({ status: "OK" }));

module.exports = app;
