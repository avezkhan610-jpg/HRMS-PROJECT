import express from "express";
import authRoutes from "./routes/auth.routes.js";
import { connectDB, sequelize } from "./config/db.js";

const app = express();
app.use(express.json());

app.use("/api/auth", authRoutes);

connectDB();

sequelize.sync();
// sequelize.sync({alter: true});

app.listen(3000, () => console.log("Server running on port 3000"));
