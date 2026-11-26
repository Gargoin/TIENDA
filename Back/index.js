import dotenv from "dotenv";
dotenv.config();

import app from "./app.js";

const PORT = process.env.PORT || 3001;
const HOST = "127.0.0.1";

app.listen(PORT, HOST, () => console.log(`http://${HOST}:${PORT}`));

