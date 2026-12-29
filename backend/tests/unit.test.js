import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { ALLOWED_GEMMA_MODELS } from '../src/config/env.js';
import { callGemma4Multimodal, gemmaOutputSchema } from '../src/modules/ai/gemma.service.js';
import { computeAccessibleRoute } from '../src/modules/navigation/navigation.service.js';
import {
  checkCampusBoundary,
  distanceMeters,
  isValidCoordinatePair,
} from '../src/services/geolocation.service.js';
import { detectImageMimeType } from '../src/services/storage.service.js';
import {
  decryptCookieValue,
  encryptCookieValue,
  hashPassword,
  verifyPassword,
} from '../src/utils/security.js';

describe('Gemma 4 ONLY compliance & validation', () => {
  it('only allows official Gemma 4 model IDs', () => {
    assert.ok(ALLOWED_GEMMA_MODELS.length > 0);
    for (const model of ALLOWED_GEMMA_MODELS) {
      assert.ok(model.startsWith('gemma-4-'), `Model ${model} must start with gemma-4-`);
    }
  });

  it('refuses to fabricate AI output when GEMMA_API_KEY is missing', async () => {
    await assert.rejects(
      () =>
        callGemma4Multimodal({
          imageBuffer: Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 0, 0, 0, 0, 0, 0, 0]),
          mimeType: 'image/jpeg',
          title: 'Blocked ramp',
          description: 'A cart blocks the ramp.',
          locationText: 'Block A',
        }),
      (err) => err.statusCode === 503 && err.code === 'AI_UNAVAILABLE',
    );
  });

  it('validates structured Gemma 4 draft JSON strictly', () => {
    const valid = gemmaOutputSchema.safeParse({
      issueCategory: 'blocked_ramp',
      detectedCondition: 'Wheeled cart blocking ramp landing',
      severityRecommendation: 'high',
      confidenceScore: 0.82,
      explanation: 'Photo shows a metal cart obstructing ramp entry.',
      supportingObservations: ['Metal cart across lower ramp'],
      potentialRisks: ['Wheelchair users cannot ascend'],
      uncertaintyNotes: ['Slope angle cannot be measured from one photo'],
      recommendedAction: 'Dispatch staff to clear the cart and inspect surface.',
      requiresHumanVerification: true,
    });
    assert.equal(valid.success, true);

    const invalid = gemmaOutputSchema.safeParse({
      issueCategory: 'magic_unknown_type',
      confidenceScore: 1.5,
      requiresHumanVerification: false,
    });
    assert.equal(invalid.success, false);
  });
});

describe('Security: image magic-byte validation & password hashing', () => {
  it('accepts genuine JPEG/PNG/WebP signatures and rejects spoofed files', () => {
    const jpeg = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 0, 0, 0, 0, 0, 0, 0]);
    const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]);
    const webp = Buffer.from('RIFF\x00\x00\x00\x00WEBP', 'binary');
    const fakeScript = Buffer.from('#!/bin/bash\necho evil');

    assert.equal(detectImageMimeType(jpeg), 'image/jpeg');
    assert.equal(detectImageMimeType(png), 'image/png');
    assert.equal(detectImageMimeType(webp), 'image/webp');
    assert.equal(detectImageMimeType(fakeScript), null);
  });

  it('hashes passwords securely with bcrypt', async () => {
    const hash = await hashPassword('StrongPass!2026');
    assert.notEqual(hash, 'StrongPass!2026');
    assert.equal(await verifyPassword('StrongPass!2026', hash), true);
    assert.equal(await verifyPassword('WrongPass', hash), false);
  });

  it('encrypts auth cookies with AES-256-GCM and detects tampering', () => {
    const sampleJwt = 'eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiJ1c2VyMTIzIiwicm9sZSI6InN0dWRlbnQifQ.sig';
    const encrypted1 = encryptCookieValue(sampleJwt);
    const encrypted2 = encryptCookieValue(sampleJwt);

    // Random IV ensures encrypting same JWT twice produces different ciphertext
    assert.notEqual(encrypted1, encrypted2);
    // Raw JWT must NOT appear in plaintext cookie value
    assert.equal(encrypted1.includes('eyJhbGci'), false);
    assert.equal(decryptCookieValue(encrypted1), sampleJwt);

    // Tampering with ciphertext must throw
    const tampered = `${encrypted1.slice(0, -1)}${encrypted1.endsWith('0') ? '1' : '0'}`;
    assert.throws(() => decryptCookieValue(tampered));
  });
});

