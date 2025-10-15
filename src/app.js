const express = require("express");
const eventRoutes = require('./routes/events');

const app = express();

app.use(express.json());

app.use('/api/v1/events',eventRoutes)

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});

