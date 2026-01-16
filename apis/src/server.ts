import express from "express";
import cors from "cors";
import childrenRouter from "./routes/children.js";
import reportsRouter from "./routes/reports.js";

const app = express();
const PORT = 3000;

app.use(
  cors({
    origin: "http://localhost:8080",
    methods: ["GET", "POST", "OPTIONS"],
    allowedHeaders: ["Content-Type"],
  })
);


app.use(express.json());


// 🔍 GLOBAL REQUEST LOGGER
app.use((req, _res, next) => {
  console.log(
    `[BACKEND] ${req.method} ${req.path} from ${req.headers.origin}`
  );
  next();
});

// Routes
app.use("/children", childrenRouter);
app.use("/reports", reportsRouter);

app.get("/", (req, res) => {
  res.send("Daycare Daily Report Backend is running");
});

app.listen(PORT, "0.0.0.0", () => {
  console.log(`Backend running on port ${PORT}`);
});