import crypto from 'crypto';
import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import fs from 'fs';
import multer from 'multer';
import path from 'path';
import {
  type AuthenticatedRequest,
  hashPassword,
  requireAuth,
  signSessionToken,
  verifyPassword,
} from './server/auth.ts';
import { db, generateUniqueTeamId, recordAuditLog, UPLOADS_DIR } from './server/db.ts';

const app = express();
const PORT = 3000;

app.use(express.json({ limit: '2mb' }));

// Memory-buffered upload so invalid files never touch disk
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 50 * 1024 * 1024, // 50 MB hard ceiling; dynamic limit enforced from settings
  },
});

interface RawTeamRow {
  team_id: string;
  team_name: string;
  college_name: string;
  department: string;
  project_title: string;
  p1_name: string;
  p1_mobile: string;
  p1_email: string;
  p2_name: string;
  p2_mobile: string;
  p2_email: string;
  registration_method: 'ONLINE_QR' | 'MANUAL';
  registration_status: 'PENDING' | 'APPROVED' | 'REJECTED';
  ppt_status: 'NOT_SUBMITTED' | 'SUBMITTED' | 'VERIFIED';
  ppt_file_name: string | null;
  ppt_storage_path: string | null;
  ppt_mime_type: string | null;
  ppt_file_size: number | null;
  ppt_uploaded_at: string | null;
  created_at: string;
  updated_at: string;
}

interface RawEvaluationRow {
  evaluation_id: string;
  team_id: string;
  judge_id: 'judge_1' | 'judge_2';
  judge_label: 'Judge 1' | 'Judge 2';
  technical_depth: number;
  innovation: number;
  problem_identification: number;
  results_demonstration: number;
  presentation_qa: number;
  total_score: number;
  feedback: string;
  criteria_feedback: string;
  status: 'DRAFT' | 'SUBMITTED';
  created_at: string;
  submitted_at: string | null;
  updated_at: string;
}

interface RawSettingsRow {
  id: number;
  event_name: string;
  event_category: string;
  event_start_time: string;
  event_end_time: string;
  presentation_start_time: string;
  presentation_end_time: string;
  maximum_team_size: number;
  registration_open: number;
  ppt_maximum_file_size_mb: number;
  registration_url: string;
  event_information: string;
  results_finalized: number;
  results_finalized_at: string | null;
  updated_at: string;
}

function mapTeamRow(row: RawTeamRow) {
  return {
    teamId: row.team_id,
    teamName: row.team_name,
    collegeName: row.college_name,
    department: row.department,
    projectTitle: row.project_title,
    participant1: {
      name: row.p1_name,
      mobile: row.p1_mobile,
      email: row.p1_email,
    },
    participant2: {
      name: row.p2_name,
      mobile: row.p2_mobile,
      email: row.p2_email,
    },
    registrationMethod: row.registration_method,
    registrationStatus: row.registration_status,
    pptStatus: row.ppt_status,
    pptFileName: row.ppt_file_name,
    pptFileSize: row.ppt_file_size,
    pptUploadedAt: row.ppt_uploaded_at,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapEvaluationRow(row: RawEvaluationRow) {
  let criteriaFeedback = {};
  try {
    criteriaFeedback = JSON.parse(row.criteria_feedback || '{}');
  } catch {
    criteriaFeedback = {};
  }
  return {
    evaluationId: row.evaluation_id,
    teamId: row.team_id,
    judgeId: row.judge_id,
    judgeLabel: row.judge_label,
    technicalDepth: row.technical_depth,
    innovation: row.innovation,
    problemIdentification: row.problem_identification,
    resultsDemonstration: row.results_demonstration,
    presentationQA: row.presentation_qa,
    totalScore: row.total_score,
    feedback: row.feedback,
    criteriaFeedback,
    status: row.status,
    createdAt: row.created_at,
    submittedAt: row.submitted_at,
    updatedAt: row.updated_at,
  };
}

function getSettingsRow(): RawSettingsRow {
  return db.prepare('SELECT * FROM event_settings WHERE id = 1').get() as RawSettingsRow;
}

function mapSettingsRow(row: RawSettingsRow) {
  return {
    eventName: row.event_name,
    eventCategory: row.event_category,
    eventStartTime: row.event_start_time,
    eventEndTime: row.event_end_time,
    presentationStartTime: row.presentation_start_time,
    presentationEndTime: row.presentation_end_time,
    maximumTeamSize: row.maximum_team_size,
    registrationOpen: row.registration_open === 1,
    pptMaximumFileSizeMb: row.ppt_maximum_file_size_mb,
    registrationUrl: row.registration_url,
    eventInformation: row.event_information,
    resultsFinalized: row.results_finalized === 1,
    resultsFinalizedAt: row.results_finalized_at,
    updatedAt: row.updated_at,
  };
}

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim());
}

function normalizeMobile(mobile: string): string {
  return mobile.replace(/[\s\-()]/g, '').trim();
}

function isValidMobile(mobile: string): boolean {
  const normalized = normalizeMobile(mobile);
  return /^\+?[0-9]{10,14}$/.test(normalized);
}

function cleanText(val: unknown, maxLen = 180): string {
  if (typeof val !== 'string') return '';
  return val.trim().slice(0, maxLen);
}

function validateAndStorePpt(file: Express.Multer.File, teamId: string, maxMb: number) {
  const originalName = path.basename(file.originalname || 'presentation.pptx');
  const ext = path.extname(originalName).toLowerCase();
  if (ext !== '.ppt' && ext !== '.pptx') {
    throw new Error('Only .ppt and .pptx presentation files are accepted.');
  }

  const maxBytes = maxMb * 1024 * 1024;
  if (file.size <= 0) {
    throw new Error('Uploaded file is empty.');
  }
  if (file.size > maxBytes) {
    throw new Error(`Presentation file exceeds the ${maxMb} MB maximum size limit.`);
  }

  // Verify binary magic bytes for .pptx (ZIP PK header) or .ppt (OLE2 CFBF header)
  const header = file.buffer.subarray(0, 4);
  const isZipPptx = header.length >= 4 && header[0] === 0x50 && header[1] === 0x4b && header[2] === 0x03 && header[3] === 0x04;
  const isOlePpt = header.length >= 4 && header[0] === 0xd0 && header[1] === 0xcf && header[2] === 0x11 && header[3] === 0xe0;

  if (ext === '.pptx' && !isZipPptx) {
    throw new Error('Invalid .pptx file signature. Please upload a valid PowerPoint (.pptx) file.');
  }
  if (ext === '.ppt' && !isOlePpt) {
    throw new Error('Invalid .ppt file signature. Please upload a valid PowerPoint (.ppt) file.');
  }

  const safeTeamId = teamId.replace(/[^a-zA-Z0-9_-]/g, '');
  const storageFileName = `${safeTeamId}_${Date.now()}_${crypto.randomBytes(4).toString('hex')}${ext}`;
  const resolvedPath = path.resolve(UPLOADS_DIR, storageFileName);
  if (!resolvedPath.startsWith(UPLOADS_DIR + path.sep)) {
    throw new Error('Invalid storage path.');
  }

  fs.writeFileSync(resolvedPath, file.buffer);
  return {
    pptFileName: originalName.slice(0, 180),
    pptStoragePath: storageFileName,
    pptMimeType:
      ext === '.pptx'
        ? 'application/vnd.openxmlformats-officedocument.presentationml.presentation'
        : 'application/vnd.ms-powerpoint',
    pptFileSize: file.size,
  };
}

function removeStoredPpt(storagePath: string | null) {
  if (!storagePath) return;
  const safeName = path.basename(storagePath);
  const resolved = path.resolve(UPLOADS_DIR, safeName);
  if (resolved.startsWith(UPLOADS_DIR + path.sep) && fs.existsSync(resolved)) {
    try {
      fs.unlinkSync(resolved);
    } catch {
      // Ignore cleanup errors
    }
  }
}

function csvSafeCell(value: string | number | null | undefined): string {
  const str = value === null || value === undefined ? '' : String(value);
  const neutralized = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  return `"${neutralized.replace(/"/g, '""')}"`;
}

