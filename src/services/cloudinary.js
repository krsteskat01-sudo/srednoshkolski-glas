// Cloudinary сервис за прикачување слики
// Користи unsigned upload preset — без API Secret во пребарувачот

import { Cloudinary } from '@cloudinary/url-gen'
import { auto as autoResize } from '@cloudinary/url-gen/actions/resize'
import { autoGravity } from '@cloudinary/url-gen/qualifiers/gravity'

const CLOUD_NAME    = 'dg6vvmma7'
const UPLOAD_PRESET = 'srednoshkolski_glas' // unsigned preset — создај го во Cloudinary Dashboard

// Cloudinary инстанца за генерирање URL-адреси
export const cld = new Cloudinary({ cloud: { cloudName: CLOUD_NAME } })

// Прикачување слика преку Cloudinary unsigned upload API
// Враќа { publicId, secureUrl, width, height, format, bytes }
export async function uploadImage(file) {
  const formData = new FormData()
  formData.append('file', file)
  formData.append('upload_preset', UPLOAD_PRESET)
  formData.append('folder', 'posts') // сликите се чуваат во /posts папка

  const res = await fetch(`https://api.cloudinary.com/v1_1/${CLOUD_NAME}/image/upload`, {
    method: 'POST',
    body: formData,
  })

  if (!res.ok) {
    const err = await res.json().catch(() => ({}))
    throw new Error(err?.error?.message || 'Не успеа прикачувањето на сликата.')
  }

  const data = await res.json()
  return {
    publicId:  data.public_id,
    secureUrl: data.secure_url,
    width:     data.width,
    height:    data.height,
    format:    data.format,
    bytes:     data.bytes,
  }
}

// Прикачување документ (PDF, DOC, DOCX...) преку Cloudinary raw upload
// Враќа { publicId, secureUrl, format, bytes, resourceType:'raw', fileName }
export async function uploadDocument(file) {
  const formData = new FormData()
  formData.append('file', file)
  formData.append('upload_preset', UPLOAD_PRESET)
  formData.append('folder', 'posts')

  const res = await fetch(`https://api.cloudinary.com/v1_1/${CLOUD_NAME}/raw/upload`, {
    method: 'POST',
    body: formData,
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({}))
    throw new Error(err?.error?.message || 'Не успеа прикачувањето на документот.')
  }
  const data = await res.json()
  return {
    publicId:     data.public_id,
    secureUrl:    data.secure_url,
    format:       data.format || (file.name.split('.').pop() || '').toLowerCase(),
    bytes:        data.bytes,
    resourceType: 'raw',
    fileName:     file.name,
  }
}

// Прикачување видео преку Cloudinary unsigned upload (resource_type=video)
// Враќа { publicId, secureUrl, width, height, format, bytes, duration, resourceType }
export async function uploadVideo(file, onProgress) {
  const formData = new FormData()
  formData.append('file', file)
  formData.append('upload_preset', UPLOAD_PRESET)
  formData.append('folder', 'posts')

  // Користиме XHR за да можеме да следиме напредок на прикачувањето
  const data = await new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest()
    xhr.open('POST', `https://api.cloudinary.com/v1_1/${CLOUD_NAME}/video/upload`)
    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable && onProgress) onProgress(Math.round((e.loaded / e.total) * 100))
    }
    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        resolve(JSON.parse(xhr.responseText))
      } else {
        let msg = 'Не успеа прикачувањето на видеото.'
        try { msg = JSON.parse(xhr.responseText)?.error?.message || msg } catch {}
        reject(new Error(msg))
      }
    }
    xhr.onerror = () => reject(new Error('Мрежна грешка при прикачување на видеото.'))
    xhr.send(formData)
  })

  return {
    publicId:     data.public_id,
    secureUrl:    data.secure_url,
    width:        data.width,
    height:       data.height,
    format:       data.format,
    bytes:        data.bytes,
    duration:     data.duration ?? 0,
    resourceType: 'video',
  }
}

// Генерира постер (thumbnail) од видео — првиот кадар како слика
export function getVideoPoster(publicId, width = 800) {
  return `https://res.cloudinary.com/${CLOUD_NAME}/video/upload/c_limit,w_${width},q_auto/${publicId}.jpg`
}

// Генерира оптимизиран URL за видео (auto quality + ограничена ширина)
export function getVideoUrl(publicId, width = 1000) {
  return `https://res.cloudinary.com/${CLOUD_NAME}/video/upload/c_limit,w_${width},q_auto/${publicId}.mp4`
}

// Генерира оптимизиран URL за прикажување (auto format + auto quality + resize)
export function getOptimizedUrl(publicId, width = 900) {
  return cld
    .image(publicId)
    .format('auto')
    .quality('auto')
    .resize(autoResize().gravity(autoGravity()).width(width))
    .toURL()
}

// Генерира мал thumbnail URL (за преглед во feed)
export function getThumbnailUrl(publicId, width = 480) {
  return cld
    .image(publicId)
    .format('auto')
    .quality('auto')
    .resize(autoResize().gravity(autoGravity()).width(width).height(Math.round(width * 0.6)))
    .toURL()
}

// Бришење на прикачени медиуми од Cloudinary.
// Бара ПОТПИШАНО бришење (API secret), па оди преку серверот /api/delete-media.
// Ако серверот не е достапен (пр. продукција без backend), тивко прескокнува —
// документот во Firestore сепак е избришан.
export async function deleteMedia(media = []) {
  const items = (Array.isArray(media) ? media : [])
    .filter(m => m?.publicId)
    .map(m => ({
      publicId: m.publicId,
      resourceType: ['video', 'raw'].includes(m.resourceType) ? m.resourceType : 'image',
    }))
  if (items.length === 0) return { ok: true, skipped: true }

  try {
    const res = await fetch('/api/delete-media', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ items }),
    })
    if (!res.ok) return { ok: false, status: res.status }
    return await res.json().catch(() => ({ ok: true }))
  } catch (err) {
    // Нема backend за потпишано бришење — прескокни без да го прекинеш бришењето на постот
    return { ok: false, error: err?.message, skipped: true }
  }
}
