import multer from 'multer'
import { randomUUID } from 'node:crypto'
import { config } from '../config.js'
import { AppError } from '../errors.js'

const extensions = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp'
}

// куда сохранять файл и под каким именем (имя клиента не используем)
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, config.uploadDir),
  filename: (req, file, cb) => cb(null, randomUUID() + extensions[file.mimetype])
})

// пропускаем только картинки
const fileFilter = (req, file, cb) => {
  if (!extensions[file.mimetype]) {
    return cb(new AppError(400, 'VALIDATION', 'Недопустимый тип файла'))
  }
  cb(null, true)
}

const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: config.maxPhotoMb * 1024 * 1024 }
})

export const uploadRoomPhoto = (req, res, next) => {
  return upload.single('photo')(req, res, next)
};