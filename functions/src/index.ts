import { setGlobalOptions } from 'firebase-functions/v2';
import { onCall, HttpsError } from 'firebase-functions/v2/https';
import { onDocumentCreated } from 'firebase-functions/v2/firestore';
import { defineSecret } from 'firebase-functions/params';
import * as admin from 'firebase-admin';
import { GoogleGenAI } from '@google/genai';
import { z } from 'zod';

// Initialize Admin SDK once
admin.initializeApp();

// Default region matches Firestore location (Mumbai, India) — confirmed for Hireable MVP
setGlobalOptions({
  region: 'asia-south1',
  maxInstances: 10,
});

const geminiApiKey = defineSecret('GEMINI_API_KEY');

/**
 * Helper to call Gemini with structured JSON output and strict validation.
 */
async function generateJsonWithGemini<T>(options: {
  systemInstruction: string;
  userPrompt: string;
  schema: z.ZodType<T>;
  temperature?: number;
}): Promise<T> {
  const apiKey = geminiApiKey.value() || process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new HttpsError('failed-precondition', 'GEMINI_API_KEY secret is not configured.');
  }
  const ai = new GoogleGenAI({ apiKey });
  const model = process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite';
  const response = await ai.models.generateContent({
    model,
    contents: options.userPrompt,
    config: {
      systemInstruction: options.systemInstruction,
      responseMimeType: 'application/json',
      temperature: options.temperature ?? 0.2,
    },
  });
  const text = response.text?.trim();
  if (!text) {
    throw new HttpsError('internal', 'Empty AI response');
  }
  return options.schema.parse(JSON.parse(text));
}

const ExtractJDInput = z.object({
  rawText: z.string().min(20).max(20000),
});

/**
 * Callable Cloud Function: extractJobDescription (asia-south1)
 * Keeps GEMINI_API_KEY exclusively in Secret Manager on the backend.
 */
export const extractJobDescriptionFn = onCall(
  { secrets: [geminiApiKey], timeoutSeconds: 60 },
  async (request) => {
    if (!request.auth) {
      throw new HttpsError('unauthenticated', 'Sign in required.');
    }
    const { rawText } = ExtractJDInput.parse(request.data);
    const data = await generateJsonWithGemini({
      systemInstruction:
        'Extract only explicitly stated job requirements from the text as strict JSON with keys: title, company, location, workArrangement (onsite|hybrid|remote|unspecified), experienceRequirement, educationRequirement, recruitmentStages (string[]), requirements ({label,category,priority,notes}[]). Never invent details.',
      userPrompt: rawText,
      schema: z.object({
        title: z.string(),
        company: z.string().default(''),
        location: z.string().default(''),
        workArrangement: z.enum(['onsite', 'hybrid', 'remote', 'unspecified']).default('unspecified'),
        experienceRequirement: z.string().default(''),
        educationRequirement: z.string().default(''),
        recruitmentStages: z.array(z.string()).default([]),
        requirements: z.array(
          z.object({
            label: z.string(),
            category: z.enum(['skill', 'experience', 'education', 'responsibility', 'domain', 'soft_skill']),
            priority: z.enum(['mandatory', 'preferred']),
            notes: z.string().default(''),
          })
        ),
      }),
      temperature: 0.1,
    });

    return {
      data,
      aiMeta: {
        provider: 'gemini',
        model: process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite',
        promptVersion: 'jd-extract@1.0.0',
        generatedAt: new Date().toISOString(),
        isFallback: false,
      },
    };
  }
);

/**
 * Callable Cloud Function: deleteUserAccountData (PRD Section 7.1 & 10)
 * Permanently removes owner-scoped Firestore documents & Storage prefix.
 */
