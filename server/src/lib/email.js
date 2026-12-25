import { env, isProduction } from "../config/env.js";

// Without an API key, development prints the email in the terminal
export const sendEmail = async ({ to, subject, text }) => {
  if (!env.RESEND_API_KEY) {
    if (isProduction) throw new Error("RESEND_API_KEY is not set");
    console.log(`\nEmail to ${to}: ${subject}\n\n${text}\n`);
    return;
  }
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      authorization: `Bearer ${env.RESEND_API_KEY}`,
      "content-type": "application/json",
    },
    body: JSON.stringify({ from: env.EMAIL_FROM, to, subject, text }),
    signal: AbortSignal.timeout(10_000),
  });
  if (!response.ok) {
    throw new Error(
      `Resend answered ${response.status}: ${await response.text()}`,
    );
  }
};
