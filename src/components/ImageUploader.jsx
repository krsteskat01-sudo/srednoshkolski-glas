// ImageUploader - прикачување слики И видеа при создавање пост
// Користи Cloudinary unsigned upload (без плаќање за Firebase Storage)

import { useRef, useState } from 'react'
import { uploadImage, uploadVideo, uploadDocument, getThumbnailUrl, getVideoPoster } from '../services/cloudinary'

const MAX_FILES   = 4
const MAX_IMG_MB  = 12
const MAX_VID_MB  = 100
const MAX_DOC_MB  = 20
// Прифаќаме слики, видеа и документи (PDF, DOC, DOCX, PPT, XLS, TXT).
// Cloudinary ги обработува; класифицираме по MIME типот / екстензијата.
const ACCEPT = 'image/*,video/*,.heic,.heif,.pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx,.txt'

const isImageFile = (f) => (f.type || '').startsWith('image/') ||
  /\.(jpe?g|png|gif|webp|avif|heic|heif|bmp|tiff?)$/i.test(f.name || '')
const isVideoFile = (f) => (f.type || '').startsWith('video/') ||
  /\.(mp4|mov|webm|m4v|avi|mkv|3gp|quicktime)$/i.test(f.name || '')
const isDocFile = (f) =>
  /\.(pdf|docx?|pptx?|xlsx?|txt|odt|rtf)$/i.test(f.name || '') ||
  /(pdf|msword|officedocument|ms-excel|ms-powerpoint|text\/plain)/i.test(f.type || '')