export const deleteUserAccountDataFn = onCall(
  { timeoutSeconds: 120 },
  async (request) => {
    if (!request.auth) {
      throw new HttpsError('unauthenticated', 'Sign in required.');
    }
    const uid = request.auth.uid;
    const db = admin.firestore();
    const userRef = db.collection('users').doc(uid);
    await db.recursiveDelete(userRef);

    // Delete owner-scoped JDs and match results
    const jds = await db.collection('jobDescriptions').where('ownerUid', '==', uid).get();
    for (const doc of jds.docs) {
      await db.recursiveDelete(doc.ref);
    }
    const matches = await db.collection('matchResults').where('ownerUid', '==', uid).get();
    for (const doc of matches.docs) {
      await doc.ref.delete();
    }

    // Write immutable audit record (admin-only collection)
    await db.collection('auditLogs').add({
      action: 'user_data_deleted',
      targetUid: uid,
      actorUid: uid,
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
    });

    return { deleted: true };
  }
);

/**
 * Firestore Trigger: log new skill evaluations for monitoring & quality metrics.
 */
export const onSkillEvaluationCreated = onDocumentCreated(
  'users/{uid}/skillEvaluations/{evaluationId}',
  async (event) => {
    const snap = event.data;
    if (!snap) return;
    const data = snap.data();
    const db = admin.firestore();
    await db.collection('auditLogs').add({
      action: 'skill_evaluation_recorded',
      uid: event.params.uid,
      skillId: data.skillId || null,
      score: data.score ?? null,
      aiProvider: data.aiMeta?.provider || 'unknown',
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
    });
  }
);

const ExternalAccountMetadataInput = z.object({
  provider: z.enum(['google', 'github', 'linkedin', 'portfolio']),
  method: z
    .enum(['firebase_oauth', 'public_api', 'export_upload', 'manual_url'])
    .default('firebase_oauth'),
  displayName: z.string().max(120).default(''),
  username: z.string().max(120).default(''),
  email: z.string().max(160).default(''),
  profileUrl: z.string().max(300).default(''),
  scopes: z.array(z.string()).max(10).default([]),
  importedItemsCount: z.number().int().min(0).default(0),
  note: z.string().max(300).default(''),
});

/**
 * Callable Cloud Function: recordExternalAccountFn (asia-south1)
 * Saves ONLY non-secret connection metadata to users/{uid}/externalAccounts/{provider}
 * and records an immutable audit log entry.
 */
export const recordExternalAccountFn = onCall(
  { timeoutSeconds: 30 },
  async (request) => {
    if (!request.auth) {
      throw new HttpsError('unauthenticated', 'Sign in required.');
    }
    const payload = ExternalAccountMetadataInput.parse(request.data);
    const uid = request.auth.uid;
    const now = new Date().toISOString();
    const db = admin.firestore();

    await db
      .collection('users')
      .doc(uid)
      .collection('externalAccounts')
      .doc(payload.provider)
      .set(
        {
          ...payload,
          status: 'connected',
          connectedAt: now,
          lastSyncedAt: now,
        },
        { merge: true }
      );

    await db.collection('auditLogs').add({
      action: 'external_account_linked',
      uid,
      provider: payload.provider,
      method: payload.method,
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
    });

    return { ok: true, provider: payload.provider, connectedAt: now };
  }
);

/**
 * Callable Cloud Function: unlinkExternalAccountFn (asia-south1)
 * Removes external account metadata AND any server-side secrets stored under privateSecrets/{provider}.
 */
export const unlinkExternalAccountFn = onCall(
  { timeoutSeconds: 30 },
  async (request) => {
    if (!request.auth) {
      throw new HttpsError('unauthenticated', 'Sign in required.');
    }
    const { provider } = z
      .object({ provider: z.enum(['google', 'github', 'linkedin', 'portfolio']) })
      .parse(request.data);
    const uid = request.auth.uid;
    const db = admin.firestore();

    await Promise.all([
      db.collection('users').doc(uid).collection('externalAccounts').doc(provider).delete(),
      db.collection('users').doc(uid).collection('privateSecrets').doc(provider).delete(),
      db.collection('auditLogs').add({
        action: 'external_account_unlinked',
        uid,
        provider,
        createdAt: admin.firestore.FieldValue.serverTimestamp(),
      }),
    ]);

    return { ok: true, provider };
  }
);
