import cors from "cors";
import express, { type Express, type Request, type Response } from "express";
import { toNodeHandler } from "better-auth/node";

import { auth, clientOrigin } from "./config/auth.ts";
import errorHandler from "./middlewares/error-handler.ts";
import router from "./routes/index.ts";

const app: Express = express();
app.use(cors({ origin: clientOrigin, credentials: true }));

app.all("/api/auth/*", toNodeHandler(auth));

app.use(express.urlencoded({ extended: true }));

app.use(express.json());

app.use("/api/v1", router);

app.get("/", (req: Request, res: Response) => {
  res.send("Hello Rail World!");
});

app.use(errorHandler);

export default app;
