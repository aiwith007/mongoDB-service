const app = require("./src/app");
const connectDB = require("./src/database/mongodb");
const { PORT } = require("./src/config/env");

connectDB();

app.listen(PORT, () => {
  console.log(` Voicemail Service running on port ${PORT}`);
});
