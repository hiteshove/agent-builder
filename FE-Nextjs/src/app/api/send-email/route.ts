import { NextRequest, NextResponse } from "next/server";
import nodemailer from "nodemailer";
import { body } from "./emailTemplate";

const smtpConfig = {
  host: process.env.SMTP_HOST,
  port: Number(process.env.SMTP_PORT),
  secure: process.env.SMTP_SECURE === "true", // true for 465, false for 587 (STARTTLS)
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASSWORD,
  },
  tls: {
    ciphers: "SSLv3",
    rejectUnauthorized: false,
  },
};

// endpoint to send email /api/send-email
export async function POST(req: NextRequest) {
  const { agentName, subject } = await req.json();

  const transporter = nodemailer.createTransport(smtpConfig);

  await transporter.sendMail({
    from: smtpConfig.auth.user,
    to: "shomron.jacob@intelegencia.com",
    subject: "Delivery Notification for your item Herman Miller Embody",
    html: body.template1,
    sender: agentName || "Agent Builder",
  });

  return NextResponse.json({ success: true });
}
