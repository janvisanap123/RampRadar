import { GoogleGenAI } from '@google/genai';
import { z } from 'zod';
import { ALLOWED_GEMMA_MODELS, env } from '../../config/env.js';
import { AIAnalysis, Report } from '../../models/index.js';
import { recordAudit } from '../../services/audit.service.js';
import { createNotification } from '../../services/notification.service.js';
import { readImageBufferByKey } from '../../services/storage.service.js';
import { ApiError } from '../../utils/apiError.js';
import {
  AI_DISCLAIMER,
  ISSUE_CATEGORIES,
  SEVERITY_LEVELS,
} from '../../utils/constants.js';
import { logger } from '../../utils/safeLogger.js';

// Strict schema for validating Gemma 4 structured JSON output on the backend.
export const gemmaOutputSchema = z.object({
  issueCategory: z.enum(ISSUE_CATEGORIES),
  detectedCondition: z.string().min(1).max(300),
  severityRecommendation: z.enum(SEVERITY_LEVELS),
  confidenceScore: z.number().min(0).max(1),
  explanation: z.string().min(1).max(1200),
  supportingObservations: z.array(z.string().max(300)).min(1).max(8),
  potentialRisks: z.array(z.string().max(300)).max(6).default([]),
  uncertaintyNotes: z.array(z.string().max(300)).max(6).default([]),
  recommendedAction: z.string().min(1).max(500),
  requiresHumanVerification: z.literal(true).default(true),
});

let cachedClient = null;

function assertAllowedGemmaModel(modelId) {
  if (!ALLOWED_GEMMA_MODELS.includes(modelId)) {
    throw new Error(
      `Blocked prohibited AI model "${modelId}". RampRadar allows ONLY Google Gemma 4 (${ALLOWED_GEMMA_MODELS.join(', ')}).`,
    );
  }
  return modelId;
}

function getGemmaClient() {
  if (!env.gemmaApiKey) {
    throw ApiError.serviceUnavailable(
      'Google Gemma 4 API is not configured on the backend (missing GEMMA_API_KEY). No alternative AI model will be used; please review the report manually.',
      'AI_UNAVAILABLE',
    );
  }
  if (!cachedClient) {
    cachedClient = new GoogleGenAI({ apiKey: env.gemmaApiKey });
  }
  return cachedClient;
}

function extractJsonObject(rawText) {
  const trimmed = String(rawText || '').trim();
  if (!trimmed) return null;
  // Strip optional markdown code fences returned by instruction models
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenced ? fenced[1].trim() : trimmed;
  const firstBrace = candidate.indexOf('{');
  const lastBrace = candidate.lastIndexOf('}');
  if (firstBrace === -1 || lastBrace === -1 || lastBrace <= firstBrace) return null;
  return JSON.parse(candidate.slice(firstBrace, lastBrace + 1));
}

function buildAccessibilityPrompt({ title, description, locationText }) {
  return [
    'You are the RampRadar Campus Accessibility Analysis Assistant powered by Google Gemma 4.',
    'Analyze BOTH the attached campus photograph AND the reporter description together.',
    'Rules:',
    '1. Describe only what is visibly supported by the photograph and reporter text.',
    '2. Never invent exact engineering measurements (like ramp slope % or doorway width in cm) — put unknowns in "uncertaintyNotes".',
    '3. Never claim legal code compliance or non-compliance as verified fact.',
    '4. Always set "requiresHumanVerification" to true.',
    '5. Respond ONLY with a valid JSON object matching this exact schema:',
    JSON.stringify({
      issueCategory: ISSUE_CATEGORIES.join(' | '),
      detectedCondition: 'short neutral summary of visible condition',
      severityRecommendation: SEVERITY_LEVELS.join(' | '),
      confidenceScore: 'number between 0 and 1',
      explanation: 'concise plain-English explanation combining image and text',
      supportingObservations: ['observable visual detail 1', 'detail 2'],
      potentialRisks: ['who may be affected and how'],
      uncertaintyNotes: ['what cannot be confirmed from one photo alone'],
      recommendedAction: 'concrete on-site check or repair suggestion for college management',
      requiresHumanVerification: true,
    }),
    '',
    `Report title: ${title}`,
    `Reported location: ${locationText || 'Not specified'}`,
    `Reporter description: ${description}`,
  ].join('\n');
}

/**
 * PURE centralised Gemma 4 multimodal inference function.
 * All AI features in RampRadar MUST call this service — zero alternative models/fallbacks.
 */
