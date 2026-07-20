import { query } from "../config/db.js";
import { APPLICATION_STATUS } from "../constants/roles.js";
import { createNotifications, safeNotify } from "./notificationService.js";

async function getCompanyUserIds(companyId) {
  const { rows } = await query("SELECT user_id FROM company_users WHERE company_id = $1", [companyId]);
  return rows.map((r) => r.user_id);
}

async function getAdminUserIds() {
  const { rows } = await query("SELECT id FROM users WHERE role = 'ADMIN'");
  return rows.map((r) => r.id);
}

async function getUniCoordinatorUserIds(universityId) {
  if (!universityId) return [];
  const { rows } = await query(
    `SELECT u.id FROM users u
      JOIN uni_coordinators uc ON uc.user_id = u.id
     WHERE u.role = 'UNIVERSITY_COORDINATOR' AND uc.university_id = $1`,
    [universityId]
  );
  return rows.map((r) => r.id);
}

async function getInternCoordinatorUserIds(companyId) {
  if (!companyId) return [];
  const { rows } = await query(
    `SELECT u.id FROM users u
      JOIN uni_coordinators uc ON uc.user_id = u.id
     WHERE u.role = 'INTERNSHIP_COORDINATOR' AND uc.company_id = $1`,
    [companyId]
  );
  return rows.map((r) => r.id);
}

async function getApplicationContext(applicationId) {
  const { rows } = await query(
    `SELECT a.id, a.student_id, a.status, a.internship_id,
            i.title AS internship_title, i.company_id, i.university_id,
            s.user_id AS student_user_id,
            u.display_name AS student_name,
            c.name AS company_name
       FROM applications a
       JOIN internships i ON i.id = a.internship_id
       JOIN students s ON s.id = a.student_id
       JOIN users u ON u.id = s.user_id
       JOIN companies c ON c.id = i.company_id
      WHERE a.id = $1`,
    [applicationId]
  );
  return rows[0] ?? null;
}

async function getPlacementContext(placementId) {
  const { rows } = await query(
    `SELECT ip.id, ip.status, a.student_id, s.user_id AS student_user_id,
            u.display_name AS student_name,
            i.title AS internship_title, i.company_id, i.university_id,
            c.name AS company_name
       FROM internship_placements ip
       JOIN applications a ON a.id = ip.application_id
       JOIN students s ON s.id = a.student_id
       JOIN users u ON u.id = s.user_id
       JOIN internships i ON i.id = a.internship_id
       JOIN companies c ON c.id = i.company_id
      WHERE ip.id = $1`,
    [placementId]
  );
  return rows[0] ?? null;
}

async function getStudentUserIdsForPlacementIds(placementIds) {
  if (!placementIds.length) return [];
  const { rows } = await query(
    `SELECT DISTINCT s.user_id
       FROM internship_placements ip
       JOIN applications a ON a.id = ip.application_id
       JOIN students s ON s.id = a.student_id
      WHERE ip.id = ANY($1::uuid[])`,
    [placementIds]
  );
  return rows.map((r) => r.user_id);
}

const STATUS_LABELS = {
  [APPLICATION_STATUS.PENDING]: "Pending",
  [APPLICATION_STATUS.INTERVIEW_SCHEDULED]: "Interview scheduled",
  [APPLICATION_STATUS.ACCEPTED]: "Accepted",
  [APPLICATION_STATUS.REJECTED]: "Rejected",
  [APPLICATION_STATUS.WITHDRAWN]: "Withdrawn",
};

/**
 * @param {string} applicationId
 */
export function notifyApplicationSubmitted(applicationId) {
  return safeNotify(async () => {
    const ctx = await getApplicationContext(applicationId);
    if (!ctx) return;
    const companyUsers = await getCompanyUserIds(ctx.company_id);
    await createNotifications(companyUsers, {
      title: "New application received",
      body: `${ctx.student_name || "A student"} applied for ${ctx.internship_title}.`,
      payload: {
        type: "APPLICATION_SUBMITTED",
        applicationId: ctx.id,
        link: `/company/applications/${ctx.id}`,
      },
    });
  });
}