describe('Geolocation & campus boundary checks', () => {
  it('validates coordinate ranges and rejects invalid values', () => {
    assert.equal(isValidCoordinatePair(22.2887, 73.3634), true);
    assert.equal(isValidCoordinatePair(95, 73), false);
    assert.equal(isValidCoordinatePair(22, 190), false);
    assert.equal(isValidCoordinatePair(NaN, 73), false);
  });

  it('checks campus bounding box and computes Haversine distance', () => {
    const box = { minLat: 22.28, maxLat: 22.30, minLng: 73.35, maxLng: 73.38 };
    assert.equal(checkCampusBoundary(box, 22.29, 73.36), true);
    assert.equal(checkCampusBoundary(box, 23.0, 73.36), false);
    assert.equal(checkCampusBoundary(null, 22.29, 73.36), null);

    const d = distanceMeters(22.2887, 73.3634, 22.2896, 73.3634);
    assert.ok(d > 80 && d < 120, `Expected ~100m, got ${d}m`);
  });
});

describe('Dijkstra accessible campus navigation engine', () => {
  const locations = [
    { id: 'A', name: 'Main Gate', latitude: 0, longitude: 0 },
    { id: 'B', name: 'Stair Courtyard', latitude: 0, longitude: 0.001 },
    { id: 'C', name: 'Library', latitude: 0, longitude: 0.002 },
    { id: 'D', name: 'Ramp Walkway', latitude: 0.001, longitude: 0.001 },
  ];

  it('avoids stairs & blocked pathways even when they are shorter', () => {
    const pathways = [
      { id: 'e1', startLocationId: 'A', endLocationId: 'B', distanceMeters: 10, pathwayType: 'stairs', widthMeters: 2, accessibilityStatus: 'inaccessible', obstructionStatus: 'clear', isVerified: true },
      { id: 'e2', startLocationId: 'B', endLocationId: 'C', distanceMeters: 10, pathwayType: 'walkway', widthMeters: 2, accessibilityStatus: 'accessible', obstructionStatus: 'clear', isVerified: true },
      { id: 'e3', startLocationId: 'A', endLocationId: 'D', distanceMeters: 40, pathwayType: 'ramp', hasRamp: true, widthMeters: 1.8, accessibilityStatus: 'accessible', obstructionStatus: 'clear', isVerified: true },
      { id: 'e4', startLocationId: 'D', endLocationId: 'C', distanceMeters: 40, pathwayType: 'walkway', widthMeters: 1.8, accessibilityStatus: 'accessible', obstructionStatus: 'clear', isVerified: true },
    ];

    const route = computeAccessibleRoute({
      locations,
      pathways,
      startLocationId: 'A',
      endLocationId: 'C',
      wheelchairAccessible: true,
    });

    assert.equal(route.routeFound, true);
    assert.equal(route.totalDistanceMeters, 80);
    assert.equal(route.allSegmentsVerified, true);
    assert.equal(route.instructions.length, 2);
    assert.ok(route.knownObstacles.some((o) => o.pathwayId === 'e1'));
  });

  it('honestly returns routeFound=false when blocked edge cuts off all accessible paths', () => {
    const pathways = [
      { id: 'e1', startLocationId: 'A', endLocationId: 'D', distanceMeters: 40, pathwayType: 'ramp', hasRamp: true, widthMeters: 1.8, accessibilityStatus: 'accessible', obstructionStatus: 'blocked', isVerified: true },
      { id: 'e2', startLocationId: 'D', endLocationId: 'C', distanceMeters: 40, pathwayType: 'walkway', widthMeters: 1.8, accessibilityStatus: 'accessible', obstructionStatus: 'clear', isVerified: true },
    ];

    const route = computeAccessibleRoute({
      locations,
      pathways,
      startLocationId: 'A',
      endLocationId: 'C',
      wheelchairAccessible: true,
    });

    assert.equal(route.routeFound, false);
    assert.equal(route.instructions.length, 0);
  });
});