export async function callGemma4Multimodal({ imageBuffer, mimeType, title, description, locationText }) {
  const modelId = assertAllowedGemmaModel(env.gemmaModelId);
  const ai = getGemmaClient();

  if (!imageBuffer || !mimeType) {
    throw ApiError.badRequest(
      'A valid image and MIME type are required for Gemma 4 multimodal analysis.',
      undefined,
      'IMAGE_REQUIRED',
    );
  }

  const promptText = buildAccessibilityPrompt({ title, description, locationText });

  const timeoutPromise = new Promise((_resolve, reject) => {
    const timer = setTimeout(() => {
      reject(
        ApiError.serviceUnavailable(
          'Google Gemma 4 request timed out. No fallback model was used.',
          'AI_TIMEOUT',
        ),
      );
    }, env.gemmaTimeoutMs);
    timer.unref?.();
  });

  const apiPromise = ai.models.generateContent({
    model: modelId,
    contents: [
      {
        inlineData: {
          data: imageBuffer.toString('base64'),
          mimeType,
        },
      },
      { text: promptText },
    ],
  });

  let response;
  try {
    response = await Promise.race([apiPromise, timeoutPromise]);
  } catch (err) {
    if (err instanceof ApiError) throw err;
    logger.warn('Gemma 4 API call failed', { modelId, message: err?.message });
    throw ApiError.serviceUnavailable(
      'Google Gemma 4 is temporarily unavailable. Your report remains saved for manual review.',
      'AI_UNAVAILABLE',
    );
  }

  let parsedJson;
  try {
    parsedJson = extractJsonObject(response?.text);
  } catch {
    throw new ApiError(
      502,
      'AI_INVALID_RESPONSE',
      'Gemma 4 returned a non-JSON response. Please retry or review manually.',
    );
  }

  const validated = gemmaOutputSchema.safeParse({
    ...parsedJson,
    requiresHumanVerification: true, // Always forced server-side
  });
  if (!validated.success) {
    throw new ApiError(
      502,
      'AI_INVALID_SCHEMA',
      'Gemma 4 response did not match the required structured schema.',
      validated.error.issues.map((i) => ({ path: i.path.join('.'), message: i.message })),
    );
  }

  return {
    modelName: modelId,
    modelVersion: 'gemma-4',
    ...validated.data,
    requiresHumanVerification: true,
    disclaimer: AI_DISCLAIMER,
  };
}

/**
 * Runs centralised Gemma 4 analysis against a stored Report and persists the result
 * separately inside `ai_analyses`. Never modifies verified facts automatically.
 */
export async function analyzeStoredReport(reportId, actorUser) {
  const report = await Report.findById(reportId);
  if (!report) throw ApiError.notFound('Report not found.');

  if (!report.imageMetadata?.storageKey || !report.imageMetadata?.mimeType) {
    throw ApiError.badRequest(
      'This report has no uploaded photograph to analyze with Gemma 4.',
      undefined,
      'IMAGE_MISSING',
    );
  }

  const modelId = assertAllowedGemmaModel(env.gemmaModelId);

  const analysis = await AIAnalysis.create({
    reportId: report._id,
    collegeId: report.collegeId,
    modelName: modelId,
    modelVersion: 'gemma-4',
    analysisStatus: 'pending',
    requiresHumanVerification: true,
    disclaimer: AI_DISCLAIMER,
  });

  report.verificationStatus = 'ai_analysis_pending';
  report.latestAiAnalysisId = analysis._id;
  report.statusHistory.push({
    previousStatus: 'submitted',
    newStatus: 'ai_analysis_pending',
    changedBy: actorUser._id,
    changedByRole: actorUser.role,
    note: `Requested multimodal analysis using ${modelId}.`,
  });
  await report.save();

  try {
    const imageBuffer = await readImageBufferByKey(report.imageMetadata.storageKey);
    const result = await callGemma4Multimodal({
      imageBuffer,
      mimeType: report.imageMetadata.mimeType,
      title: report.title,
      description: report.description,
      locationText: report.locationText,
    });

    Object.assign(analysis, {
      ...result,
      analysisStatus: 'completed',
      errorCode: null,
      errorMessage: null,
    });
    await analysis.save();

    report.verificationStatus = 'ai_analysis_completed';
    report.statusHistory.push({
      previousStatus: 'ai_analysis_pending',
      newStatus: 'ai_analysis_completed',
      changedBy: actorUser._id,
      changedByRole: actorUser.role,
      note: `Gemma 4 (${modelId}) draft analysis completed — awaiting human verification.`,
    });
    await report.save();

    await recordAudit({
      user: actorUser,
      collegeId: report.collegeId,
      action: 'ai_analysis_completed',
      entityType: 'ai_analysis',
      entityId: analysis._id,
      metadata: { reportId: String(report._id), modelName: modelId },
    });

    await createNotification({
      userId: report.reporterId,
      collegeId: report.collegeId,
      notificationType: 'ai_analysis_completed',
      title: 'AI Draft Ready for Review',
      message: `Gemma 4 completed an unverified draft observation for "${report.title}".`,
      relatedReportId: report._id,
    });

    return analysis;
  } catch (err) {
    analysis.analysisStatus = 'failed';
    analysis.errorCode = err.code || 'AI_ERROR';
    analysis.errorMessage = err.message;
    await analysis.save();

    // Preserve the report cleanly so management can still review it manually!
    report.verificationStatus = 'awaiting_verification';
    report.statusHistory.push({
      previousStatus: 'ai_analysis_pending',
      newStatus: 'awaiting_verification',
      changedBy: actorUser._id,
      changedByRole: actorUser.role,
      note: `Gemma 4 analysis unavailable (${analysis.errorCode}). Moved to manual review.`,
    });
    await report.save();

    await createNotification({
      userId: report.reporterId,
      collegeId: report.collegeId,
      notificationType: 'ai_analysis_failed',
      title: 'AI Analysis Unavailable',
      message: `Your report "${report.title}" is saved safely and queued for manual college review.`,
      relatedReportId: report._id,
    });

    throw err;
  }
}

export async function getAnalysisByReportId(reportId) {
  const analysis = await AIAnalysis.findOne({ reportId }).sort({ createdAt: -1 });
  if (!analysis) throw ApiError.notFound('No AI analysis found for this report.');
  return analysis;
}