/**
 * @param {string} applicationId
 * @param {string} newStatus
 * @param {string} [previousStatus]
 */
export function notifyApplicationStatusChanged(applicationId, newStatus, previousStatus) {
  return safeNotify(async () => {
    const ctx = await getApplicationContext(applicationId);
    if (!ctx) return;

    const label = STATUS_LABELS[newStatus] || newStatus;

    if (newStatus === APPLICATION_STATUS.WITHDRAWN) {
      const companyUsers = await getCompanyUserIds(ctx.company_id);
      await createNotifications(companyUsers, {
        title: "Application withdrawn",
        body: `${ctx.student_name || "A student"} withdrew their application for ${ctx.internship_title}.`,
        payload: {
          type: "APPLICATION_WITHDRAWN",
          applicationId: ctx.id,
          status: newStatus,
          link: `/company/applications/${ctx.id}`,
        },
      });
      return;
    }

    const studentLink =
      newStatus === APPLICATION_STATUS.INTERVIEW_SCHEDULED
        ? `/student/interviews/${ctx.id}`
        : `/student/applications/${ctx.id}`;

    await createNotifications([ctx.student_user_id], {
      title: `Application ${label.toLowerCase()}`,
      body: `Your application for ${ctx.internship_title} at ${ctx.company_name} is now ${label.toLowerCase()}.`,
      payload: {
        type: "APPLICATION_STATUS_CHANGED",
        applicationId: ctx.id,
        status: newStatus,
        previousStatus: previousStatus ?? null,
        link: studentLink,
      },
    });

    if (newStatus === APPLICATION_STATUS.ACCEPTED) {
      const placement = await query(
        `SELECT ip.id FROM internship_placements ip WHERE ip.application_id = $1`,
        [applicationId]
      );
      const placementId = placement.rows[0]?.id;
      const internCoords = await getInternCoordinatorUserIds(ctx.company_id);
      const uniCoords = await getUniCoordinatorUserIds(ctx.university_id);
      const others = [...internCoords, ...uniCoords];

      await createNotifications(others, {
        title: "Internship placement started",
        body: `${ctx.student_name || "A student"} was accepted for ${ctx.internship_title} at ${ctx.company_name}.`,
        payload: {
          type: "PLACEMENT_CREATED",
          applicationId: ctx.id,
          placementId: placementId ?? null,
          link: placementId ? `/intern-coordinator/status` : null,
        },
      });

      await createNotifications([ctx.student_user_id], {
        title: "Internship placement active",
        body: `Congratulations! Your internship at ${ctx.company_name} for ${ctx.internship_title} has started.`,
        payload: {
          type: "PLACEMENT_CREATED",
          applicationId: ctx.id,
          placementId: placementId ?? null,
          link: `/student/current-intern`,
        },
      });
    }
  });
}

/**
 * @param {string} applicationId
 */
export function notifyInterviewDetailsUpdated(applicationId) {
  return safeNotify(async () => {
    const ctx = await getApplicationContext(applicationId);
    if (!ctx) return;

    await createNotifications([ctx.student_user_id], {
      title: "Interview details updated",
      body: `${ctx.company_name} shared updated interview details for ${ctx.internship_title}.`,
      payload: {
        type: "INTERVIEW_DETAILS_UPDATED",
        applicationId: ctx.id,
        link: `/student/interviews/${ctx.id}`,
      },
    });
  });
}

/**
 * @param {string} placementId
 */
