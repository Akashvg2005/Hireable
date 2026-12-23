import { NextResponse } from 'next/server';
import { getGeminiModel, isGeminiConfigured } from '@/lib/ai/gemini';

export async function GET() {
  const firebaseConfigured = Boolean(
    process.env.NEXT_PUBLIC_FIREBASE_API_KEY &&
      process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID
  );
  const emulatorEnabled = process.env.NEXT_PUBLIC_USE_FIREBASE_EMULATOR === 'true';
  const linkedinOAuthConfigured = Boolean(
    process.env.LINKEDIN_CLIENT_ID?.trim() &&
      process.env.LINKEDIN_CLIENT_SECRET?.trim()
  );

  return NextResponse.json({
    ai: {
      provider: isGeminiConfigured() ? 'gemini' : 'fallback',
      model: isGeminiConfigured() ? getGeminiModel() : 'local-deterministic',
      configured: isGeminiConfigured(),
    },
    firebase: {
      configured: firebaseConfigured,
      emulatorEnabled,
      region: process.env.NEXT_PUBLIC_FIREBASE_REGION || 'asia-south1',
      projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || 'hireable-dev',
    },
    integrations: {
      linkedinOAuth: linkedinOAuthConfigured,
    },
  });
}
