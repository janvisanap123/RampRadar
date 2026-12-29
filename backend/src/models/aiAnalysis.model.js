import mongoose from 'mongoose';
import {
  AI_DISCLAIMER,
  ISSUE_CATEGORIES,
  SEVERITY_LEVELS,
} from '../utils/constants.js';

const aiAnalysisSchema = new mongoose.Schema(
  {
    reportId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Report',
      required: true,
      index: true,
    },
    collegeId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'College',
      required: true,
      index: true,
    },
    modelName: { type: String, required: true },
    modelVersion: { type: String, default: 'gemma-4' },
    analysisStatus: {
      type: String,
      enum: ['pending', 'completed', 'failed'],
      default: 'pending',
      index: true,
    },
    detectedIssue: { type: String, enum: ISSUE_CATEGORIES, default: null },
    detectedCondition: { type: String, trim: true, default: '' },
    confidenceScore: { type: Number, min: 0, max: 1, default: null },
    severityRecommendation: { type: String, enum: SEVERITY_LEVELS, default: null },
    explanation: { type: String, trim: true, default: '' },
    supportingObservations: [{ type: String }],
    potentialRisks: [{ type: String }],
    uncertaintyNotes: [{ type: String }],
    recommendedAction: { type: String, trim: true, default: '' },
    requiresHumanVerification: { type: Boolean, default: true, immutable: true },
    disclaimer: { type: String, default: AI_DISCLAIMER },
    errorCode: { type: String, default: null },
    errorMessage: { type: String, default: null },
  },
  { timestamps: true, versionKey: false },
);

export const AIAnalysis = mongoose.model('AIAnalysis', aiAnalysisSchema);