export function notifyPlacementCompleted(placementId) {
  return safeNotify(async () => {
    const ctx = await getPlacementContext(placementId);
    if (!ctx) return;
    const uniCoords = await getUniCoordinatorUserIds(ctx.university_id);
    await createNotifications([ctx.student_user_id], {
      title: "Internship completed",
      body: `Your internship for ${ctx.internship_title} at ${ctx.company_name} has been marked completed.`,
      payload: {
        type: "PLACEMENT_COMPLETED",
        placementId: ctx.id,
        link: `/student/current-intern`,
      },
    });
    if (uniCoords.length) {
      await createNotifications(uniCoords, {
        title: "Internship completed",
        body: `${ctx.student_name || "A student"} completed ${ctx.internship_title} at ${ctx.company_name}.`,
        payload: {
          type: "PLACEMENT_COMPLETED",
          placementId: ctx.id,
          link: `/uni-coordinator/status`,
        },
      });
    }
  });
}

/**
 * @param {string} placementId
 * @param {number} mark
 */
export function notifyPlacementMarkSet(placementId, mark) {
  return safeNotify(async () => {
    const ctx = await getPlacementContext(placementId);
    if (!ctx) return;
    await createNotifications([ctx.student_user_id], {
      title: "Internship mark published",
      body: `Your university mark for ${ctx.internship_title} at ${ctx.company_name} is ${mark}.`,
      payload: {
        type: "PLACEMENT_MARK_SET",
        placementId: ctx.id,
        mark,
        link: `/student/current-intern`,
      },
    });
  });
}

/**
 * @param {string} placementId
 */
export function notifyProgressNotesUpdated(placementId) {
  return safeNotify(async () => {
    const ctx = await getPlacementContext(placementId);
    if (!ctx) return;
    await createNotifications([ctx.student_user_id], {
      title: "Progress notes updated",
      body: `New progress notes were added for your internship at ${ctx.company_name}.`,
      payload: {
        type: "PLACEMENT_PROGRESS_NOTES",
        placementId: ctx.id,
        link: `/student/current-intern`,
      },
    });
  });
}

/**
 * @param {string} placementId
 * @param {string} title
 */
export function notifyAssignmentCreated(placementId, title) {
  return safeNotify(async () => {
    const ctx = await getPlacementContext(placementId);
    if (!ctx) return;
    await createNotifications([ctx.student_user_id], {
      title: "New assignment",
      body: `New assignment "${title}" for ${ctx.internship_title} at ${ctx.company_name}.`,
      payload: {
        type: "ASSIGNMENT_CREATED",
        placementId: ctx.id,
        link: `/student/current-intern`,
      },
    });
  });
}

/**
 * @param {string[]} placementIds
 * @param {string} title
 */
export function notifyAssignmentsCreatedBulk(placementIds, title) {
  return safeNotify(async () => {
    const userIds = await getStudentUserIdsForPlacementIds(placementIds);
    await createNotifications(userIds, {
      title: "New assignment",
      body: `New university-wide assignment "${title}" was posted for your internship.`,
      payload: {
        type: "ASSIGNMENT_CREATED",
        link: `/student/current-intern`,
      },
    });
  });
}

/**
 * @param {string} assignmentId
 * @param {string} studentId
 */
export function notifyAssignmentSubmitted(assignmentId, studentId) {
  return safeNotify(async () => {
    const { rows } = await query(
      `SELECT ia.title, ia.placement_id, ip.status,
              i.university_id, i.company_id,
              u.display_name AS student_name
         FROM internship_assignments ia
         JOIN internship_placements ip ON ip.id = ia.placement_id
         JOIN applications a ON a.id = ip.application_id
         JOIN internships i ON i.id = a.internship_id
         JOIN students s ON s.id = a.student_id
         JOIN users u ON u.id = s.user_id
        WHERE ia.id = $1 AND a.student_id = $2`,
      [assignmentId, studentId]
    );
    const row = rows[0];
    if (!row) return;
    const uniCoords = await getUniCoordinatorUserIds(row.university_id);
    const internCoords = await getInternCoordinatorUserIds(row.company_id);
    await createNotifications([...uniCoords, ...internCoords], {
      title: "Assignment submitted",
      body: `${row.student_name || "A student"} submitted "${row.title}".`,
      payload: {
        type: "ASSIGNMENT_SUBMITTED",
        assignmentId,
        placementId: row.placement_id,
        link: `/uni-coordinator/progress`,
      },
    });
  });
}

