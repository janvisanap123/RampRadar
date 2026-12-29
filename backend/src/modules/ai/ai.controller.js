import { Report } from '../../models/index.js';
import { assertCollegeAccess } from '../../middleware/auth.middleware.js';
import { ApiError } from '../../utils/apiError.js';
import { sendSuccess } from '../../utils/apiResponse.js';
import { ROLES } from '../../utils/constants.js';
import { analyzeStoredReport, getAnalysisByReportId } from './gemma.service.js';

export async function analyzeReport(req, res) {
  const report = await Report.findById(req.params.reportId);
  if (!report) throw ApiError.notFound('Report not found.');
  assertCollegeAccess(req.user, report.collegeId);

  if (
    req.user.role === ROLES.STUDENT &&
    String(report.reporterId) !== String(req.user._id)
  ) {
    throw ApiError.forbidden('You can only trigger AI analysis on your own reports.');
  }

  const analysis = await analyzeStoredReport(report._id, req.user);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Gemma 4 draft analysis completed (unverified — requires human review).',
    data: analysis,
  });
}

export async function getReportAnalysis(req, res) {
  const report = await Report.findById(req.params.reportId);
  if (!report) throw ApiError.notFound('Report not found.');
  assertCollegeAccess(req.user, report.collegeId);

  if (
    req.user.role === ROLES.STUDENT &&
    String(report.reporterId) !== String(req.user._id)
  ) {
    throw ApiError.forbidden('You can only view AI analysis for your own reports.');
  }

  const analysis = await getAnalysisByReportId(report._id);
  return sendSuccess(res, {
    message: 'AI analysis retrieved.',
    data: analysis,
  });
}
