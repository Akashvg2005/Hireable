import { GoogleGenAI, Type, type Schema } from '@google/genai';
import type { z } from 'zod';
import { PROMPT_INJECTION_GUARD } from '@/lib/security/prompt-safety';

export function getGeminiModel(): string {
  return process.env.GEMINI_MODEL?.trim() || 'gemini-3.5-flash-lite';
}

export function isGeminiConfigured(): boolean {
  return Boolean(process.env.GEMINI_API_KEY?.trim());
}

/**
 * Converts common Zod schemas to a @google/genai compatible JSON schema
 * so Gemini enforces structured JSON output while Zod validates at runtime.
 */
function zodToGeminiSchema(schema: z.ZodTypeAny): Schema {
  const def = schema._def as { typeName: string; [key: string]: unknown };
  switch (def.typeName) {
    case 'ZodOptional':
    case 'ZodDefault':
    case 'ZodNullable':
      return zodToGeminiSchema(def.innerType as z.ZodTypeAny);
    case 'ZodString':
      return { type: Type.STRING };
    case 'ZodNumber':
      return { type: Type.NUMBER };
    case 'ZodBoolean':
      return { type: Type.BOOLEAN };
    case 'ZodEnum':
      return {
        type: Type.STRING,
        enum: def.values as string[],
      };
    case 'ZodArray':
      return {
        type: Type.ARRAY,
        items: zodToGeminiSchema(def.type as z.ZodTypeAny),
      };
    case 'ZodObject': {
      const shape = (def.shape as () => Record<string, z.ZodTypeAny>)();
      const properties: Record<string, Schema> = {};
      const required: string[] = [];
      for (const [key, value] of Object.entries(shape)) {
        properties[key] = zodToGeminiSchema(value);
        const childTypeName = (value._def as { typeName: string }).typeName;
        if (childTypeName !== 'ZodOptional' && childTypeName !== 'ZodDefault') {
          required.push(key);
        }
      }
      return {
        type: Type.OBJECT,
        properties,
        required,
      };
    }
    default:
      return { type: Type.STRING };
  }
}

export async function callGeminiJson<T>(options: {
  systemInstruction: string;
  userPrompt: string;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  schema: z.ZodType<T, z.ZodTypeDef, any>;
  temperature?: number;
}): Promise<T> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured');
  }

  const ai = new GoogleGenAI({ apiKey });
  const response = await ai.models.generateContent({
    model: getGeminiModel(),
    contents: options.userPrompt,
    config: {
      systemInstruction: `${options.systemInstruction}\n\n${PROMPT_INJECTION_GUARD}`,
      responseMimeType: 'application/json',
      responseSchema: zodToGeminiSchema(options.schema),
      temperature: options.temperature ?? 0.2,
    },
  });

  const text = response.text?.trim();
  if (!text) {
    throw new Error('Empty response received from Gemini API');
  }

  const parsed = JSON.parse(text);
  return options.schema.parse(parsed);
}
