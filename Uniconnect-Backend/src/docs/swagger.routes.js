/**
 * @openapi
 * /health:
 *   get:
 *     tags: [Health]
 *     summary: Health check (app + database)
 *     security: []
 *     responses:
 *       200:
 *         description: OK
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 status: { type: string, example: ok }
 *                 database: { type: string, example: ok }
 *       503:
 *         description: Database unavailable
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 status: { type: string, example: degraded }
 *                 database: { type: string, example: error }
 *
 * /health/db:
 *   get:
 *     tags: [Health]
 *     summary: Database connectivity (SELECT NOW())
 *     security: []
 *     responses:
 *       200:
 *         description: OK
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 ok: { type: boolean, example: true }
 *                 now: { type: string, description: PostgreSQL server timestamp }
 *       503:
 *         description: Database error
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 ok: { type: boolean, example: false }
 *                 error: { type: string }
 *
 * /api/v1/auth/register:
 *   post:
 *     tags: [Auth]
 *     summary: Register a new user
 *     security: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [email, password, role]
 *             properties:
 *               email: { type: string, format: email }
 *               password: { type: string, minLength: 8 }
 *               displayName: { type: string }
 *               role:
 *                 type: string
 *                 enum: [STUDENT, COMPANY, UNIVERSITY_COORDINATOR, INTERNSHIP_COORDINATOR]
 *               universityId: { type: string, format: uuid, description: Required for STUDENT and coordinator roles }
 *               studentUniversityId: { type: string, minLength: 1, maxLength: 80, description: Required when role is STUDENT (campus student ID) }
 *               department: { type: string }
 *               companyName: { type: string, description: Required when role is COMPANY }
 *               program: { type: string }
 *               graduationYear: { type: integer }
 *     responses:
 *       201:
 *         description: Created
 *       400:
 *         description: Validation error
 *       404:
 *         description: University not found (coordinators)
 *       409:
 *         description: Conflict (e.g. email in use, or DUPLICATE_STUDENT_CAMPUS_ID)
 *
 * /api/v1/universities:
 *   get:
 *     tags: [Universities]
 *     summary: List universities (public)
 *     security: []
 *     responses:
 *       200:
 *         description: OK
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 data:
 *                   type: array
 *                   items:
 *                     type: object
 *                     properties:
 *                       id: { type: string, format: uuid }
 *                       name: { type: string }
 *                       country: { type: string, nullable: true }
 *                       city: { type: string, nullable: true }
 *                       createdAt: { type: string, format: date-time }
 *                       updatedAt: { type: string, format: date-time }
 *
 * /api/v1/coordinator/students:
 *   get:
 *     tags: [Coordinators]
 *     summary: List students for the coordinator's university
 *     security: []
 *     parameters:
 *       - $ref: '#/components/parameters/XUserId'
 *     responses:
 *       200:
 *         description: OK
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 data:
 *                   type: array
 *                   items:
 *                     type: object
 *       400:
 *         description: Missing X-User-Id or coordinator has no university
 *       403:
 *         description: Not a university or internship coordinator
 *
 * /api/v1/auth/login:
 *   post:
 *     tags: [Auth]
 *     summary: Login
 *     security: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [email, password]
 *             properties:
 *               email: { type: string, format: email }
 *               password: { type: string }
 *     responses:
 *       200:
 *         description: JWT + user
 *       401:
 *         description: Invalid credentials
 *
 * /api/v1/internships:
 *   get:
 *     tags: [Internships]
 *     summary: List internships
 *     security: []
 *     parameters:
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *           enum: [open, draft, closed, cancelled, all]
 *           default: open
 *       - in: query
 *         name: limit
 *         schema: { type: integer, default: 20, maximum: 100 }
 *       - in: query
 *         name: offset
 *         schema: { type: integer, default: 0 }
 *     responses:
 *       200:
 *         description: List
 *   post:
 *     tags: [Internships]
 *     summary: Create internship (company; X-User-Id must be a company user)
 *     security: []
 *     parameters:
 *       - $ref: '#/components/parameters/XUserId'
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [title]
 *             properties:
 *               title: { type: string }
 *               description: { type: string }
 *               requirements: { type: string }
 *               location: { type: string }
 *               internshipType: { type: string, enum: [ONSITE, ONLINE, MIXED] }
 *               startDate: { type: string, format: date }
 *               endDate: { type: string, format: date }
 *               applicationDeadline: { type: string, format: date }
 *               universityId: { type: string, format: uuid }
 *               status: { type: string, enum: [draft, open, closed, cancelled] }
 *     responses:
 *       201: { description: Created }
 *       400: { description: Missing X-User-Id or wrong role }
 *       403: { description: Not a company user }
 *
 * /api/v1/internships/{id}:
 *   get:
 *     tags: [Internships]
 *     summary: Get internship by id
 *     security: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string, format: uuid }
 *     responses:
 *       200: { description: OK }
 *       404: { description: Not found }
 *   patch:
 *     tags: [Internships]
 *     summary: Update internship (owner company; X-User-Id must match owner)
 *     security: []
 *     parameters:
 *       - $ref: '#/components/parameters/XUserId'
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string, format: uuid }
 *     requestBody:
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *     responses:
 *       200: { description: OK }
 *       404: { description: Not found }
 *   delete:
 *     tags: [Internships]
 *     summary: Delete internship
 *     security: []
 *     parameters:
 *       - $ref: '#/components/parameters/XUserId'
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string, format: uuid }
 *     responses:
 *       204: { description: No content }
 *
 * /api/v1/students/me:
 *   get:
 *     tags: [Students]
 *     summary: Current student profile
 *     security: []
 *     parameters:
 *       - $ref: '#/components/parameters/XUserId'
 *     responses:
 *       200:
 *         description: OK
 *       403:
 *         description: Not a student user
 *   patch:
 *     tags: [Students]
 *     summary: Update student profile
 *     security: []
 *     parameters:
 *       - $ref: '#/components/parameters/XUserId'
 *     requestBody:
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               universityId: { type: string, format: uuid, nullable: true }
 *               studentUniversityId: { type: string, minLength: 1, maxLength: 80 }
 *               program: { type: string }
 *               graduationYear: { type: integer }
 *               displayName: { type: string, maxLength: 200 }
 *               gpa: { type: number, minimum: 0, maximum: 4, nullable: true }
 *               studyYear: { type: integer, minimum: 1, maximum: 10, nullable: true }
 *               image: { type: string, description: Profile photo URL or data URL, nullable: true }
 *               preferredLocation: { type: string, maxLength: 500, nullable: true, description: City/region for matching listings }
 *               internshipTypePreference: { type: string, enum: [ONSITE, ONLINE, MIXED, ANY], description: ANY defers to CV analysis for scoring; other values filter recommendations }
 *               careerInterestsKeywords: { type: string, maxLength: 2000, nullable: true, description: Comma-separated topics (e.g. backend, security) }
 *     responses:
 *       200:
 *         description: OK
 *       400:
 *         description: Validation error
 *
 * /api/v1/students/internships/recommendations:
 *   get:
 *     tags: [Students]
 *     summary: Hybrid match scores (rules + optional OpenAI rerank); uses primary (or latest) CV
 *     security: []
 *     parameters:
 *       - $ref: '#/components/parameters/XUserId'
 *     responses:
 *       200:
 *         description: OK
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 cvFileId: { type: string, format: uuid, nullable: true }
 *                 analysisPending: { type: boolean }
 *                 rankingMethod: { type: string, enum: [rules, openai], description: openai when OpenAI rerank succeeded; rules otherwise }
 *                 data:
 *                   description: Typically up to OPENAI_RECOMMENDATION_TOP_K (default 5) when rankingMethod is openai; longer rule-only list when rules
 *                   type: array
 *                   items:
 *                     type: object
 *                     properties:
 *                       internshipId: { type: string, format: uuid }
 *                       score: { type: integer, minimum: 0, maximum: 100 }
 *                       skillOverlap: { type: integer }
 *                       internshipTypeMatch: { type: boolean }
 *                       matchedSkills:
 *                         type: array
 *                         items: { type: string }
 *
 * /api/v1/students/cv:
 *   get:
 *     tags: [Students]
 *     summary: List CV file records for the signed-in student
 *     security: []
 *     parameters:
 *       - $ref: '#/components/parameters/XUserId'
 *     responses:
 *       200:
 *         description: OK
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 data:
 *                   type: array
 *                   items:
 *                     type: object
 *                     properties:
 *                       id: { type: string, format: uuid }
 *                       fileName: { type: string, nullable: true }
 *                       mimeType: { type: string, nullable: true }
 *                       isPrimary: { type: boolean }
 *                       uploadedAt: { type: string, format: date-time }
 *   post:
 *     tags: [Students]
 *     summary: Register a CV file record
 *     security: []
 *     parameters:
 *       - $ref: '#/components/parameters/XUserId'
 *     requestBody:
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               fileName: { type: string }
 *               mimeType: { type: string }
 *               fileSizeBytes: { type: integer }
 *               storageKey: { type: string }
 *               isPrimary: { type: boolean }
 *     responses:
 *       201: { description: Created }
 *
 * /api/v1/students/cv/file:
 *   post:
 *     tags: [Students]
 *     summary: Upload CV (multipart) — stores file on disk and sets storageKey to a preview URL
 *     security: []
 *     parameters:
 *       - $ref: '#/components/parameters/XUserId'
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             required: [file]
 *             properties:
 *               file: { type: string, format: binary }
 *               isPrimary: { type: string, description: 'true or false', default: "true" }
 *     responses:
 *       201: { description: Created }
 *
 * /api/v1/students/cv/{id}/analyze:
 *   post:
 *     tags: [Students]
 *     summary: Re-run CV extraction + AI analysis (updates analysis_json and cv_file_skills)
 *     security: []
 *     parameters:
 *       - $ref: '#/components/parameters/XUserId'
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string, format: uuid }
 *     responses:
 *       200: { description: Updated CV row }
 *       404: { description: CV not found }
 *
 * /api/v1/students/cv/{id}/file:
 *   get:
 *     tags: [Students]
 *     summary: Stream CV file for download / iframe preview (owner only)
 *     security: []
 *     parameters:
 *       - $ref: '#/components/parameters/XUserId'
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string, format: uuid }
 *     responses:
 *       200: { description: File stream }
 *       404: { description: Not found or file missing on disk }
 *
 * /api/v1/students/cv/{id}:
 *   patch:
 *     tags: [Students]
 *     summary: Set this CV as the student's primary document
 *     security: []
 *     parameters:
 *       - $ref: '#/components/parameters/XUserId'
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string, format: uuid }
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [isPrimary]
 *             properties:
 *               isPrimary: { type: boolean, enum: [true] }
 *     responses:
 *       200: { description: Updated CV row }
 *   delete:
 *     tags: [Students]
 *     summary: Delete a CV file record (not allowed if used by an application)
 *     security: []
 *     parameters:
 *       - $ref: '#/components/parameters/XUserId'
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string, format: uuid }
 *     responses:
 *       204: { description: No content }
 *       409: { description: CV linked to an application }
 *
 * /api/v1/companies/me:
 *   get:
 *     tags: [Companies]
 *     summary: Current company
 *     security: []
 *     parameters:
 *       - $ref: '#/components/parameters/XUserId'
 *     responses:
 *       200:
 *         description: OK
 *       403:
 *         description: Not a company user
 *   patch:
 *     tags: [Companies]
 *     summary: Update company
 *     security: []
 *     parameters:
 *       - $ref: '#/components/parameters/XUserId'
 *     requestBody:
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               name: { type: string }
 *               description: { type: string }
 *               industry: { type: string }
 *               website: { type: string, format: uri }
 *     responses:
 *       200:
 *         description: OK
 *       400:
 *         description: Validation error
 *
 * /api/v1/applications:
 *   post:
 *     tags: [Applications]
 *     summary: Apply to an internship (X-User-Id = student user)
 *     security: []
 *     parameters:
 *       - $ref: '#/components/parameters/XUserId'
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [internshipId, cvFileId, coverLetter]
 *             properties:
 *               internshipId: { type: string, format: uuid }
 *               cvFileId: { type: string, format: uuid }
 *               coverLetter: { type: string, minLength: 1, maxLength: 8000 }
 *               availability: { type: string, maxLength: 200 }
 *     responses:
 *       201: { description: Created }
 *       409: { description: Already applied }
 *
 * /api/v1/applications/my:
 *   get:
 *     tags: [Applications]
 *     summary: My applications
 *     security: []
 *     parameters:
 *       - $ref: '#/components/parameters/XUserId'
 *
 * /api/v1/applications/{id}/status:
 *   patch:
 *     tags: [Applications]
 *     summary: Update application status (X-User-Id = student or company user for that internship)
 *     security: []
 *     parameters:
 *       - $ref: '#/components/parameters/XUserId'
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string, format: uuid }
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [status]
 *             properties:
 *               status:
 *                 type: string
 *                 enum: [PENDING, INTERVIEW_SCHEDULED, ACCEPTED, REJECTED, WITHDRAWN]
 *     responses:
 *       200: { description: OK }
 *       400: { description: Invalid transition }
 */
export const __swagger = true;
