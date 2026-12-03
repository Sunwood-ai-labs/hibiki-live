# Troubleshooting

## Screen Sharing Blocked in Embedded Preview (`iframe`)

If you run Hibiki Live inside an embedded preview frame (such as Google AI Studio's built-in preview panel), the host `<iframe>` may omit `display-capture` from its `allow` attribute even when `metadata.json` includes `"display-capture"`.

**Solution**: Open the deployed or local app URL directly in a top-level **Google Chrome** or **Microsoft Edge** tab (for example `http://localhost:3000` or your Cloud Run / published URL).

## `GEMINI_API_KEY` Missing or Invalid

- Confirm `.env` contains `GEMINI_API_KEY="YOUR_KEY"` when running locally.
- In Google AI Studio, verify the key under **Settings > Secrets**.
- Check `GET /api/health` — it returns `{ "ok": true, "hasApiKey": true }` when the server detects the key.

## Camera or Microphone Not Detected

- Ensure browser permissions for microphone and camera are granted for the site origin.
- Confirm another application is not exclusively locking the capture device.

## Rate Limit (`429 / RESOURCE_EXHAUSTED`)

Wait briefly before reconnecting, or link a Google Cloud Billing account with available quota/credits to your Gemini API key project in Google AI Studio.
