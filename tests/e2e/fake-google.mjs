// Loaded into the app under test before it starts. It answers in the name of Google's token
// server, so the rest of the Google login (state, cookies, account, session) is the real code.
// The test puts the email address into the one-time code.
const realFetch = globalThis.fetch;
const part = (data) => Buffer.from(JSON.stringify(data)).toString("base64url");

globalThis.fetch = async (input, init) => {
  const url = String(input instanceof Request ? input.url : input);
  if (url !== "https://oauth2.googleapis.com/token") return realFetch(input, init);
  const body = new URLSearchParams(String(init?.body ?? ""));
  const email = Buffer.from(body.get("code") ?? "", "base64url").toString();
  if (!body.get("code_verifier") || !email.includes("@")) return Response.json({ error: "invalid_grant" }, { status: 400 });
  const now = Math.floor(Date.now() / 1000);
  const claims = { iss: "https://accounts.google.com", aud: "test-client", sub: email, email, email_verified: true, name: "Google Visitor", iat: now, exp: now + 3600 };
  return Response.json({ access_token: "test", token_type: "Bearer", expires_in: 3600, scope: "openid email profile", id_token: `${part({ alg: "RS256", typ: "JWT" })}.${part(claims)}.test` });
};
