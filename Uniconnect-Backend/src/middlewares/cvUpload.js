import multer from "multer";

export const cvUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const name = (file.originalname || "").toLowerCase();
    const mime = (file.mimetype || "").toLowerCase();
    const ok =
      /\.(pdf|doc|docx)$/i.test(name) ||
      mime === "application/pdf" ||
      mime === "application/msword" ||
      mime.includes("wordprocessingml") ||
      mime.includes("officedocument");
    if (ok) return cb(null, true);
    cb(new Error("Only PDF, DOC, or DOCX files are allowed"));
  },
});
