import multer from 'multer';

// Use memory storage for seamless cloud/serverless processing
const storage = multer.memoryStorage();

export const uploadDocument = multer({
  storage,
  limits: {
    fileSize: 25 * 1024 * 1024, // 25MB max
  },
  fileFilter: (_req, file, cb) => {
    const allowedMimes = [
      'application/pdf',
      'text/plain',
      'text/markdown',
      'text/csv',
      'application/json',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document', // docx
      'application/msword', // doc
    ];
    if (allowedMimes.includes(file.mimetype) || file.originalname.match(/\.(pdf|txt|md|csv|json|docx|doc)$/i)) {
      cb(null, true);
    } else {
      cb(new Error(`Unsupported file type: ${file.mimetype}. Allowed types: PDF, DOCX, TXT, MD, CSV, JSON.`));
    }
  },
});

export const uploadAudio = multer({
  storage,
  limits: {
    fileSize: 30 * 1024 * 1024, // 30MB max
  },
  fileFilter: (_req, file, cb) => {
    if (file.mimetype.startsWith('audio/') || file.originalname.match(/\.(mp3|wav|ogg|m4a|webm|flac|aac)$/i)) {
      cb(null, true);
    } else {
      cb(new Error(`Invalid audio file: ${file.mimetype}. Expected an audio format (mp3, wav, webm, ogg, etc.).`));
    }
  },
});

export const uploadAny = multer({
  storage,
  limits: {
    fileSize: 30 * 1024 * 1024,
  },
});
