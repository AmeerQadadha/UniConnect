import Joi from "joi";
import { REGISTERABLE_USER_ROLE_VALUES } from "../constants/roles.js";

export const sendSignupOtpBody = Joi.object({
  email: Joi.string().email().required(),
}).required();

export const verifySignupOtpBody = Joi.object({
  email: Joi.string().email().required(),
  code: Joi.string().trim().pattern(/^\d{6}$/).required().messages({
    "string.pattern.base": "Enter the 6-digit code from your email.",
  }),
}).required();

export const registerBody = Joi.object({
  email: Joi.string().email().required(),
  emailVerificationToken: Joi.string().trim().min(20).required(),
  password: Joi.string().min(8).max(128).required(),
  displayName: Joi.string().max(200).allow(null, ""),
  role: Joi.string()
    .valid(...REGISTERABLE_USER_ROLE_VALUES)
    .required(),
  universityId: Joi.string().uuid().when("role", {
    is: Joi.valid("STUDENT", "UNIVERSITY_COORDINATOR", "INTERNSHIP_COORDINATOR"),
    then: Joi.required(),
    otherwise: Joi.optional().allow(null),
  }),
  studentUniversityId: Joi.when("role", {
    is: "STUDENT",
    then: Joi.string().trim().min(1).max(80).required(),
    otherwise: Joi.string().trim().max(80).allow(null, "").optional(),
  }),
  department: Joi.string().max(200).allow(null, ""),
  companyName: Joi.string().max(300).when("role", {
    is: "COMPANY",
    then: Joi.required(),
    otherwise: Joi.optional(),
  }),
  description: Joi.string().allow(null, ""),
  industry: Joi.string().max(200).allow(null, ""),
  location: Joi.string().trim().max(500).when("role", {
    is: "COMPANY",
    then: Joi.required(),
    otherwise: Joi.optional().allow(null, ""),
  }),
  website: Joi.string().uri().allow(null, ""),
  roleInCompany: Joi.string().max(100).optional(),
  program: Joi.string().max(200).allow(null, ""),
  graduationYear: Joi.number().integer().min(1900).max(2100).allow(null),
}).required();

export const loginBody = Joi.object({
  email: Joi.string().email().required(),
  password: Joi.string().required(),
}).required();

export const forgotPasswordBody = Joi.object({
  email: Joi.string().email().required(),
}).required();

export const resetPasswordBody = Joi.object({
  email: Joi.string().email().required(),
  code: Joi.string().trim().pattern(/^\d{6}$/).required().messages({
    "string.pattern.base": "Enter the 6-digit reset code.",
  }),
  newPassword: Joi.string().min(8).max(128).required(),
}).required();

export const changePasswordBody = Joi.object({
  currentPassword: Joi.string().optional(),
  newPassword: Joi.string().min(8).max(128).required(),
  confirmPassword: Joi.string().valid(Joi.ref("newPassword")).required().messages({
    "any.only": "Passwords do not match",
  }),
}).required();

export const completeStudentOnboardingBody = Joi.object({
  displayName: Joi.string().trim().min(1).max(200).required(),
  program: Joi.string().trim().min(1).max(200).required(),
  graduationYear: Joi.number().integer().min(1900).max(2100).allow(null),
  studyYear: Joi.number().integer().min(1).max(10).allow(null),
  preferredLocation: Joi.string().trim().max(500).allow(null, ""),
  careerInterestsKeywords: Joi.string().trim().max(2000).allow(null, ""),
  internshipTypePreference: Joi.string().valid("ONSITE", "ONLINE", "MIXED", "ANY").allow(null),
}).required();

export const browseCompaniesQuery = Joi.object({
  q: Joi.string().trim().max(200).allow("").default(""),
  limit: Joi.number().integer().min(1).max(200).default(100),
}).required();

export const internshipIdParams = Joi.object({
  id: Joi.string().uuid().required(),
}).required();

export const studentIdParams = Joi.object({
  studentId: Joi.string().uuid().required(),
}).required();

export const companyIdParams = Joi.object({
  companyId: Joi.string().uuid().required(),
}).required();

export const userIdParams = Joi.object({
  userId: Joi.string().uuid().required(),
}).required();

export const listInternshipsQuery = Joi.object({
  status: Joi.string().valid("open", "draft", "closed", "cancelled", "all").default("open"),
  limit: Joi.number().integer().min(1).max(100).default(20),
  offset: Joi.number().integer().min(0).default(0),
}).required();

export const createInternshipBody = Joi.object({
  title: Joi.string().max(500).required(),
  description: Joi.string().allow(null, ""),
  requirements: Joi.string().allow(null, ""),
  location: Joi.string().max(500).allow(null, ""),
  internshipType: Joi.string().valid("ONSITE", "ONLINE", "MIXED").default("ONSITE"),
  startDate: Joi.date().iso().allow(null),
  endDate: Joi.date().iso().allow(null),
  applicationDeadline: Joi.date().iso().allow(null),
  universityId: Joi.string().uuid().allow(null),
  status: Joi.string().valid("draft", "open", "closed", "cancelled").default("draft"),
}).required();

export const patchInternshipBody = Joi.object({
  title: Joi.string().max(500),
  description: Joi.string().allow(null, ""),
  requirements: Joi.string().allow(null, ""),
  location: Joi.string().max(500).allow(null, ""),
  internshipType: Joi.string().valid("ONSITE", "ONLINE", "MIXED"),
  startDate: Joi.date().iso().allow(null),
  endDate: Joi.date().iso().allow(null),
  applicationDeadline: Joi.date().iso().allow(null),
  universityId: Joi.string().uuid().allow(null),
  status: Joi.string().valid("draft", "open", "closed", "cancelled"),
})
  .min(1)
  .required();

