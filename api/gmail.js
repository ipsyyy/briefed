import { google } from "googleapis";
import { convert } from "html-to-text";

// Pull the gmail_token cookie set during OAuth callback
function getToken(req) {
  const cookie = req.headers.cookie || "";
  const match = cookie.match(/gmail_token=([^;]+)/);
  return match ? match[1] : null;
}

// Decode Gmail's base64url message parts
function decodeBody(data) {
  return Buffer.from(data.replace(/-/g, "+").replace(/_/g, "/"), "base64").toString("utf-8");
}

// Walk the MIME tree to find the best body (prefer plain text, fall back to HTML)
function extractBody(payload) {
  let plain = "";
  let html = "";

  function walk(part) {
    if (!part) return;
    if (part.mimeType === "text/plain" && part.body?.data) {
      plain += decodeBody(part.body.data);
    } else if (part.mimeType === "text/html" && part.body?.data) {
      html += decodeBody(part.body.data);
    }
    if (part.parts) part.parts.forEach(walk);
  }
  walk(payload);

  if (plain.trim()) return plain;
  if (html.trim()) {
    return convert(html, {
      wordwrap: false,
      selectors: [
        { selector: "a", options: { ignoreHref: true } },
        { selector: "img", format: "skip" },
        { selector: "style", format: "skip" },
      ],
    });
  }
  return "";
}

function getHeader(headers, name) {
  const h = headers?.find((x) => x.name.toLowerCase() === name.toLowerCase());
  return h ? h.value : "";
}

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const token = getToken(req);
  if (!token) {
    return res.status(401).json({ error: "Not connected to Gmail" });
  }

  try {
    const { window } = req.body; // "24h" | "3d" | "5d" | "7d"
    const validWindows = { "24h": "1d", "3d": "3d", "5d": "5d", "7d": "7d" };
    const range = validWindows[window] || "1d";

    const oauth2Client = new google.auth.OAuth2();
    oauth2Client.setCredentials({ access_token: token });
    const gmail = google.gmail({ version: "v1", auth: oauth2Client });

    // List recent messages in the window (spare inbox = newsletters only, so no category filter)
    const list = await gmail.users.messages.list({
      userId: "me",
      q: `newer_than:${range}`,
      maxResults: 15,
    });

    const messages = list.data.messages || [];
    if (messages.length === 0) {
      return res.status(200).json({ newsletters: [] });
    }

    // Fetch + clean each message
    const newsletters = [];
    for (let i = 0; i < messages.length; i++) {
      const msg = await gmail.users.messages.get({
        userId: "me",
        id: messages[i].id,
        format: "full",
      });
      const headers = msg.data.payload?.headers;
      const fromRaw = getHeader(headers, "From");
      // "TLDR <hi@tldr.tech>" -> "TLDR"
      const source = fromRaw.replace(/<.*>/, "").replace(/"/g, "").trim() || fromRaw;
      const subject = getHeader(headers, "Subject");
      let body = extractBody(msg.data.payload);

      // Trim to keep the brain fast and within token limits
      body = body.replace(/\n{3,}/g, "\n\n").trim().slice(0, 4000);

      if (body.length > 100) {
        newsletters.push({
          id: `g${i + 1}`,
          source,
          body: `${subject}\n\n${body}`,
        });
      }
    }

    return res.status(200).json({ newsletters });
  } catch (err) {
    console.error("Gmail fetch error:", err);
    return res.status(500).json({ error: err.message || "Failed to read Gmail" });
  }
}