/**
 * @param {string[]} assignmentIds
 */
export function notifyAssignmentSubmissionsClosed(assignmentIds) {
  return safeNotify(async () => {
    const { rows } = await query(
      `SELECT DISTINCT ia.placement_id, ia.title
         FROM internship_assignments ia
        WHERE ia.id = ANY($1::uuid[])`,
      [assignmentIds]
    );
    const placementIds = rows.map((r) => r.placement_id);
    const userIds = await getStudentUserIdsForPlacementIds(placementIds);
    const titles = [...new Set(rows.map((r) => r.title))].join(", ");
    await createNotifications(userIds, {
      title: "Assignment submissions closed",
      body: `Submissions are now closed for: ${titles}.`,
      payload: {
        type: "ASSIGNMENT_SUBMISSIONS_CLOSED",
        assignmentIds,
        link: `/student/current-intern`,
      },
    });
  });
}

/**
 * @param {string} placementId
 * @param {string} status
 */
export function notifyAttendanceRecorded(placementId, status) {
  return safeNotify(async () => {
    const ctx = await getPlacementContext(placementId);
    if (!ctx) return;
    await createNotifications([ctx.student_user_id], {
      title: "Attendance recorded",
      body: `Your attendance for ${ctx.internship_title} was marked as ${status}.`,
      payload: {
        type: "ATTENDANCE_RECORDED",
        placementId: ctx.id,
        status,
        link: `/student/current-intern`,
      },
    });
  });
}

/**
 * @param {string[]} placementIds
 * @param {string} status
 */
export function notifyAttendanceRecordedBulk(placementIds, status) {
  return safeNotify(async () => {
    const userIds = await getStudentUserIdsForPlacementIds(placementIds);
    await createNotifications(userIds, {
      title: "Attendance recorded",
      body: `Your attendance was marked as ${status}.`,
      payload: {
        type: "ATTENDANCE_RECORDED",
        status,
        link: `/student/current-intern`,
      },
    });
  });
}

/**
 * @param {string} internshipId
 * @param {string} title
 * @param {string} companyId
 * @param {string} status
 */
export function notifyInternshipCreated(internshipId, title, companyId, status) {
  return safeNotify(async () => {
    const { rows } = await query("SELECT name FROM companies WHERE id = $1", [companyId]);
    const companyName = rows[0]?.name || "A company";
    const admins = await getAdminUserIds();
    await createNotifications(admins, {
      title: "New internship posted",
      body: `${companyName} posted "${title}" (${status}).`,
      payload: {
        type: "INTERNSHIP_CREATED",
        internshipId,
        status,
        link: `/company/internships`,
      },
    });
  });
}

/**
 * @param {string} internshipId
 * @param {string} previousStatus
 * @param {string} newStatus
 */
export function notifyInternshipStatusChanged(internshipId, previousStatus, newStatus) {
  return safeNotify(async () => {
    const { rows } = await query(
      `SELECT i.title, i.company_id, c.name AS company_name
         FROM internships i
         JOIN companies c ON c.id = i.company_id
        WHERE i.id = $1`,
      [internshipId]
    );
    const row = rows[0];
    if (!row) return;

    if (["closed", "cancelled"].includes(newStatus)) {
      const { rows: applicants } = await query(
        `SELECT DISTINCT s.user_id
           FROM applications a
           JOIN students s ON s.id = a.student_id
          WHERE a.internship_id = $1
            AND a.status IN ('PENDING', 'INTERVIEW_SCHEDULED')`,
        [internshipId]
      );
      await createNotifications(
        applicants.map((r) => r.user_id),
        {
          title: `Internship ${newStatus}`,
          body: `"${row.title}" at ${row.company_name} is now ${newStatus}.`,
          payload: {
            type: "INTERNSHIP_STATUS_CHANGED",
            internshipId,
            previousStatus,
            newStatus,
            link: `/student/applications`,
          },
        }
      );
    }

    const admins = await getAdminUserIds();
    await createNotifications(admins, {
      title: "Internship status updated",
      body: `"${row.title}" changed from ${previousStatus} to ${newStatus}.`,
      payload: {
        type: "INTERNSHIP_STATUS_CHANGED",
        internshipId,
        previousStatus,
        newStatus,
        link: `/company/internships`,
      },
    });
  });
}

