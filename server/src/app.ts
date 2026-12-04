import cors from "cors";
import express, { type Express, type Request, type Response } from "express";
import { toNodeHandler } from "better-auth/node";

import { auth } from "./config/auth.ts";
import router from "./routes/index.ts";

const app: Express = express();
const clientOrigin = process.env.CLIENT_ORIGIN ?? "http://localhost:3000";

app.use(cors({ origin: clientOrigin, credentials: true }));

app.all("/api/auth/*", toNodeHandler(auth));

app.use(express.json());

app.use("/api/v1", router);

app.get("/", (req: Request, res: Response) => {
  res.send("Hello Rail World!");
});

export default app;
