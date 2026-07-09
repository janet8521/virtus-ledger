const express = require("express");
const bodyParser = require("body-parser");
const axios = require("axios");
require("dotenv").config();

const app = express();
app.use(bodyParser.json());

// ROOT ROUTE (health check / prevents "Cannot GET /")
app.get("/", (req, res) => {
  res.send("Virtus Ledger WhatsApp bot is running ✅");
});

// VERIFY WEBHOOK
app.get("/webhook", (req, res) => {
  const VERIFY_TOKEN = process.env.VERIFY_TOKEN;

  const mode = req.query["hub.mode"];
  const token = req.query["hub.verify_token"];
  const challenge = req.query["hub.challenge"];

  if (mode === "subscribe" && token === VERIFY_TOKEN) {
    console.log("Webhook verified");
    return res.status(200).send(challenge);
  }

  res.sendStatus(403);
});

// RECEIVE MESSAGES
app.post("/webhook", async (req, res) => {
  console.log("Incoming:", JSON.stringify(req.body, null, 2));

  try {
    const message =
      req.body.entry?.[0]?.changes?.[0]?.value?.messages?.[0];

    if (!message) {
      return res.sendStatus(200);
    }

    const from = message.from;
    const text = message.text?.body;

    // Guard against non-text messages (images, buttons, location, etc.)
    if (!text) {
      console.log("Received non-text message, skipping reply");
      return res.sendStatus(200);
    }

    console.log("PHONE_NUMBER_ID:", process.env.PHONE_NUMBER_ID);
console.log("TOKEN EXISTS:", !!process.env.WHATSAPP_TOKEN);
console.log("Replying to:", from);

    await axios.post(
      `https://graph.facebook.com/v25.0/${process.env.PHONE_NUMBER_ID}/messages`,
      {
        messaging_product: "whatsapp",
        to: from,
        type: "text",
        text: {
          body: `Hello 👋 I received your message: "${text}"`
        }
      },
      {
        headers: {
          Authorization: `Bearer ${process.env.WHATSAPP_TOKEN}`,
          "Content-Type": "application/json"
        }
      }
    );

    console.log("Reply sent");
    res.sendStatus(200);
  } catch (err) {
    console.log("Error:", err.response?.data || err.message);
    res.sendStatus(500);
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});