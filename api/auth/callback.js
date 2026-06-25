import { google } from "googleapis";

export default async function handler(req, res) {
  const { code } = req.query;

  if (!code) {
    res.writeHead(302, { Location: "/?gmail=error" });
    return res.end();
  }

  try {
    const oauth2Client = new google.auth.OAuth2(
      process.env.GOOGLE_CLIENT_ID,
      process.env.GOOGLE_CLIENT_SECRET,
      process.env.OAUTH_REDIRECT_URI
    );

    const { tokens } = await oauth2Client.getToken(code);

    // Demo-grade: store access token in a short-lived cookie, redirect home.
    const accessToken = tokens.access_token;
    res.setHeader(
      "Set-Cookie",
      `gmail_token=${accessToken}; Path=/; Max-Age=3000; SameSite=Lax`
    );
    res.writeHead(302, { Location: "/?gmail=connected" });
    res.end();
  } catch (err) {
    console.error("OAuth callback error:", err);
    res.writeHead(302, { Location: "/?gmail=error" });
    res.end();
  }
}