/**
 * @param {string} internshipId
 */
export function notifyInternshipDeleted(internshipId) {
  return safeNotify(async () => {
    const { rows: applicants } = await query(
      `SELECT DISTINCT s.user_id, i.title, c.name AS company_name
         FROM applications a
         JOIN students s ON s.id = a.student_id
         JOIN internships i ON i.id = a.internship_id
         JOIN companies c ON c.id = i.company_id
        WHERE a.internship_id = $1
          AND a.status IN ('PENDING', 'INTERVIEW_SCHEDULED')`,
      [internshipId]
    );
    if (applicants.length === 0) return;
    const title = applicants[0].title;
    const companyName = applicants[0].company_name;
    await createNotifications(
      applicants.map((r) => r.user_id),
      {
        title: "Internship removed",
        body: `"${title}" at ${companyName} was removed.`,
        payload: {
          type: "INTERNSHIP_DELETED",
          internshipId,
          link: `/student/applications`,
        },
      }
    );
  });
}

/**
 * @param {string} userId
 * @param {string} role
 * @param {string} displayName
 */
export function notifyCoordinatorSignupPending(userId, role, displayName) {
  return safeNotify(async () => {
    const admins = await getAdminUserIds();
    const roleLabel =
      role === "UNIVERSITY_COORDINATOR"
        ? "University coordinator"
        : role === "INTERNSHIP_COORDINATOR"
          ? "Internship coordinator"
          : role === "COMPANY"
            ? "Company"
            : "User";
    await createNotifications(admins, {
      title: "Account approval needed",
      body: `${displayName || "A new user"} signed up as ${roleLabel}.`,
      payload: {
        type: "COORDINATOR_SIGNUP_PENDING",
        userId,
        role,
        link: `/admin/requests`,
      },
    });
  });
}

/**
 * @param {string} userId
 */
export function notifyCoordinatorApproved(userId) {
  return safeNotify(async () => {
    await createNotifications([userId], {
      title: "Account approved",
      body: "Your account has been approved. You can now access the platform.",
      payload: {
        type: "COORDINATOR_APPROVED",
        link: `/login`,
      },
    });
  });
}

/**
 * @param {string} userId
 * @param {string|null} reason
 */
export function notifyCoordinatorRejected(userId, reason) {
  return safeNotify(async () => {
    await createNotifications([userId], {
      title: "Account request rejected",
      body: reason ? `Your account request was rejected: ${reason}` : "Your account request was rejected.",
      payload: {
        type: "COORDINATOR_REJECTED",
        link: `/access-required`,
      },
    });
  });
}

/**
 * @param {string} userId
 * @param {string|null} reason
 */
export function notifyAccountLocked(userId, reason) {
  return safeNotify(async () => {
    await createNotifications([userId], {
      title: "Account locked",
      body: reason ? `Your account was locked: ${reason}` : "Your account was locked by an administrator.",
      payload: {
        type: "ACCOUNT_LOCKED",
        link: `/access-required`,
      },
    });
  });
}

/**
 * @param {string} userId
 */
export function notifyAccountUnlocked(userId) {
  return safeNotify(async () => {
    await createNotifications([userId], {
      title: "Account unlocked",
      body: "Your account has been unlocked. You can sign in again.",
      payload: {
        type: "ACCOUNT_UNLOCKED",
        link: `/login`,
      },
    });
  });
}

/**
 * @param {string} userId
 * @param {string} companyName
 */