export const patchStudentBody = Joi.object({
  universityId: Joi.string().uuid().allow(null),
  studentUniversityId: Joi.string().trim().min(1).max(80).optional(),
  program: Joi.string().max(200).allow(null, ""),
  graduationYear: Joi.number().integer().min(1900).max(2100).allow(null),
  displayName: Joi.string().trim().max(200).allow(null, ""),
  gpa: Joi.number().min(0).max(4).allow(null),
  studyYear: Joi.number().integer().min(1).max(10).allow(null),
  image: Joi.string().max(2_621_440).allow(null, ""),
  preferredLocation: Joi.string().trim().max(500).allow(null, ""),
  internshipTypePreference: Joi.string().valid("ONSITE", "ONLINE", "MIXED", "ANY"),
  careerInterestsKeywords: Joi.string().trim().max(2000).allow(null, ""),
})
  .min(1)
  .required();

export const patchCompanyBody = Joi.object({
  name: Joi.string().max(300),
  description: Joi.string().allow(null, ""),
  industry: Joi.string().max(200).allow(null, ""),
  location: Joi.string().trim().max(500).allow(null, ""),
  website: Joi.string().uri().allow(null, ""),
  image: Joi.string().max(2_621_440).allow(null, ""),
})
  .min(1)
  .required();

export const patchCoordinatorProfileBody = Joi.object({
  displayName: Joi.string().trim().max(200).allow(null, ""),
  profileImage: Joi.string().max(2_621_440).allow(null, ""),
}).min(1).required();

export const createCvBody = Joi.object({
  fileName: Joi.string().max(500).allow(null, ""),
  mimeType: Joi.string().max(200).allow(null, ""),
  fileSizeBytes: Joi.number().integer().min(0).allow(null),
  storageKey: Joi.string().max(2000).optional(),
  isPrimary: Joi.boolean().default(false),
}).required();

export const createApplicationBody = Joi.object({
  internshipId: Joi.string().uuid().required(),
  cvFileId: Joi.string().uuid().required(),
  coverLetter: Joi.string().trim().min(1).max(8000).required(),
  availability: Joi.string().trim().max(200).allow(null, "").optional(),
}).required();

export const applicationIdParams = Joi.object({
  id: Joi.string().uuid().required(),
}).required();

export const cvFileIdParams = Joi.object({
  id: Joi.string().uuid().required(),
}).required();

export const patchCvFileBody = Joi.object({
  isPrimary: Joi.boolean().valid(true).required(),
}).required();

export const patchApplicationStatusBody = Joi.object({
  status: Joi.string()
    .valid("PENDING", "INTERVIEW_SCHEDULED", "ACCEPTED", "REJECTED", "WITHDRAWN")
    .required(),
  message: Joi.string().trim().max(2000).allow(null, "").optional(),
}).required();

export const patchApplicationMessageBody = Joi.object({
  message: Joi.string().trim().min(1).max(2000).required(),
}).required();

export const rejectCoordinatorRequestBody = Joi.object({
  reason: Joi.string().trim().max(2000).allow(null, "").optional(),
}).required();

export const lockUserBody = Joi.object({
  reason: Joi.string().trim().max(2000).allow(null, "").optional(),
}).required();

export const placementIdParams = Joi.object({
  placementId: Joi.string().uuid().required(),
}).required();

export const patchProgressNotesBody = Joi.object({
  progressNotes: Joi.string().trim().max(8000).allow(null, "").required(),
}).required();

export const closeAssignmentSubmissionsBody = Joi.object({
  assignmentIds: Joi.array().items(Joi.string().uuid()).min(1).required(),
}).required();

export const updateAssignmentsBody = Joi.object({
  assignmentIds: Joi.array().items(Joi.string().uuid()).min(1).required(),
  title: Joi.string().trim().min(1).max(500).required(),
  details: Joi.string().trim().max(8000).allow(null, "").optional(),
  dueDate: Joi.string().isoDate().allow(null, "").optional(),
}).required();

export const setPlacementUniMarkBody = Joi.object({
  mark: Joi.number().min(0).max(100).required(),
  notes: Joi.string().trim().max(2000).allow(null, "").optional(),
}).required();

export const progressReportNumberParams = Joi.object({
  reportNumber: Joi.string().valid("1", "2", "3").required(),
}).required();

export const progressReportPlacementParams = Joi.object({
  placementId: Joi.string().uuid().required(),
  reportNumber: Joi.string().valid("1", "2", "3").required(),
}).required();

export const setProgressReportBody = Joi.object({
  submitted: Joi.boolean().required(),
}).required();

export const listMailQuery = Joi.object({
  folder: Joi.string().valid("inbox", "sent", "starred", "trash").default("inbox"),
}).required();

export const messageIdParams = Joi.object({
  messageId: Joi.string().uuid().required(),
}).required();

export const sendMailBody = Joi.object({
  recipientUserId: Joi.string().uuid().required(),
  subject: Joi.string().trim().min(1).max(500).required(),
  body: Joi.string().trim().min(1).max(20000).required(),
}).required();

export const supportRequestBody = Joi.object({
  subject: Joi.string().trim().min(1).max(200).required(),
  message: Joi.string().trim().min(10).max(5000).required(),
}).required();

export const listNotificationsQuery = Joi.object({
  limit: Joi.number().integer().min(1).max(100).default(50),
}).required();

export const notificationIdParams = Joi.object({
  notificationId: Joi.string().uuid().required(),
}).required();

