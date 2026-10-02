import multer from 'multer';

// Use memory storage for seamless cloud/serverless execution
const storage = multer.memoryStorage();

// Strict 4MB limit to align with serverless request body constraints and route large files to direct storage
const MAX_FILE_SIZE = 4 * 1024 * 1024;

const ALLOWED_DOC_MIMES = [
  'application/pdf',
  'text/plain',
  'text/markdown',
  'text/csv',
  'application/json',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document', // docx
  'application/msword', // doc
];

const ALLOWED_AUDIO_MIMES = [
  'audio/webm',
  'audio/wav',
  'audio/x-wav',
  'audio/wave',
  'audio/mp3',
  'audio/mpeg',
  'audio/ogg',
  'audio/opus',
  'audio/m4a',
  'audio/x-m4a',
  'audio/mp4',
  'audio/aac',
  'audio/flac',
];

export const uploadDocument = multer({
  storage,
  limits: {
    fileSize: MAX_FILE_SIZE,
  },
  fileFilter: (_req, file, cb) => {
    const isMimeAllowed = ALLOWED_DOC_MIMES.includes(file.mimetype);
    const isExtAllowed = Boolean(file.originalname.match(/\.(pdf|txt|md|csv|json|docx|doc)$/i));

    if (isMimeAllowed || isExtAllowed) {
      cb(null, true);
    } else {
      cb(
        new Error(
          `Unsupported file type: ${file.mimetype}. Allowed formats: PDF, DOCX, TXT, MD, CSV, JSON.`
        )
      );
    }
  },
});

export const uploadAudio = multer({
  storage,
  limits: {
    fileSize: MAX_FILE_SIZE,
  },
  fileFilter: (_req, file, cb) => {
    const isMimeAllowed =
      file.mimetype.startsWith('audio/') || ALLOWED_AUDIO_MIMES.includes(file.mimetype);
    const isExtAllowed = Boolean(
      file.originalname.match(/\.(mp3|wav|ogg|m4a|webm|flac|aac|opus)$/i)
    );

    if (isMimeAllowed || isExtAllowed) {
      cb(null, true);
    } else {
      cb(
        new Error(
          `Invalid audio format: ${file.mimetype}. Allowed audio: WebM, WAV, MP3, OGG, M4A, AAC, FLAC.`
        )
      );
    }
  },
});

export const uploadAny = multer({
  storage,
  limits: {
    fileSize: MAX_FILE_SIZE,
  },
  fileFilter: (_req, file, cb) => {
    const isDoc =
      ALLOWED_DOC_MIMES.includes(file.mimetype) ||
      Boolean(file.originalname.match(/\.(pdf|txt|md|csv|json|docx|doc)$/i));
    const isAudio =
      file.mimetype.startsWith('audio/') ||
      ALLOWED_AUDIO_MIMES.includes(file.mimetype) ||
      Boolean(file.originalname.match(/\.(mp3|wav|ogg|m4a|webm|flac|aac)$/i));
    const isImage =
      file.mimetype.startsWith('image/') ||
      Boolean(file.originalname.match(/\.(jpg|jpeg|png|webp|gif|svg)$/i));

    if (isDoc || isAudio || isImage) {
      cb(null, true);
    } else {
      cb(
        new Error(
          `Unsupported file format: ${file.mimetype}. Allowed formats: Documents (PDF, DOCX, TXT), Audio (WebM, WAV, MP3), Images (JPEG, PNG, WebP).`
        )
      );
    }
  },
});
