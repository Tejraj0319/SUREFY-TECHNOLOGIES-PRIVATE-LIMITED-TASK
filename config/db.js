const { Pool } = require("pg");
require("dotenv").config();

const pool = new Pool({
  connectionString:
    process.env.DATABASE_URL ||
    "postgresql://postgres:1234@localhost:5432/RajeshFirst",
});


module.exports = {
  query: (text, params) => pool.query(text, params),
  getClient: () => pool.connect(),
};
