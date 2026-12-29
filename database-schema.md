# database-schema.md — RampRadar MongoDB Schema Reference

> Implemented using **Mongoose 8** inside `backend/src/models/`.
> All collections enforce timestamps (`createdAt`, `updatedAt` except append-only `audit_logs`), strict validation, and multi-college tenant isolation via `collegeId`.

## Collections Overview

| # | Collection | Model File | Key Indexes | Purpose |
| --- | --- | --- | --- | --- |
| 1 | `users` | `user.model.js` | `email` (unique), `(collegeId, role)`, `accountStatus` | Accounts across all 4 roles; stores bcrypt password hash, hashed refresh/reset tokens (`select: false`). |
| 2 | `colleges` | `college.model.js` | `code` (unique), `verificationStatus` | Multi-college registry, center/boundary box, admin IDs, approval state, `isPilotDataUnverified`. |
| 3 | `buildings` | `building.model.js` | `(collegeId, code)` (unique) | Campus buildings, floor count, accessibility flags, verification timestamp. |
| 4 | `campuslocations` | `campusLocation.model.js` | `(collegeId, latitude, longitude)`, `(collegeId, qrCheckpointCode)` (sparse) | Graph nodes: entrances, ramps, elevators, intersections, washrooms, gates, QR checkpoints. |
| 5 | `campuspathways` | `campusPathway.model.js` | `(collegeId, startLocationId, endLocationId)`, `accessibilityStatus`, `obstructionStatus` | Graph edges with distance, pathway type, slope, surface condition, width, and active blocking report reference. |
| 6 | `reports` | `report.model.js` | `(collegeId, verificationStatus, createdAt)`, `(collegeId, latitude, longitude)`, `reporterId`, `issueCategory`, `severity` | Accessibility reports separating GPS, optional EXIF, manual override, AI prediction reference, verification, maintenance status, and `statusHistory`. |
| 7 | `aianalyses` | `aiAnalysis.model.js` | `reportId`, `collegeId`, `analysisStatus` | Centralised **Gemma 4** draft predictions (`modelName`, `confidenceScore`, `detectedIssue`, `severityRecommendation`, `explanation`, `supportingObservations`, `potentialRisks`, `uncertaintyNotes`, `recommendedAction`, immutable `requiresHumanVerification: true`). |
| 8 | `maintenancetasks` | `maintenanceTask.model.js` | `(collegeId, assignedStaffId, currentStatus)`, `reportId` | Repair assignments, priority, due date, chronological `repairNotes`, `beforeImages`, `afterImages`, completion/approval dates. |
| 9 | `notifications` | `notification.model.js` | `(userId, readStatus, createdAt)`, `collegeId` | User-owned alerts for submissions, AI results, verifications, assignments, and resolutions. |
| 10 | `auditlogs` | `auditLog.model.js` | `(collegeId, createdAt)`, `action`, `createdAt` | Append-only record of security, role, verification, campus, maintenance, and setting actions. |
| 11 | `systemsettings` | `systemSetting.model.js` | `key` (unique) | Platform Admin global settings (`upload_policy`, `ai_policy`). |

## Important Safety Rules in Schema Design

- **No plaintext secrets:** `passwordHash`, `refreshTokenHash`, `passwordResetTokenHash` are excluded from default queries (`select: false`) and stripped by `user.toSafeJSON()`.
- **No silent AI authority:** `AIAnalysis.requiresHumanVerification` is `immutable: true` and defaults to `true`. Verified status (`Report.isVerifiedFact`) can only be flipped by `college_management` or `platform_admin`.
- **No invented coordinates:** `latitude` / `longitude` default to `null` whenever unavailable.
- **No cross-college leaks:** Every college-scoped collection indexes `collegeId`, enforced by `assertCollegeAccess` / `resolveCollegeScope`.