// `images` останува името на пропот за компатибилност — но содржи слики и видеа
export default function ImageUploader({ images, onChange }) {
  const inputRef = useRef(null)
  const [uploading, setUploading] = useState(false)
  const [progress,  setProgress]  = useState(0)
  const [error,     setError]     = useState('')

  async function handleFiles(files) {
    setError('')
    const remaining = MAX_FILES - images.length
    if (remaining <= 0) { setError(`Максимум ${MAX_FILES} датотеки по пост.`); return }

    const toUpload = Array.from(files).slice(0, remaining)

    for (const file of toUpload) {
      const isVid = isVideoFile(file)
      const isImg = isImageFile(file)
      const isDoc = isDocFile(file)
      if (!isImg && !isVid && !isDoc) { setError('Дозволени се слики, видеа и документи (PDF, DOC...).'); return }
      if (isVid && file.size > MAX_VID_MB * 1024 * 1024) { setError(`Видеото е преголемо. Максимум ${MAX_VID_MB} MB.`); return }
      if (isDoc && file.size > MAX_DOC_MB * 1024 * 1024) { setError(`Документот е преголем. Максимум ${MAX_DOC_MB} MB.`); return }
      if (isImg && !isVid && !isDoc && file.size > MAX_IMG_MB * 1024 * 1024) { setError(`Сликата е преголема. Максимум ${MAX_IMG_MB} MB.`); return }
    }

    setUploading(true)
    setProgress(0)
    try {
      const uploaded = []
      for (const file of toUpload) {
        if (isVideoFile(file)) {
          uploaded.push({ ...(await uploadVideo(file, setProgress)), resourceType: 'video' })
        } else if (isDocFile(file)) {
          uploaded.push(await uploadDocument(file))
        } else {
          uploaded.push({ ...(await uploadImage(file)), resourceType: 'image' })
        }
      }
      onChange([...images, ...uploaded])
    } catch (e) {
      setError(e.message || 'Грешка при прикачување. Обиди се повторно.')
    } finally {
      setUploading(false)
      setProgress(0)
    }
  }

  function handleDrop(e) {
    e.preventDefault()
    handleFiles(e.dataTransfer.files)
  }

  function removeItem(index) {
    onChange(images.filter((_, i) => i !== index))
  }

  const canAdd = images.length < MAX_FILES

  return (
    <div>
      {/* Прегледи на прикачените слики/видеа */}
      {images.length > 0 && (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 10 }}>
          {images.map((item, i) => {
            const isVid = item.resourceType === 'video'
            const isDoc = item.resourceType === 'raw'
            return (
              <div key={item.publicId} style={{ position: 'relative', flexShrink: 0 }}>
                {isDoc ? (
                  <div style={{
                    width: 90, height: 68, borderRadius: 6, border: '1px solid var(--border)',
                    background: 'var(--surface-2)', display: 'flex', flexDirection: 'column',
                    alignItems: 'center', justifyContent: 'center', gap: 3, padding: 4, textAlign: 'center',
                  }}>
                    <svg viewBox="0 0 24 24" fill="none" stroke="var(--accent)" strokeWidth="2" style={{ width: 22, height: 22 }}>
                      <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><polyline points="14 2 14 8 20 8"/>
                    </svg>
                    <span style={{ fontSize: 9, color: 'var(--text-muted)', maxWidth: 84, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {item.fileName || `${item.format?.toUpperCase()} документ`}
                    </span>
                  </div>
                ) : (
                <img
                  src={isVid ? getVideoPoster(item.publicId, 120) : getThumbnailUrl(item.publicId, 120)}
                  alt={isVid ? `Видео ${i + 1}` : `Слика ${i + 1}`}
                  style={{ width: 90, height: 68, objectFit: 'cover', borderRadius: 6, border: '1px solid var(--border)', display: 'block' }}
                />
                )}
                {isVid && (
                  <span style={{
                    position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center',
                    background: 'rgba(0,0,0,.25)', borderRadius: 6, pointerEvents: 'none',
                  }}>
                    <svg viewBox="0 0 24 24" fill="#fff" style={{ width: 22, height: 22, filter: 'drop-shadow(0 1px 2px rgba(0,0,0,.5))' }}>
                      <polygon points="6 4 20 12 6 20 6 4" />
                    </svg>
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => removeItem(i)}
                  title="Отстрани"
                  style={{
                    position: 'absolute', top: -6, right: -6,
                    width: 18, height: 18, borderRadius: '50%',
                    background: '#b91c1c', color: '#fff', border: 'none',
                    cursor: 'pointer', fontSize: 12, lineHeight: 1,
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                  }}
                >×</button>
              </div>
            )
          })}
        </div>
      )}

      {/* Drop зона */}
      {canAdd && (
        <div
          onDrop={handleDrop}
          onDragOver={e => e.preventDefault()}
          onClick={() => !uploading && inputRef.current?.click()}
          style={{
            border: '1.5px dashed var(--border)',
            borderRadius: 8,
            padding: '14px 16px',
            textAlign: 'center',
            cursor: uploading ? 'wait' : 'pointer',
            background: 'var(--surface-2)',
            transition: 'border-color .15s',
            opacity: uploading ? 0.8 : 1,
          }}
          onMouseEnter={e => e.currentTarget.style.borderColor = 'var(--accent)'}
          onMouseLeave={e => e.currentTarget.style.borderColor = 'var(--border)'}
        >
          <input
            ref={inputRef}
            type="file"
            accept={ACCEPT}
            multiple
            style={{ display: 'none' }}
            onChange={e => handleFiles(e.target.files)}
          />

          {uploading ? (
            <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
              <span style={{ display: 'inline-block', width: 12, height: 12, border: '2px solid var(--border)', borderTopColor: 'var(--accent)', borderRadius: '50%', animation: 'spin .7s linear infinite', marginRight: 6, verticalAlign: 'middle' }} />
              Се прикачува{progress > 0 ? `... ${progress}%` : '...'}
              {progress > 0 && (
                <div style={{ height: 4, background: 'var(--border)', borderRadius: 2, marginTop: 8, overflow: 'hidden' }}>
                  <div style={{ width: `${progress}%`, height: '100%', background: 'var(--accent)', transition: 'width .2s' }} />
                </div>
              )}
            </div>
          ) : (
            <>
              <svg viewBox="0 0 24 24" fill="none" stroke="var(--text-dim)" strokeWidth="1.5" style={{ width: 24, height: 24, margin: '0 auto 6px', display: 'block' }}>
                <rect x="3" y="3" width="18" height="18" rx="2"/>
                <circle cx="8.5" cy="8.5" r="1.5"/>
                <polyline points="21 15 16 10 5 21"/>
              </svg>
              <p style={{ fontSize: 12, color: 'var(--text-muted)', margin: 0 }}>
                Кликни или влечи слика, видео или документ овде
              </p>
              <p style={{ fontSize: 10, color: 'var(--text-dim)', margin: '3px 0 0' }}>
                Слики {MAX_IMG_MB}MB · видеа {MAX_VID_MB}MB · PDF/DOC {MAX_DOC_MB}MB · уште {MAX_FILES - images.length}
              </p>
            </>
          )}
        </div>
      )}

      {error && (
        <p style={{ fontSize: 12, color: '#b91c1c', marginTop: 6 }}>{error}</p>
      )}
    </div>
  )
}