export function notifyInternCoordinatorCreated(userId, companyName) {
  return safeNotify(async () => {
    await createNotifications([userId], {
      title: "Coordinator account created",
      body: `You were added as an internship coordinator for ${companyName}.`,
      payload: {
        type: "INTERN_COORDINATOR_CREATED",
        link: `/dashboard/intern-coordinator`,
      },
    });
  });
}

/**
 * @param {string} recipientUserId
 * @param {string} senderName
 * @param {string} subject
 * @param {string} messageId
 */
export function notifyInternalMailReceived(recipientUserId, senderName, subject, messageId) {
  return safeNotify(async () => {
    await createNotifications([recipientUserId], {
      title: "New email",
      body: `${senderName} sent you: ${subject}`,
      payload: {
        type: "INTERNAL_MAIL",
        messageId,
        link: `/mail`,
      },
    });
  });
}

async function getCoordinatorRecommendationContext(recommendationId) {
  const { rows } = await query(
    `SELECT r.id, r.status, r.company_id, r.student_id,
            c.name AS company_name,
            s.user_id AS student_user_id,
            u.display_name AS student_name
       FROM coordinator_company_recommendations r
       JOIN companies c ON c.id = r.company_id
       JOIN students s ON s.id = r.student_id
       JOIN users u ON u.id = s.user_id
      WHERE r.id = $1`,
    [recommendationId]
  );
  return rows[0] ?? null;
}

/**
 * @param {string} recommendationId
 */
export function notifyCoordinatorRecommendationCreated(recommendationId) {
  return safeNotify(async () => {
    const ctx = await getCoordinatorRecommendationContext(recommendationId);
    if (!ctx) return;

    const companyUsers = await getCompanyUserIds(ctx.company_id);
    await createNotifications(companyUsers, {
      title: "Coordinator recommendation",
      body: `${ctx.student_name || "A student"} was recommended to ${ctx.company_name} by a university coordinator.`,
      payload: {
        type: "COORDINATOR_RECOMMENDATION",
        recommendationId: ctx.id,
        link: `/company/applications`,
      },
    });

    await createNotifications([ctx.student_user_id], {
      title: "Company recommendation",
      body: `Your coordinator recommended you to ${ctx.company_name}.`,
      payload: {
        type: "COORDINATOR_RECOMMENDATION",
        recommendationId: ctx.id,
        link: `/student/applications`,
      },
    });
  });
}

/**
 * @param {string} recommendationId
 * @param {string} newStatus
 * @param {string} [previousStatus]
 */
export function notifyCoordinatorRecommendationStatusChanged(recommendationId, newStatus, previousStatus) {
  return safeNotify(async () => {
    const ctx = await getCoordinatorRecommendationContext(recommendationId);
    if (!ctx) return;

    const label = STATUS_LABELS[newStatus] || newStatus;

    const studentLink =
      newStatus === APPLICATION_STATUS.ACCEPTED
        ? `/student/current-intern`
        : `/student/applications`;

    await createNotifications([ctx.student_user_id], {
      title: `Recommendation ${label.toLowerCase()}`,
      body: `Your coordinator recommendation to ${ctx.company_name} is now ${label.toLowerCase()}.`,
      payload: {
        type: "COORDINATOR_RECOMMENDATION_STATUS",
        recommendationId: ctx.id,
        status: newStatus,
        previousStatus: previousStatus ?? null,
        link: studentLink,
      },
    });

    if (newStatus === APPLICATION_STATUS.ACCEPTED) {
      const placement = await query(
        `SELECT ip.id FROM internship_placements ip WHERE ip.recommendation_id = $1`,
        [recommendationId]
      );
      const placementId = placement.rows[0]?.id;
      await createNotifications([ctx.student_user_id], {
        title: "Internship placement active",
        body: `Congratulations! Your internship at ${ctx.company_name} has started.`,
        payload: {
          type: "PLACEMENT_CREATED",
          recommendationId: ctx.id,
          placementId: placementId ?? null,
          link: `/student/current-intern`,
        },
      });
    }
  });
}