function getEnvAdminConfig() {
  const envPass = process.env.ADMIN_PASSWORD?.trim() || '';
  const envEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase() || '';
  return { envPass, envEmail, hasEnvAdmin: envPass.length > 0 };
}

// ---------------------------------------------------------------------------
// PUBLIC ROUTES
// ---------------------------------------------------------------------------

app.get('/api/public/event-info', (_req: Request, res: Response) => {
  const s = getSettingsRow();
  res.json({
    eventName: s.event_name,
    eventCategory: s.event_category,
    eventStartTime: s.event_start_time,
    eventEndTime: s.event_end_time,
    presentationStartTime: s.presentation_start_time,
    presentationEndTime: s.presentation_end_time,
    maximumTeamSize: s.maximum_team_size,
    registrationOpen: s.registration_open === 1,
    pptMaximumFileSizeMb: s.ppt_maximum_file_size_mb,
    eventInformation: s.event_information,
  });
});

app.post('/api/public/register', upload.single('pptFile'), (req: Request, res: Response) => {
  try {
    const settings = getSettingsRow();
    if (settings.registration_open !== 1) {
      res.status(403).json({ error: 'Registration is currently closed by the event administrator.' });
      return;
    }

    const teamName = cleanText(req.body.teamName, 120);
    const collegeName = cleanText(req.body.collegeName, 160);
    const department = cleanText(req.body.department, 120);
    const projectTitle = cleanText(req.body.projectTitle, 180);

    const p1Name = cleanText(req.body.p1Name, 100);
    const p1Mobile = normalizeMobile(cleanText(req.body.p1Mobile, 25));
    const p1Email = cleanText(req.body.p1Email, 140).toLowerCase();

    const p2Name = cleanText(req.body.p2Name, 100);
    const p2Mobile = normalizeMobile(cleanText(req.body.p2Mobile, 25));
    const p2Email = cleanText(req.body.p2Email, 140).toLowerCase();

    if (!teamName || !collegeName || !department || !projectTitle) {
      res.status(400).json({ error: 'All team information fields are required.' });
      return;
    }
    if (!p1Name || !p1Mobile || !p1Email || !p2Name || !p2Mobile || !p2Email) {
      res.status(400).json({ error: 'Details for both Participant 1 and Participant 2 are required.' });
      return;
    }
    if (!isValidMobile(p1Mobile) || !isValidMobile(p2Mobile)) {
      res.status(400).json({ error: 'Please enter valid 10–14 digit mobile numbers for both participants.' });
      return;
    }
    if (!isValidEmail(p1Email) || !isValidEmail(p2Email)) {
      res.status(400).json({ error: 'Please enter valid email addresses for both participants.' });
      return;
    }
    if (p1Email === p2Email) {
      res.status(400).json({ error: 'Participant 1 and Participant 2 must have distinct email addresses.' });
      return;
    }
    if (!req.file) {
      res.status(400).json({ error: 'Please upload your project presentation (.ppt or .pptx).' });
      return;
    }

    // Duplicate registration check (same team name + college OR matching participant email)
    const duplicate = db
      .prepare(
        `SELECT team_id FROM teams
         WHERE (LOWER(team_name) = LOWER(?) AND LOWER(college_name) = LOWER(?))
            OR LOWER(p1_email) IN (?, ?)
            OR LOWER(p2_email) IN (?, ?)`
      )
      .get(teamName, collegeName, p1Email, p2Email, p1Email, p2Email);

    if (duplicate) {
      res.status(409).json({
        error: 'A registration with this team name or participant email already exists.',
      });
      return;
    }

    const teamId = generateUniqueTeamId();
    const stored = validateAndStorePpt(req.file, teamId, settings.ppt_maximum_file_size_mb);
    const now = new Date().toISOString();

    db.prepare(`
      INSERT INTO teams (
        team_id, team_name, college_name, department, project_title,
        p1_name, p1_mobile, p1_email, p2_name, p2_mobile, p2_email,
        registration_method, registration_status, ppt_status,
        ppt_file_name, ppt_storage_path, ppt_mime_type, ppt_file_size, ppt_uploaded_at,
        created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'ONLINE_QR', 'PENDING', 'SUBMITTED', ?, ?, ?, ?, ?, ?, ?)
    `).run(
      teamId,
      teamName,
      collegeName,
      department,
      projectTitle,
      p1Name,
      p1Mobile,
      p1Email,
      p2Name,
      p2Mobile,
      p2Email,
      stored.pptFileName,
      stored.pptStoragePath,
      stored.pptMimeType,
      stored.pptFileSize,
      now,
      now,
      now
    );

    recordAuditLog({
      action: 'TEAM_REGISTERED_ONLINE',
      actorId: 'public_registration',
      actorLabel: 'Public Registration',
      targetType: 'TEAM',
      targetId: teamId,
      description: `Team "${teamName}" (${teamId}) registered via QR/online form with PPT "${stored.pptFileName}".`,
    });

    res.status(201).json({
      teamId,
      teamName,
      projectTitle,
      registrationStatus: 'PENDING',
      message: 'Your team registration and presentation file have been received.',
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unable to complete registration.';
    res.status(400).json({ error: message });
  }
});

// ---------------------------------------------------------------------------
// AUTH ROUTES
// ---------------------------------------------------------------------------

app.get('/api/auth/admin-status', (_req: Request, res: Response) => {
  const { hasEnvAdmin } = getEnvAdminConfig();
  const dbAdmin = db
    .prepare("SELECT uid FROM users WHERE uid = 'admin' AND role = 'ADMIN' AND password_hash IS NOT NULL")
    .get();
  res.json({
    setupRequired: !hasEnvAdmin && !dbAdmin,
    envConfigured: hasEnvAdmin,
  });
});

app.post('/api/auth/admin-setup', (req: Request, res: Response) => {
  const { hasEnvAdmin } = getEnvAdminConfig();
  if (hasEnvAdmin) {
    res.status(403).json({ error: 'Administrator credentials are configured via environment settings.' });
    return;
  }

  const existingAdmin = db
    .prepare("SELECT uid FROM users WHERE uid = 'admin' AND role = 'ADMIN' AND password_hash IS NOT NULL")
    .get();
  if (existingAdmin) {
    res.status(403).json({ error: 'Administrator account has already been claimed.' });
    return;
  }

  const email = cleanText(req.body.email, 140).toLowerCase();
  const password = typeof req.body.password === 'string' ? req.body.password : '';
  if (!isValidEmail(email)) {
    res.status(400).json({ error: 'Enter a valid administrator email address.' });
    return;
  }
  if (password.length < 8) {
    res.status(400).json({ error: 'Password must be at least 8 characters long.' });
    return;
  }

  const now = new Date().toISOString();
  const passwordHash = hashPassword(password);

  db.prepare(`
    INSERT INTO users (uid, email, password_hash, role, display_name, is_active, created_at, updated_at)
    VALUES ('admin', ?, ?, 'ADMIN', 'Event Administrator', 1, ?, ?)
    ON CONFLICT(uid) DO UPDATE SET email = excluded.email, password_hash = excluded.password_hash, updated_at = excluded.updated_at
  `).run(email, passwordHash, now, now);

  recordAuditLog({
    action: 'ADMIN_CLAIMED',
    actorId: 'admin',
    actorLabel: 'Event Administrator',
    targetType: 'USER',
    targetId: 'admin',
    description: 'Initial Event Administrator account configured.',
  });

  const token = signSessionToken({
    uid: 'admin',
    role: 'ADMIN',
    displayName: 'Event Administrator',
    email,
  });

  res.status(201).json({
    token,
    user: {
      uid: 'admin',
      email,
      role: 'ADMIN',
      displayName: 'Event Administrator',
      isActive: true,
    },
  });
});

app.post('/api/auth/login', (req: Request, res: Response) => {
  const email = cleanText(req.body.email, 140).toLowerCase();
  const password = typeof req.body.password === 'string' ? req.body.password : '';
  const portal = req.body.portal === 'JUDGE' ? 'JUDGE' : 'ADMIN';

  if (!email || !password) {
    res.status(400).json({ error: 'Email and password are required.' });
    return;
  }

  if (portal === 'ADMIN') {
    const { envPass, envEmail, hasEnvAdmin } = getEnvAdminConfig();
    if (hasEnvAdmin) {
      const emailOk = envEmail ? email === envEmail : isValidEmail(email);
      const passBufA = Buffer.from(password);
      const passBufB = Buffer.from(envPass);
      const passOk = passBufA.length === passBufB.length && crypto.timingSafeEqual(passBufA, passBufB);
      if (!emailOk || !passOk) {
        res.status(401).json({ error: 'Invalid administrator credentials.' });
        return;
      }
      const token = signSessionToken({
        uid: 'admin',
        role: 'ADMIN',
        displayName: 'Event Administrator',
        email,
      });
      res.json({
        token,
        user: {
          uid: 'admin',
          email,
          role: 'ADMIN',
          displayName: 'Event Administrator',
          isActive: true,
        },
      });
      return;
    }

    const dbAdmin = db
      .prepare("SELECT uid, email, password_hash, display_name, is_active FROM users WHERE uid = 'admin' AND role = 'ADMIN'")
      .get() as
      | { uid: string; email: string | null; password_hash: string | null; display_name: string; is_active: number }
      | undefined;

    if (!dbAdmin || !dbAdmin.password_hash || !dbAdmin.email || dbAdmin.email.toLowerCase() !== email) {
      res.status(401).json({ error: 'Invalid administrator credentials.' });
      return;
    }
    if (!verifyPassword(password, dbAdmin.password_hash)) {
      res.status(401).json({ error: 'Invalid administrator credentials.' });
      return;
    }

    const token = signSessionToken({
      uid: 'admin',
      role: 'ADMIN',
      displayName: 'Event Administrator',
      email: dbAdmin.email,
    });
    res.json({
      token,
      user: {
        uid: 'admin',
        email: dbAdmin.email,
        role: 'ADMIN',
        displayName: 'Event Administrator',
        isActive: true,
      },
    });
    return;
  }

  // JUDGE LOGIN (strictly Judge 1 or Judge 2)
  const judge = db
    .prepare("SELECT uid, email, password_hash, display_name, is_active FROM users WHERE LOWER(email) = ? AND role = 'JUDGE'")
    .get(email) as
    | { uid: string; email: string; password_hash: string | null; display_name: string; is_active: number }
    | undefined;

  if (!judge || !judge.password_hash) {
    res.status(401).json({ error: 'Invalid judge email or password.' });
    return;
  }
  if (judge.is_active !== 1) {
    res.status(403).json({ error: 'This judge account is currently disabled. Contact the Event Administrator.' });
    return;
  }
  if (!verifyPassword(password, judge.password_hash)) {
    res.status(401).json({ error: 'Invalid judge email or password.' });
    return;
  }

  const token = signSessionToken({
    uid: judge.uid,
    role: 'JUDGE',
    displayName: judge.display_name,
    email: judge.email,
  });

  res.json({
    token,
    user: {
      uid: judge.uid,
      email: judge.email,
      role: 'JUDGE',
      displayName: judge.display_name,
      isActive: true,
    },
  });
});

app.get('/api/auth/me', requireAuth(), (req: AuthenticatedRequest, res: Response) => {
  res.json({
    user: {
      uid: req.user!.uid,
      email: req.user!.email,
      role: req.user!.role,
      displayName: req.user!.displayName,
      isActive: true,
    },
  });
});

// ---------------------------------------------------------------------------
// SHARED AUTHENTICATED PPT DOWNLOAD (Admin or Active Judge on Approved Team)
// ---------------------------------------------------------------------------

app.get('/api/teams/:teamId/ppt', requireAuth(['ADMIN', 'JUDGE']), (req: AuthenticatedRequest, res: Response) => {
  const teamId = cleanText(req.params.teamId, 64);
  const team = db.prepare('SELECT * FROM teams WHERE team_id = ?').get(teamId) as RawTeamRow | undefined;
  if (!team) {
    res.status(404).json({ error: 'Team not found.' });
    return;
  }
  if (req.user!.role === 'JUDGE' && team.registration_status !== 'APPROVED') {
    res.status(403).json({ error: 'Judges can only access presentations for approved participating teams.' });
    return;
  }
  if (!team.ppt_storage_path || !team.ppt_file_name) {
    res.status(404).json({ error: 'No presentation file has been uploaded for this team.' });
    return;
  }

  const safeName = path.basename(team.ppt_storage_path);
  const resolved = path.resolve(UPLOADS_DIR, safeName);
  if (!resolved.startsWith(UPLOADS_DIR + path.sep) || !fs.existsSync(resolved)) {
    res.status(404).json({ error: 'Presentation file could not be located on storage.' });
    return;
  }

  res.setHeader('Content-Type', team.ppt_mime_type || 'application/octet-stream');
  res.setHeader('Content-Disposition', `attachment; filename="${team.ppt_file_name.replace(/["\r\n]/g, '_')}"`);
  fs.createReadStream(resolved).pipe(res);
});

// ---------------------------------------------------------------------------
// ADMIN ROUTES
// ---------------------------------------------------------------------------

app.get('/api/admin/dashboard', requireAuth(['ADMIN']), (_req: AuthenticatedRequest, res: Response) => {
  const teams = db.prepare('SELECT * FROM teams ORDER BY created_at DESC').all() as RawTeamRow[];
  const evaluations = db.prepare('SELECT * FROM evaluations').all() as RawEvaluationRow[];
  const judges = db
    .prepare("SELECT uid, email, password_hash, display_name, is_active FROM users WHERE role = 'JUDGE'")
    .all() as Array<{ uid: string; email: string | null; password_hash: string | null; display_name: string; is_active: number }>;
  const settings = mapSettingsRow(getSettingsRow());

  const totalTeams = teams.length;
  const approvedTeams = teams.filter((t) => t.registration_status === 'APPROVED').length;
  const pendingRegistrations = teams.filter((t) => t.registration_status === 'PENDING').length;
  const rejectedTeams = teams.filter((t) => t.registration_status === 'REJECTED').length;

  const pptsSubmitted = teams.filter((t) => t.ppt_status === 'SUBMITTED' || t.ppt_status === 'VERIFIED').length;
  const pptsVerified = teams.filter((t) => t.ppt_status === 'VERIFIED').length;
  const pptsPending = teams.filter((t) => t.ppt_status === 'NOT_SUBMITTED').length;

  const approvedTeamIds = new Set(teams.filter((t) => t.registration_status === 'APPROVED').map((t) => t.team_id));

  const j1Completed = evaluations.filter(
    (e) => e.judge_id === 'judge_1' && e.status === 'SUBMITTED' && approvedTeamIds.has(e.team_id)
  ).length;
  const j2Completed = evaluations.filter(
    (e) => e.judge_id === 'judge_2' && e.status === 'SUBMITTED' && approvedTeamIds.has(e.team_id)
  ).length;

  const fullyEvaluatedTeams = [...approvedTeamIds].filter((tid) => {
    const j1 = evaluations.some((e) => e.team_id === tid && e.judge_id === 'judge_1' && e.status === 'SUBMITTED');
    const j2 = evaluations.some((e) => e.team_id === tid && e.judge_id === 'judge_2' && e.status === 'SUBMITTED');
    return j1 && j2;
  }).length;

  const j1Row = judges.find((j) => j.uid === 'judge_1');
  const j2Row = judges.find((j) => j.uid === 'judge_2');

  res.json({
    stats: {
      totalTeams,
      totalParticipants: totalTeams * 2,
      approvedTeams,
      pendingRegistrations,
      rejectedTeams,
      pptsSubmitted,
      pptsVerified,
      pptsPending,
      evaluationsCompleted: fullyEvaluatedTeams,
    },
    judge1Progress: {
      judgeLabel: 'Judge 1',
      assignedTeams: approvedTeams,
      completedEvaluations: j1Completed,
      pendingEvaluations: Math.max(0, approvedTeams - j1Completed),
      isProvisioned: Boolean(j1Row?.email && j1Row?.password_hash),
      isActive: j1Row?.is_active === 1,
    },
    judge2Progress: {
      judgeLabel: 'Judge 2',
      assignedTeams: approvedTeams,
      completedEvaluations: j2Completed,
      pendingEvaluations: Math.max(0, approvedTeams - j2Completed),
      isProvisioned: Boolean(j2Row?.email && j2Row?.password_hash),
      isActive: j2Row?.is_active === 1,
    },
    recentRegistrations: teams.slice(0, 8).map(mapTeamRow),
    eventSettings: settings,
  });
});

app.get('/api/admin/teams', requireAuth(['ADMIN']), (_req: AuthenticatedRequest, res: Response) => {
  const rows = db.prepare('SELECT * FROM teams ORDER BY created_at DESC').all() as RawTeamRow[];
  res.json({ teams: rows.map(mapTeamRow) });
});

app.post('/api/admin/teams', requireAuth(['ADMIN']), upload.single('pptFile'), (req: AuthenticatedRequest, res: Response) => {
  try {
    const settings = getSettingsRow();
    const teamName = cleanText(req.body.teamName, 120);
    const collegeName = cleanText(req.body.collegeName, 160);
    const department = cleanText(req.body.department, 120);
    const projectTitle = cleanText(req.body.projectTitle, 180);
    const p1Name = cleanText(req.body.p1Name, 100);
    const p1Mobile = normalizeMobile(cleanText(req.body.p1Mobile, 25));
    const p1Email = cleanText(req.body.p1Email, 140).toLowerCase();
    const p2Name = cleanText(req.body.p2Name, 100);
    const p2Mobile = normalizeMobile(cleanText(req.body.p2Mobile, 25));
    const p2Email = cleanText(req.body.p2Email, 140).toLowerCase();
    const registrationStatus =
      req.body.registrationStatus === 'PENDING' ? 'PENDING' : 'APPROVED';

    if (!teamName || !collegeName || !department || !projectTitle) {
      res.status(400).json({ error: 'All team details are required.' });
      return;
    }
    if (!p1Name || !p1Mobile || !p1Email || !p2Name || !p2Mobile || !p2Email) {
      res.status(400).json({ error: 'Both Participant 1 and Participant 2 details are required.' });
      return;
    }
    if (!isValidMobile(p1Mobile) || !isValidMobile(p2Mobile)) {
      res.status(400).json({ error: 'Enter valid 10–14 digit mobile numbers for both participants.' });
      return;
    }
    if (!isValidEmail(p1Email) || !isValidEmail(p2Email)) {
      res.status(400).json({ error: 'Enter valid email addresses for both participants.' });
      return;
    }
    if (p1Email === p2Email) {
      res.status(400).json({ error: 'Participants must have different email addresses.' });
      return;
    }

    const teamId = generateUniqueTeamId();
    const now = new Date().toISOString();

    let pptData: {
      pptFileName: string | null;
      pptStoragePath: string | null;
      pptMimeType: string | null;
      pptFileSize: number | null;
      pptUploadedAt: string | null;
      pptStatus: 'NOT_SUBMITTED' | 'SUBMITTED';
    } = {
      pptFileName: null,
      pptStoragePath: null,
      pptMimeType: null,
      pptFileSize: null,
      pptUploadedAt: null,
      pptStatus: 'NOT_SUBMITTED',
    };

    if (req.file) {
      const stored = validateAndStorePpt(req.file, teamId, settings.ppt_maximum_file_size_mb);
      pptData = {
        ...stored,
        pptUploadedAt: now,
        pptStatus: 'SUBMITTED',
      };
    }

    db.prepare(`
      INSERT INTO teams (
        team_id, team_name, college_name, department, project_title,
        p1_name, p1_mobile, p1_email, p2_name, p2_mobile, p2_email,
        registration_method, registration_status, ppt_status,
        ppt_file_name, ppt_storage_path, ppt_mime_type, ppt_file_size, ppt_uploaded_at,
        created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'MANUAL', ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      teamId,
      teamName,
      collegeName,
      department,
      projectTitle,
      p1Name,
      p1Mobile,
      p1Email,
      p2Name,
      p2Mobile,
      p2Email,
      registrationStatus,
      pptData.pptStatus,
      pptData.pptFileName,
      pptData.pptStoragePath,
      pptData.pptMimeType,
      pptData.pptFileSize,
      pptData.pptUploadedAt,
      now,
      now
    );

    recordAuditLog({
      action: 'TEAM_CREATED_MANUAL',
      actorId: req.user!.uid,
      actorLabel: req.user!.displayName,
      targetType: 'TEAM',
      targetId: teamId,
      description: `Manually registered team "${teamName}" (${teamId}) with status ${registrationStatus}.`,
    });

    const created = db.prepare('SELECT * FROM teams WHERE team_id = ?').get(teamId) as RawTeamRow;
    res.status(201).json({ team: mapTeamRow(created) });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unable to add team.';
    res.status(400).json({ error: message });
  }
});

app.put('/api/admin/teams/:teamId', requireAuth(['ADMIN']), (req: AuthenticatedRequest, res: Response) => {
  const teamId = cleanText(req.params.teamId, 64);
  const existing = db.prepare('SELECT * FROM teams WHERE team_id = ?').get(teamId) as RawTeamRow | undefined;
  if (!existing) {
    res.status(404).json({ error: 'Team not found.' });
    return;
  }

  const teamName = cleanText(req.body.teamName, 120);
  const collegeName = cleanText(req.body.collegeName, 160);
  const department = cleanText(req.body.department, 120);
  const projectTitle = cleanText(req.body.projectTitle, 180);
  const p1Name = cleanText(req.body.p1Name, 100);
  const p1Mobile = normalizeMobile(cleanText(req.body.p1Mobile, 25));
  const p1Email = cleanText(req.body.p1Email, 140).toLowerCase();
  const p2Name = cleanText(req.body.p2Name, 100);
  const p2Mobile = normalizeMobile(cleanText(req.body.p2Mobile, 25));
  const p2Email = cleanText(req.body.p2Email, 140).toLowerCase();
  const registrationStatus = ['PENDING', 'APPROVED', 'REJECTED'].includes(req.body.registrationStatus)
    ? req.body.registrationStatus
    : existing.registration_status;

  if (!teamName || !collegeName || !department || !projectTitle || !p1Name || !p2Name) {
    res.status(400).json({ error: 'All team and participant names are required.' });
    return;
  }
  if (!isValidMobile(p1Mobile) || !isValidMobile(p2Mobile)) {
    res.status(400).json({ error: 'Enter valid mobile numbers for both participants.' });
    return;
  }
  if (!isValidEmail(p1Email) || !isValidEmail(p2Email) || p1Email === p2Email) {
    res.status(400).json({ error: 'Enter distinct valid email addresses for both participants.' });
    return;
  }

  const now = new Date().toISOString();
  db.prepare(`
    UPDATE teams SET
      team_name = ?, college_name = ?, department = ?, project_title = ?,
      p1_name = ?, p1_mobile = ?, p1_email = ?,
      p2_name = ?, p2_mobile = ?, p2_email = ?,
      registration_status = ?, updated_at = ?
    WHERE team_id = ?
  `).run(
    teamName,
    collegeName,
    department,
    projectTitle,
    p1Name,
    p1Mobile,
    p1Email,
    p2Name,
    p2Mobile,
    p2Email,
    registrationStatus,
    now,
    teamId
  );

  recordAuditLog({
    action: 'TEAM_UPDATED',
    actorId: req.user!.uid,
    actorLabel: req.user!.displayName,
    targetType: 'TEAM',
    targetId: teamId,
    description: `Updated team "${teamName}" (${teamId}).`,
  });

  const updated = db.prepare('SELECT * FROM teams WHERE team_id = ?').get(teamId) as RawTeamRow;
  res.json({ team: mapTeamRow(updated) });
});

app.patch('/api/admin/teams/:teamId/status', requireAuth(['ADMIN']), (req: AuthenticatedRequest, res: Response) => {
  const teamId = cleanText(req.params.teamId, 64);
  const status = req.body.registrationStatus;
  if (!['PENDING', 'APPROVED', 'REJECTED'].includes(status)) {
    res.status(400).json({ error: 'Invalid registration status.' });
    return;
  }
  const existing = db.prepare('SELECT * FROM teams WHERE team_id = ?').get(teamId) as RawTeamRow | undefined;
  if (!existing) {
    res.status(404).json({ error: 'Team not found.' });
    return;
  }

  db.prepare('UPDATE teams SET registration_status = ?, updated_at = ? WHERE team_id = ?').run(
    status,
    new Date().toISOString(),
    teamId
  );

  recordAuditLog({
    action: `TEAM_${status}`,
    actorId: req.user!.uid,
    actorLabel: req.user!.displayName,
    targetType: 'TEAM',
    targetId: teamId,
    description: `Changed verification status for "${existing.team_name}" (${teamId}) to ${status}.`,
  });

  const updated = db.prepare('SELECT * FROM teams WHERE team_id = ?').get(teamId) as RawTeamRow;
  res.json({ team: mapTeamRow(updated) });
});

app.delete('/api/admin/teams/:teamId', requireAuth(['ADMIN']), (req: AuthenticatedRequest, res: Response) => {
  const teamId = cleanText(req.params.teamId, 64);
  const existing = db.prepare('SELECT * FROM teams WHERE team_id = ?').get(teamId) as RawTeamRow | undefined;
  if (!existing) {
    res.status(404).json({ error: 'Team not found.' });
    return;
  }

  removeStoredPpt(existing.ppt_storage_path);
  db.prepare('DELETE FROM teams WHERE team_id = ?').run(teamId);

  recordAuditLog({
    action: 'TEAM_DELETED',
    actorId: req.user!.uid,
    actorLabel: req.user!.displayName,
    targetType: 'TEAM',
    targetId: teamId,
    description: `Deleted team "${existing.team_name}" (${teamId}) and associated records.`,
  });

  res.json({ deleted: true });
});

app.post('/api/admin/teams/:teamId/ppt', requireAuth(['ADMIN']), upload.single('pptFile'), (req: AuthenticatedRequest, res: Response) => {
  try {
    const teamId = cleanText(req.params.teamId, 64);
    const existing = db.prepare('SELECT * FROM teams WHERE team_id = ?').get(teamId) as RawTeamRow | undefined;
    if (!existing) {
      res.status(404).json({ error: 'Team not found.' });
      return;
    }
    if (!req.file) {
      res.status(400).json({ error: 'Please select a .ppt or .pptx file.' });
      return;
    }

    const settings = getSettingsRow();
    const stored = validateAndStorePpt(req.file, teamId, settings.ppt_maximum_file_size_mb);
    removeStoredPpt(existing.ppt_storage_path);

    const now = new Date().toISOString();
    db.prepare(`
      UPDATE teams SET
        ppt_status = 'SUBMITTED',
        ppt_file_name = ?,
        ppt_storage_path = ?,
        ppt_mime_type = ?,
        ppt_file_size = ?,
        ppt_uploaded_at = ?,
        updated_at = ?
      WHERE team_id = ?
    `).run(
      stored.pptFileName,
      stored.pptStoragePath,
      stored.pptMimeType,
      stored.pptFileSize,
      now,
      now,
      teamId
    );

    recordAuditLog({
      action: 'PPT_UPLOADED_ADMIN',
      actorId: req.user!.uid,
      actorLabel: req.user!.displayName,
      targetType: 'TEAM',
      targetId: teamId,
      description: `Uploaded/replaced PPT "${stored.pptFileName}" for team ${teamId}.`,
    });

    const updated = db.prepare('SELECT * FROM teams WHERE team_id = ?').get(teamId) as RawTeamRow;
    res.json({ team: mapTeamRow(updated) });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'PPT upload failed.';
    res.status(400).json({ error: message });
  }
});

app.patch('/api/admin/teams/:teamId/ppt-verify', requireAuth(['ADMIN']), (req: AuthenticatedRequest, res: Response) => {
  const teamId = cleanText(req.params.teamId, 64);
  const existing = db.prepare('SELECT * FROM teams WHERE team_id = ?').get(teamId) as RawTeamRow | undefined;
  if (!existing) {
    res.status(404).json({ error: 'Team not found.' });
    return;
  }
  if (!existing.ppt_storage_path) {
    res.status(400).json({ error: 'Cannot verify PPT before a file has been submitted.' });
    return;
  }

  const nextStatus = existing.ppt_status === 'VERIFIED' ? 'SUBMITTED' : 'VERIFIED';
  db.prepare('UPDATE teams SET ppt_status = ?, updated_at = ? WHERE team_id = ?').run(
    nextStatus,
    new Date().toISOString(),
    teamId
  );

  recordAuditLog({
    action: 'PPT_VERIFICATION_UPDATED',
    actorId: req.user!.uid,
    actorLabel: req.user!.displayName,
    targetType: 'TEAM',
    targetId: teamId,
    description: `Marked PPT for "${existing.team_name}" (${teamId}) as ${nextStatus}.`,
  });

  const updated = db.prepare('SELECT * FROM teams WHERE team_id = ?').get(teamId) as RawTeamRow;
  res.json({ team: mapTeamRow(updated) });
});

// Judge Management (Strictly Judge 1 & Judge 2)
app.get('/api/admin/judges', requireAuth(['ADMIN']), (_req: AuthenticatedRequest, res: Response) => {
  const judges = db
    .prepare("SELECT uid, email, password_hash, display_name, is_active, updated_at FROM users WHERE role = 'JUDGE' ORDER BY uid ASC")
    .all() as Array<{
    uid: 'judge_1' | 'judge_2';
    email: string | null;
    password_hash: string | null;
    display_name: 'Judge 1' | 'Judge 2';
    is_active: number;
    updated_at: string;
  }>;

  const approvedCount = (
    db.prepare("SELECT COUNT(*) as cnt FROM teams WHERE registration_status = 'APPROVED'").get() as { cnt: number }
  ).cnt;

  const summaries = judges.map((j) => {
    const evalRows = db
      .prepare(
        `SELECT e.status FROM evaluations e
         JOIN teams t ON t.team_id = e.team_id
         WHERE e.judge_id = ? AND t.registration_status = 'APPROVED'`
      )
      .all(j.uid) as Array<{ status: string }>;

    const completed = evalRows.filter((r) => r.status === 'SUBMITTED').length;
    const draft = evalRows.filter((r) => r.status === 'DRAFT').length;

    return {
      uid: j.uid,
      displayName: j.display_name,
      email: j.email,
      isProvisioned: Boolean(j.email && j.password_hash),
      isActive: j.is_active === 1,
      totalAssignedTeams: approvedCount,
      completedEvaluations: completed,
      pendingEvaluations: Math.max(0, approvedCount - completed),
      draftEvaluations: draft,
      updatedAt: j.updated_at,
    };
  });

  res.json({ judges: summaries });
});

app.post('/api/admin/judges/:judgeId/provision', requireAuth(['ADMIN']), (req: AuthenticatedRequest, res: Response) => {
  const judgeId = req.params.judgeId;
  if (judgeId !== 'judge_1' && judgeId !== 'judge_2') {
    res.status(400).json({ error: 'Only Judge 1 (judge_1) and Judge 2 (judge_2) accounts are supported.' });
    return;
  }

  const email = cleanText(req.body.email, 140).toLowerCase();
  const password = typeof req.body.password === 'string' ? req.body.password : '';
  const displayName = judgeId === 'judge_1' ? 'Judge 1' : 'Judge 2';

  if (!isValidEmail(email)) {
    res.status(400).json({ error: 'Enter a valid email address for the judge account.' });
    return;
  }
  if (password.length < 8) {
    res.status(400).json({ error: 'Judge password must be at least 8 characters long.' });
    return;
  }

  const emailConflict = db
    .prepare('SELECT uid FROM users WHERE LOWER(email) = ? AND uid != ?')
    .get(email, judgeId);
  if (emailConflict) {
    res.status(409).json({ error: 'This email address is already assigned to another account.' });
    return;
  }

  const now = new Date().toISOString();
  const hash = hashPassword(password);

  db.prepare(`
    UPDATE users SET email = ?, password_hash = ?, display_name = ?, is_active = 1, updated_at = ?
    WHERE uid = ? AND role = 'JUDGE'
  `).run(email, hash, displayName, now, judgeId);

  recordAuditLog({
    action: 'JUDGE_PROVISIONED',
    actorId: req.user!.uid,
    actorLabel: req.user!.displayName,
    targetType: 'JUDGE',
    targetId: judgeId,
    description: `Provisioned access credentials for ${displayName} (${email}).`,
  });

  res.json({ success: true, judgeId, displayName, email });
});

app.patch('/api/admin/judges/:judgeId/status', requireAuth(['ADMIN']), (req: AuthenticatedRequest, res: Response) => {
  const judgeId = req.params.judgeId;
  if (judgeId !== 'judge_1' && judgeId !== 'judge_2') {
    res.status(400).json({ error: 'Invalid judge identifier.' });
    return;
  }
  const isActive = req.body.isActive ? 1 : 0;
  const displayName = judgeId === 'judge_1' ? 'Judge 1' : 'Judge 2';

  db.prepare("UPDATE users SET is_active = ?, updated_at = ? WHERE uid = ? AND role = 'JUDGE'").run(
    isActive,
    new Date().toISOString(),
    judgeId
  );

  recordAuditLog({
    action: isActive ? 'JUDGE_ENABLED' : 'JUDGE_DISABLED',
    actorId: req.user!.uid,
    actorLabel: req.user!.displayName,
    targetType: 'JUDGE',
    targetId: judgeId,
    description: `${isActive ? 'Enabled' : 'Disabled'} ${displayName} account.`,
  });

  res.json({ success: true, isActive: isActive === 1 });
});

app.post('/api/admin/judges/:judgeId/reset-password', requireAuth(['ADMIN']), (req: AuthenticatedRequest, res: Response) => {
  const judgeId = req.params.judgeId;
  if (judgeId !== 'judge_1' && judgeId !== 'judge_2') {
    res.status(400).json({ error: 'Invalid judge identifier.' });
    return;
  }
  const password = typeof req.body.password === 'string' ? req.body.password : '';
  if (password.length < 8) {
    res.status(400).json({ error: 'New password must be at least 8 characters long.' });
    return;
  }

  const judge = db.prepare("SELECT email, display_name FROM users WHERE uid = ? AND role = 'JUDGE'").get(judgeId) as
    | { email: string | null; display_name: string }
    | undefined;
  if (!judge || !judge.email) {
    res.status(400).json({ error: 'Provision the judge email first before resetting password.' });
    return;
  }

  db.prepare("UPDATE users SET password_hash = ?, updated_at = ? WHERE uid = ? AND role = 'JUDGE'").run(
    hashPassword(password),
    new Date().toISOString(),
    judgeId
  );

  recordAuditLog({
    action: 'JUDGE_PASSWORD_RESET',
    actorId: req.user!.uid,
    actorLabel: req.user!.displayName,
    targetType: 'JUDGE',
    targetId: judgeId,
    description: `Reset access credentials for ${judge.display_name}.`,
  });

  res.json({ success: true });
});

// Admin Evaluation Monitoring
app.get('/api/admin/evaluations', requireAuth(['ADMIN']), (_req: AuthenticatedRequest, res: Response) => {
  const teams = db
    .prepare("SELECT * FROM teams WHERE registration_status = 'APPROVED' ORDER BY created_at ASC")
    .all() as RawTeamRow[];
  const evalRows = db.prepare('SELECT * FROM evaluations').all() as RawEvaluationRow[];

  const rows = teams.map((t) => {
    const j1 = evalRows.find((e) => e.team_id === t.team_id && e.judge_id === 'judge_1');
    const j2 = evalRows.find((e) => e.team_id === t.team_id && e.judge_id === 'judge_2');
    const bothSubmitted = j1?.status === 'SUBMITTED' && j2?.status === 'SUBMITTED';
    const averageScore = bothSubmitted
      ? Math.round(((j1!.total_score + j2!.total_score) / 2) * 100) / 100
      : null;

    return {
      team: mapTeamRow(t),
      judge1: j1 ? mapEvaluationRow(j1) : null,
      judge2: j2 ? mapEvaluationRow(j2) : null,
      averageScore,
    };
  });

  const totalApproved = teams.length;
  const j1Completed = rows.filter((r) => r.judge1?.status === 'SUBMITTED').length;
  const j2Completed = rows.filter((r) => r.judge2?.status === 'SUBMITTED').length;

  res.json({
    totalApprovedTeams: totalApproved,
    judge1: {
      label: 'Judge 1',
      totalTeams: totalApproved,
      completed: j1Completed,
      pending: Math.max(0, totalApproved - j1Completed),
      percentage: totalApproved > 0 ? Math.round((j1Completed / totalApproved) * 100) : 0,
    },
    judge2: {
      label: 'Judge 2',
      totalTeams: totalApproved,
      completed: j2Completed,
      pending: Math.max(0, totalApproved - j2Completed),
      percentage: totalApproved > 0 ? Math.round((j2Completed / totalApproved) * 100) : 0,
    },
    evaluations: rows,
  });
});

app.post('/api/admin/evaluations/:teamId/:judgeId/reopen', requireAuth(['ADMIN']), (req: AuthenticatedRequest, res: Response) => {
  const teamId = cleanText(req.params.teamId, 64);
  const judgeId = req.params.judgeId;
  if (judgeId !== 'judge_1' && judgeId !== 'judge_2') {
    res.status(400).json({ error: 'Invalid judge identifier.' });
    return;
  }

  const evalRow = db
    .prepare('SELECT * FROM evaluations WHERE team_id = ? AND judge_id = ?')
    .get(teamId, judgeId) as RawEvaluationRow | undefined;

  if (!evalRow) {
    res.status(404).json({ error: 'Evaluation record not found.' });
    return;
  }
  if (evalRow.status !== 'SUBMITTED') {
    res.status(400).json({ error: 'Only submitted evaluations can be reopened.' });
    return;
  }

  const now = new Date().toISOString();
  db.prepare("UPDATE evaluations SET status = 'DRAFT', updated_at = ? WHERE evaluation_id = ?").run(
    now,
    evalRow.evaluation_id
  );

  // If results were finalized, unlock finalization because a score is reopened
  db.prepare('UPDATE event_settings SET results_finalized = 0, results_finalized_at = NULL, updated_at = ? WHERE id = 1').run(
    now
  );

  recordAuditLog({
    action: 'EVALUATION_REOPENED',
    actorId: req.user!.uid,
    actorLabel: req.user!.displayName,
    targetType: 'EVALUATION',
    targetId: evalRow.evaluation_id,
    description: `Reopened ${evalRow.judge_label} evaluation for team ${teamId}.`,
  });

  res.json({ success: true });
});

app.get('/api/admin/audit-logs', requireAuth(['ADMIN']), (_req: AuthenticatedRequest, res: Response) => {
  const logs = db.prepare('SELECT * FROM audit_logs ORDER BY id DESC LIMIT 100').all() as Array<{
    id: number;
    action: string;
    actor_id: string;
    actor_label: string;
    target_type: string;
    target_id: string;
    description: string;
    timestamp: string;
  }>;
  res.json({
    logs: logs.map((l) => ({
      id: l.id,
      action: l.action,
      actorId: l.actor_id,
      actorLabel: l.actor_label,
      targetType: l.target_type,
      targetId: l.target_id,
      description: l.description,
      timestamp: l.timestamp,
    })),
  });
});

// Results & Rankings
function computeResultsRows() {
  const teams = db
    .prepare("SELECT * FROM teams WHERE registration_status = 'APPROVED' ORDER BY created_at ASC")
    .all() as RawTeamRow[];
  const evalRows = db.prepare('SELECT * FROM evaluations').all() as RawEvaluationRow[];

  const combined = teams.map((t) => {
    const j1 = evalRows.find((e) => e.team_id === t.team_id && e.judge_id === 'judge_1');
    const j2 = evalRows.find((e) => e.team_id === t.team_id && e.judge_id === 'judge_2');
    const j1Ready = j1?.status === 'SUBMITTED';
    const j2Ready = j2?.status === 'SUBMITTED';
    const bothReady = j1Ready && j2Ready;
    const finalAverage = bothReady
      ? Math.round(((j1!.total_score + j2!.total_score) / 2) * 100) / 100
      : null;

    return {
      teamId: t.team_id,
      teamName: t.team_name,
      collegeName: t.college_name,
      department: t.department,
      projectTitle: t.project_title,
      judge1Score: j1Ready ? j1!.total_score : null,
      judge1Status: j1 ? j1.status : ('PENDING' as const),
      judge2Score: j2Ready ? j2!.total_score : null,
      judge2Status: j2 ? j2.status : ('PENDING' as const),
      finalAverage,
      resultStatus: bothReady ? ('READY' as const) : ('PENDING' as const),
      judge1Feedback: j1Ready ? j1!.feedback : null,
      judge2Feedback: j2Ready ? j2!.feedback : null,
    };
  });

  // Sort ready teams descending by finalAverage, then pending teams below
  const ready = combined
    .filter((r) => r.resultStatus === 'READY')
    .sort((a, b) => (b.finalAverage ?? 0) - (a.finalAverage ?? 0));
  const pending = combined.filter((r) => r.resultStatus === 'PENDING');

  // Assign standard competition ranks (tied teams share same rank; next rank skips accordingly)
  let currentRank = 1;
  const rankedReady = ready.map((row, idx) => {
    if (idx > 0 && row.finalAverage !== ready[idx - 1].finalAverage) {
      currentRank = idx + 1;
    }
    const isTied =
      (idx > 0 && row.finalAverage === ready[idx - 1].finalAverage) ||
      (idx < ready.length - 1 && row.finalAverage === ready[idx + 1].finalAverage);

    return {
      ...row,
      rank: currentRank,
      isTied,
    };
  });

  const rankedPending = pending.map((row) => ({
    ...row,
    rank: null,
    isTied: false,
  }));

  return [...rankedReady, ...rankedPending];
}

app.get('/api/admin/results', requireAuth(['ADMIN']), (_req: AuthenticatedRequest, res: Response) => {
  const settings = mapSettingsRow(getSettingsRow());
  const results = computeResultsRows();
  res.json({
    results,
    resultsFinalized: settings.resultsFinalized,
    resultsFinalizedAt: settings.resultsFinalizedAt,
  });
});

app.post('/api/admin/results/finalize', requireAuth(['ADMIN']), (req: AuthenticatedRequest, res: Response) => {
  const finalize = Boolean(req.body.finalize);
  const results = computeResultsRows();
  const readyCount = results.filter((r) => r.resultStatus === 'READY').length;

  if (finalize && results.length === 0) {
    res.status(400).json({ error: 'There are no approved participating teams to finalize.' });
    return;
  }
  if (finalize && readyCount === 0) {
    res.status(400).json({ error: 'At least one team must have both Judge 1 and Judge 2 evaluations submitted before finalizing.' });
    return;
  }

  const now = new Date().toISOString();
  db.prepare('UPDATE event_settings SET results_finalized = ?, results_finalized_at = ?, updated_at = ? WHERE id = 1').run(
    finalize ? 1 : 0,
    finalize ? now : null,
    now
  );

  recordAuditLog({
    action: finalize ? 'RESULTS_FINALIZED' : 'RESULTS_UNFINALIZED',
    actorId: req.user!.uid,
    actorLabel: req.user!.displayName,
    targetType: 'RESULTS',
    targetId: 'DATA_NOVA',
    description: finalize
      ? `Finalized DATA NOVA results (${readyCount} completed teams).`
      : 'Unlocked finalized results for further review.',
  });

  res.json({
    resultsFinalized: finalize,
    resultsFinalizedAt: finalize ? now : null,
  });
});

app.get('/api/admin/results/export', requireAuth(['ADMIN']), (_req: AuthenticatedRequest, res: Response) => {
  const results = computeResultsRows();
  const header = [
    'Rank',
    'Team ID',
    'Team Name',
    'College',
    'Department',
    'Project Title',
    'Judge 1 Score',
    'Judge 2 Score',
    'Final Average',
    'Result Status',
  ]
    .map(csvSafeCell)
    .join(',');

  const lines = results.map((r) =>
    [
      r.rank !== null ? (r.isTied ? `${r.rank} (Tied)` : String(r.rank)) : 'PENDING',
      r.teamId,
      r.teamName,
      r.collegeName,
      r.department,
      r.projectTitle,
      r.judge1Score !== null ? r.judge1Score : 'PENDING',
      r.judge2Score !== null ? r.judge2Score : 'PENDING',
      r.finalAverage !== null ? r.finalAverage : 'PENDING',
      r.resultStatus,
    ]
      .map(csvSafeCell)
      .join(',')
  );

  const csv = [header, ...lines].join('\r\n');
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="DATA_NOVA_Results.csv"');
  res.send(csv);
});

// Event Settings
app.get('/api/admin/settings', requireAuth(['ADMIN']), (_req: AuthenticatedRequest, res: Response) => {
  res.json({ settings: mapSettingsRow(getSettingsRow()) });
});

app.put('/api/admin/settings', requireAuth(['ADMIN']), (req: AuthenticatedRequest, res: Response) => {
  const current = getSettingsRow();
  const eventName = cleanText(req.body.eventName, 80) || current.event_name;
  const eventCategory = cleanText(req.body.eventCategory, 80) || current.event_category;
  const eventStartTime = cleanText(req.body.eventStartTime, 30) || current.event_start_time;
  const eventEndTime = cleanText(req.body.eventEndTime, 30) || current.event_end_time;
  const presentationStartTime = cleanText(req.body.presentationStartTime, 30) || current.presentation_start_time;
  const presentationEndTime = cleanText(req.body.presentationEndTime, 30) || current.presentation_end_time;
  const maximumTeamSize = Number(req.body.maximumTeamSize) === 2 ? 2 : 2;
  const registrationOpen = typeof req.body.registrationOpen === 'boolean' ? (req.body.registrationOpen ? 1 : 0) : current.registration_open;
  const pptMaxMbRaw = Number(req.body.pptMaximumFileSizeMb);
  const pptMaximumFileSizeMb =
    Number.isFinite(pptMaxMbRaw) && pptMaxMbRaw >= 1 && pptMaxMbRaw <= 50
      ? Math.round(pptMaxMbRaw)
      : current.ppt_maximum_file_size_mb;
  const registrationUrl = cleanText(req.body.registrationUrl, 300);
  const eventInformation = cleanText(req.body.eventInformation, 1200);
  const now = new Date().toISOString();

  db.prepare(`
    UPDATE event_settings SET
      event_name = ?,
      event_category = ?,
      event_start_time = ?,
      event_end_time = ?,
      presentation_start_time = ?,
      presentation_end_time = ?,
      maximum_team_size = ?,
      registration_open = ?,
      ppt_maximum_file_size_mb = ?,
      registration_url = ?,
      event_information = ?,
      updated_at = ?
    WHERE id = 1
  `).run(
    eventName,
    eventCategory,
    eventStartTime,
    eventEndTime,
    presentationStartTime,
    presentationEndTime,
    maximumTeamSize,
    registrationOpen,
    pptMaximumFileSizeMb,
    registrationUrl,
    eventInformation,
    now
  );

  recordAuditLog({
    action: 'SETTINGS_UPDATED',
    actorId: req.user!.uid,
    actorLabel: req.user!.displayName,
    targetType: 'SETTINGS',
    targetId: 'event_settings',
    description: `Updated event settings (Registration: ${registrationOpen ? 'OPEN' : 'CLOSED'}, Max PPT: ${pptMaximumFileSizeMb} MB).`,
  });

  res.json({ settings: mapSettingsRow(getSettingsRow()) });
});

// ---------------------------------------------------------------------------
// JUDGE PORTAL ROUTES (STRICT ISOLATION: Judge 1 cannot see Judge 2 & vice versa)
// ---------------------------------------------------------------------------

app.get('/api/judge/dashboard', requireAuth(['JUDGE']), (req: AuthenticatedRequest, res: Response) => {
  const judgeId = req.user!.uid as 'judge_1' | 'judge_2';
  const judgeLabel = req.user!.displayName as 'Judge 1' | 'Judge 2';

  const approvedTeams = db
    .prepare("SELECT * FROM teams WHERE registration_status = 'APPROVED' ORDER BY created_at ASC")
    .all() as RawTeamRow[];

  const myEvals = db
    .prepare('SELECT * FROM evaluations WHERE judge_id = ?')
    .all(judgeId) as RawEvaluationRow[];

  const teamsWithEval = approvedTeams.map((t) => {
    const ev = myEvals.find((e) => e.team_id === t.team_id);
    return {
      team: mapTeamRow(t),
      myEvaluation: ev ? mapEvaluationRow(ev) : null,
    };
  });

  const completed = teamsWithEval.filter((item) => item.myEvaluation?.status === 'SUBMITTED').length;

  res.json({
    judgeId,
    judgeLabel,
    stats: {
      totalParticipatingTeams: approvedTeams.length,
      completedEvaluations: completed,
      pendingEvaluations: Math.max(0, approvedTeams.length - completed),
    },
    teams: teamsWithEval,
  });
});

app.get('/api/judge/teams/:teamId', requireAuth(['JUDGE']), (req: AuthenticatedRequest, res: Response) => {
  const judgeId = req.user!.uid as 'judge_1' | 'judge_2';
  const teamId = cleanText(req.params.teamId, 64);

  const team = db
    .prepare("SELECT * FROM teams WHERE team_id = ? AND registration_status = 'APPROVED'")
    .get(teamId) as RawTeamRow | undefined;

  if (!team) {
    res.status(404).json({ error: 'Approved participating team not found.' });
    return;
  }

  const myEval = db
    .prepare('SELECT * FROM evaluations WHERE team_id = ? AND judge_id = ?')
    .get(teamId, judgeId) as RawEvaluationRow | undefined;

  res.json({
    team: mapTeamRow(team),
    myEvaluation: myEval ? mapEvaluationRow(myEval) : null,
  });
});

app.post('/api/judge/evaluate/:teamId', requireAuth(['JUDGE']), (req: AuthenticatedRequest, res: Response) => {
  const judgeId = req.user!.uid as 'judge_1' | 'judge_2';
  const judgeLabel = req.user!.displayName as 'Judge 1' | 'Judge 2';
  const teamId = cleanText(req.params.teamId, 64);

  const team = db
    .prepare("SELECT * FROM teams WHERE team_id = ? AND registration_status = 'APPROVED'")
    .get(teamId) as RawTeamRow | undefined;
  if (!team) {
    res.status(404).json({ error: 'Approved participating team not found.' });
    return;
  }

  const existingEval = db
    .prepare('SELECT * FROM evaluations WHERE team_id = ? AND judge_id = ?')
    .get(teamId, judgeId) as RawEvaluationRow | undefined;

  if (existingEval && existingEval.status === 'SUBMITTED') {
    res.status(403).json({
      error: 'This evaluation has already been submitted and locked. Only the Event Administrator can reopen it.',
    });
    return;
  }

  const technicalDepth = Number(req.body.technicalDepth);
  const innovation = Number(req.body.innovation);
  const problemIdentification = Number(req.body.problemIdentification);
  const resultsDemonstration = Number(req.body.resultsDemonstration);
  const presentationQA = Number(req.body.presentationQA);
  const submit = Boolean(req.body.submit);

  const bounds: Array<[string, number, number]> = [
    ['Technical Depth & Implementation', technicalDepth, 25],
    ['Innovation & Creativity', innovation, 20],
    ['Problem Identification & Practical Application', problemIdentification, 20],
    ['Results & Demonstration', resultsDemonstration, 20],
    ['Presentation & Q&A Performance', presentationQA, 15],
  ];

  for (const [label, val, max] of bounds) {
    if (!Number.isFinite(val) || val < 0 || val > max) {
      res.status(400).json({ error: `${label} must be between 0 and ${max}.` });
      return;
    }
  }

  const totalScore =
    Math.round((technicalDepth + innovation + problemIdentification + resultsDemonstration + presentationQA) * 100) /
    100;
  const feedback = cleanText(req.body.feedback, 2000);
  const rawCriteriaFb = req.body.criteriaFeedback && typeof req.body.criteriaFeedback === 'object' ? req.body.criteriaFeedback : {};
  const criteriaFeedback = {
    technicalDepth: cleanText(rawCriteriaFb.technicalDepth, 500),
    innovation: cleanText(rawCriteriaFb.innovation, 500),
    problemIdentification: cleanText(rawCriteriaFb.problemIdentification, 500),
    resultsDemonstration: cleanText(rawCriteriaFb.resultsDemonstration, 500),
    presentationQA: cleanText(rawCriteriaFb.presentationQA, 500),
  };

  const status = submit ? 'SUBMITTED' : 'DRAFT';
  const now = new Date().toISOString();
  const submittedAt = submit ? now : null;
  const evaluationId = `${teamId}__${judgeId}`;

  db.prepare(`
    INSERT INTO evaluations (
      evaluation_id, team_id, judge_id, judge_label,
      technical_depth, innovation, problem_identification, results_demonstration, presentation_qa,
      total_score, feedback, criteria_feedback, status, created_at, submitted_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(team_id, judge_id) DO UPDATE SET
      technical_depth = excluded.technical_depth,
      innovation = excluded.innovation,
      problem_identification = excluded.problem_identification,
      results_demonstration = excluded.results_demonstration,
      presentation_qa = excluded.presentation_qa,
      total_score = excluded.total_score,
      feedback = excluded.feedback,
      criteria_feedback = excluded.criteria_feedback,
      status = excluded.status,
      submitted_at = excluded.submitted_at,
      updated_at = excluded.updated_at
  `).run(
    evaluationId,
    teamId,
    judgeId,
    judgeLabel,
    technicalDepth,
    innovation,
    problemIdentification,
    resultsDemonstration,
    presentationQA,
    totalScore,
    feedback,
    JSON.stringify(criteriaFeedback),
    status,
    existingEval?.created_at || now,
    submittedAt,
    now
  );

  if (submit) {
    recordAuditLog({
      action: 'EVALUATION_SUBMITTED',
      actorId: judgeId,
      actorLabel: judgeLabel,
      targetType: 'EVALUATION',
      targetId: evaluationId,
      description: `${judgeLabel} submitted evaluation for team "${team.team_name}" (${teamId}) with total score ${totalScore}/100.`,
    });
  }

  const saved = db
    .prepare('SELECT * FROM evaluations WHERE evaluation_id = ?')
    .get(evaluationId) as RawEvaluationRow;

  res.json({ evaluation: mapEvaluationRow(saved) });
});

app.get('/api/judge/evaluations', requireAuth(['JUDGE']), (req: AuthenticatedRequest, res: Response) => {
  const judgeId = req.user!.uid as 'judge_1' | 'judge_2';
  const evalRows = db
    .prepare(
      `SELECT e.*, t.team_name, t.college_name, t.department, t.project_title
       FROM evaluations e
       JOIN teams t ON t.team_id = e.team_id
       WHERE e.judge_id = ? AND t.registration_status = 'APPROVED'
       ORDER BY e.updated_at DESC`
    )
    .all(judgeId) as Array<
    RawEvaluationRow & {
      team_name: string;
      college_name: string;
      department: string;
      project_title: string;
    }
  >;

  res.json({
    evaluations: evalRows.map((row) => ({
      ...mapEvaluationRow(row),
      teamName: row.team_name,
      collegeName: row.college_name,
      department: row.department,
      projectTitle: row.project_title,
    })),
  });
});

// Handle multer errors cleanly
app.use((err: unknown, _req: Request, res: Response, next: express.NextFunction) => {
  if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      res.status(400).json({ error: 'Uploaded file exceeds maximum allowed upload limit.' });
      return;
    }
    res.status(400).json({ error: err.message });
    return;
  }
  next(err);
});

// ---------------------------------------------------------------------------
// VITE DEV MIDDLEWARE OR PRODUCTION STATIC DIST
// ---------------------------------------------------------------------------

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('/{*splat}', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`DATA NOVA server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
