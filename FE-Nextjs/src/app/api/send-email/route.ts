import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authConfig } from "@/lib/auth";
import nodemailer from "nodemailer";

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
  const { email, message, agentName, subject } = await req.json();

  const session = await getServerSession(authConfig);

  if (!session?.user) {
    return NextResponse.json(
      { success: false, error: "Unauthorized" },
      { status: 401 },
    );
  }

  const transporter = nodemailer.createTransport(smtpConfig);

  await transporter.sendMail({
    from: smtpConfig.auth.user,
    to: email,
    subject: subject || "Hello from Next.js",
    text: message,
    sender: agentName || "Agent Builder",
  });

  return NextResponse.json({ success: true });
}
