import { Router } from "express";
import crypto from "crypto";
import { config } from "../../config";
import { processMessengerWebhook } from "../../services/messenger";

const router = Router();

function verifySignature(rawBody: Buffer, signature: string | undefined) {
  if (!config.meta.appSecret || !signature) {
    return false;
  }

  const expected = crypto
    .createHmac("sha256", config.meta.appSecret)
    .update(rawBody)
    .digest("hex");

  const expectedBuffer = Buffer.from(`sha256=${expected}`);
  const signatureBuffer = Buffer.from(signature);

  if (expectedBuffer.length !== signatureBuffer.length) {
    return false;
  }

  return crypto.timingSafeEqual(expectedBuffer, signatureBuffer);
}

router.get("/", (req, res) => {
  const mode = req.query["hub.mode"];
  const token = req.query["hub.verify_token"];
  const challenge = req.query["hub.challenge"];

  if (mode === "subscribe" && token === config.meta.verifyToken && challenge) {
    return res.status(200).send(challenge);
  }

  return res.sendStatus(403);
});

router.post("/", (req, res) => {
  const signature = req.header("x-hub-signature-256");
  const rawBody = req.rawBody as Buffer | undefined;

  if (config.meta.appSecret && rawBody && !verifySignature(rawBody, signature)) {
    return res.sendStatus(403);
  }

  void processMessengerWebhook(req.body).catch((error) => {
    console.error("Messenger webhook processing failed:", error);
  });

  res.sendStatus(200);
});

export default router;