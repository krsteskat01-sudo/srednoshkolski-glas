// PostImages - прикажува слики прикачени на пост
// Поддржува 1-4 слики со lightbox при клик

import { useState } from 'react'
import { AdvancedImage } from '@cloudinary/react'
import { cld, getVideoUrl, getVideoPoster } from '../services/cloudinary'
import { auto as autoResize } from '@cloudinary/url-gen/actions/resize'
import { autoGravity } from '@cloudinary/url-gen/qualifiers/gravity'

const isVideo = (m) => m?.resourceType === 'video'

// Генерира Cloudinary image објект за AdvancedImage
function makeCldImg(publicId, width, height) {
  return cld
    .image(publicId)
    .format('auto')
    .quality('auto')
    .resize(autoResize().gravity(autoGravity()).width(width).height(height))
}

// Lightbox за преглед на цела слика
function Lightbox({ images, startIndex, onClose }) {
  const [index, setIndex] = useState(startIndex)

  function prev(e) { e.stopPropagation(); setIndex(i => (i - 1 + images.length) % images.length) }
  function next(e) { e.stopPropagation(); setIndex(i => (i + 1) % images.length) }

  return (
    <div
      onClick={onClose}
      style={{
        position: 'fixed', inset: 0, zIndex: 1000,
        background: 'rgba(0,0,0,.88)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
      }}
    >
      {/* Затвори */}
      <button
        type="button"
        onClick={onClose}
        style={{
          position: 'absolute', top: 16, right: 16,
          width: 36, height: 36, borderRadius: '50%',
          background: 'rgba(255,255,255,.15)', border: 'none',
          color: '#fff', fontSize: 20, cursor: 'pointer',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
        }}
      >×</button>

      {/* Претходна */}
      {images.length > 1 && (
        <button
          type="button"
          onClick={prev}
          style={{
            position: 'absolute', left: 16, top: '50%', transform: 'translateY(-50%)',
            width: 40, height: 40, borderRadius: '50%',
            background: 'rgba(255,255,255,.15)', border: 'none',
            color: '#fff', fontSize: 22, cursor: 'pointer',
          }}
        >‹</button>
      )}

      {/* Главна слика или видео */}
      {isVideo(images[index]) ? (
        <video
          src={getVideoUrl(images[index].publicId, 1280)}
          poster={getVideoPoster(images[index].publicId, 1280)}
          controls
          autoPlay
          playsInline
          onClick={e => e.stopPropagation()}
          style={{
            maxWidth: '90vw', maxHeight: '90vh',
            borderRadius: 8, background: '#000',
            boxShadow: '0 24px 80px rgba(0,0,0,.6)',
          }}
        />
      ) : (
        <img
          src={images[index].secureUrl}
          alt={`Слика ${index + 1}`}
          onClick={e => e.stopPropagation()}
          style={{
            maxWidth: '90vw', maxHeight: '90vh',
            objectFit: 'contain', borderRadius: 8,
            boxShadow: '0 24px 80px rgba(0,0,0,.6)',
          }}
        />
      )}

      {/* Следна */}
      {images.length > 1 && (
        <button
          type="button"
          onClick={next}
          style={{
            position: 'absolute', right: 16, top: '50%', transform: 'translateY(-50%)',
            width: 40, height: 40, borderRadius: '50%',
            background: 'rgba(255,255,255,.15)', border: 'none',
            color: '#fff', fontSize: 22, cursor: 'pointer',
          }}
        >›</button>
      )}

      {/* Бројач */}
      {images.length > 1 && (
        <div style={{ position: 'absolute', bottom: 16, left: '50%', transform: 'translateX(-50%)', display: 'flex', gap: 6 }}>
          {images.map((_, i) => (
            <div key={i} style={{ width: 6, height: 6, borderRadius: '50%', background: i === index ? '#fff' : 'rgba(255,255,255,.35)' }} />
          ))}
        </div>
      )}
    </div>
  )
}

// Мрежа на слики (1 = широка, 2 = рамна, 3-4 = решетка)
export default function PostImages({ images, thumbnail = false }) {
  const [lightboxIndex, setLightboxIndex] = useState(null)

  if (!images || images.length === 0) return null

  const w = thumbnail ? 400 : 800
  const h = thumbnail ? 260 : 500

  const gridStyle = {
    display: 'grid',
    gap: 4,
    borderRadius: 8,
    overflow: 'hidden',
    marginTop: 10,
    gridTemplateColumns: images.length === 1 ? '1fr' : images.length === 2 ? '1fr 1fr' : '1fr 1fr',
    gridTemplateRows:    images.length <= 2  ? 'auto'  : 'auto auto',
  }

  const imgH = images.length === 1 ? (thumbnail ? 200 : 420) : (thumbnail ? 130 : 240)

  return (
    <>
      <div style={gridStyle}>
        {images.map((img, i) => {
          // При 3 слики, првата зазема цела левата колона
          const style = images.length === 3 && i === 0
            ? { gridRow: 'span 2' }
            : {}

          // Едно видео на цела страница (не thumbnail) → вграден плеер
          if (isVideo(img) && images.length === 1 && !thumbnail) {
            return (
              <div key={img.publicId || i} style={{ ...style, overflow: 'hidden', borderRadius: 2, background: '#000' }}>
                <video
                  src={getVideoUrl(img.publicId, 1000)}
                  poster={getVideoPoster(img.publicId, 1000)}
                  controls
                  playsInline
                  style={{ width: '100%', maxHeight: 480, display: 'block', background: '#000' }}
                />
              </div>
            )
          }

          return (
            <div
              key={img.publicId || i}
              style={{ ...style, cursor: 'pointer', overflow: 'hidden', borderRadius: 2, background: 'var(--surface-2)', position: 'relative' }}
              onClick={() => setLightboxIndex(i)}
            >
              {isVideo(img) ? (
                <>
                  <img
                    src={getVideoPoster(img.publicId, w)}
                    alt={`Видео ${i + 1}`}
                    style={{ width: '100%', height: imgH, objectFit: 'cover', display: 'block' }}
                  />
                  <span style={{
                    position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center',
                    background: 'rgba(0,0,0,.18)', pointerEvents: 'none',
                  }}>
                    <span style={{
                      width: 48, height: 48, borderRadius: '50%', background: 'rgba(0,0,0,.55)',
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                    }}>
                      <svg viewBox="0 0 24 24" fill="#fff" style={{ width: 22, height: 22, marginLeft: 2 }}>
                        <polygon points="6 4 20 12 6 20 6 4" />
                      </svg>
                    </span>
                  </span>
                </>
              ) : (
                <AdvancedImage
                  cldImg={makeCldImg(img.publicId, w, imgH)}
                  style={{ width: '100%', height: imgH, objectFit: 'cover', display: 'block', transition: 'transform .2s' }}
                  onMouseEnter={e => e.currentTarget.style.transform = 'scale(1.02)'}
                  onMouseLeave={e => e.currentTarget.style.transform = 'scale(1)'}
                />
              )}
            </div>
          )
        })}
      </div>

      {/* Lightbox */}
      {lightboxIndex !== null && (
        <Lightbox
          images={images}
          startIndex={lightboxIndex}
          onClose={() => setLightboxIndex(null)}
        />
      )}
    </>
  )
}
