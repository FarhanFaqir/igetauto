import { useState, useEffect, useCallback } from 'react';
import styles from './CarModal.module.css';

const PLACEHOLDER = 'https://placehold.co/800x500/1a1a2e/ffffff?text=No+Image';

export default function CarModal({ car, onClose }) {
  const [activeImg, setActiveImg] = useState(0);
  const images = car.images?.length ? car.images : [PLACEHOLDER];

  // Close on Escape key
  useEffect(() => {
    const handler = (e) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', handler);
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', handler);
      document.body.style.overflow = '';
    };
  }, [onClose]);

  const prev = useCallback(() => setActiveImg((i) => (i === 0 ? images.length - 1 : i - 1)), [images.length]);
  const next = useCallback(() => setActiveImg((i) => (i === images.length - 1 ? 0 : i + 1)), [images.length]);

  // Arrow key navigation
  useEffect(() => {
    const handler = (e) => {
      if (e.key === 'ArrowLeft') prev();
      if (e.key === 'ArrowRight') next();
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [prev, next]);

  const specRows = Object.entries(car.specs || {}).filter(([k]) =>
    !['Interior', 'Exterior'].includes(k)
  );

  const badge = car.fuel === 'HYBRID'
    ? { label: 'Hybrid', cls: styles.badgeHybrid }
    : car.fuel === 'ELECTRIC'
    ? { label: 'Electric', cls: styles.badgeElectric }
    : null;

  return (
    <div className={styles.overlay} onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className={styles.modal}>

        {/* Close */}
        <button className={styles.closeBtn} onClick={onClose} aria-label="Close">✕</button>

        <div className={styles.layout}>

          {/* ── LEFT: Image Gallery ── */}
          <div className={styles.gallery}>
            <div className={styles.mainImgWrap}>
              <img
                key={activeImg}
                src={images[activeImg]}
                alt={car.title}
                className={styles.mainImg}
                onError={(e) => { e.target.src = PLACEHOLDER; }}
              />
              {badge && <span className={`${styles.badge} ${badge.cls}`}>{badge.label}</span>}
              {images.length > 1 && (
                <>
                  <button className={`${styles.arrow} ${styles.arrowLeft}`} onClick={prev}>‹</button>
                  <button className={`${styles.arrow} ${styles.arrowRight}`} onClick={next}>›</button>
                  <div className={styles.imgCounter}>{activeImg + 1} / {images.length}</div>
                </>
              )}
            </div>

            {/* Thumbnails */}
            {images.length > 1 && (
              <div className={styles.thumbs}>
                {images.map((src, i) => (
                  <button
                    key={i}
                    className={`${styles.thumb} ${i === activeImg ? styles.thumbActive : ''}`}
                    onClick={() => setActiveImg(i)}
                  >
                    <img src={src} alt={`Photo ${i + 1}`} onError={(e) => { e.target.src = PLACEHOLDER; }} />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* ── RIGHT: Details ── */}
          <div className={styles.details}>
            <div className={styles.detailsScroll}>

              {/* Title block */}
              <div className={styles.titleBlock}>
                <span className={styles.makePill}>{car.make}</span>
                <h2 className={styles.title}>{car.title || '—'}</h2>
                <div className={styles.price}>{car.price || 'Contact for price'}</div>
              </div>

              {/* Quick stats */}
              <div className={styles.quickStats}>
                <QuickStat icon="📅" label="Year" value={car.monthYear || car.year || '—'} />
                <QuickStat icon="⏱" label="Mileage" value={car.mileage || '—'} />
                <QuickStat icon="⚙️" label="Transmission" value={car.transmission || '—'} />
                <QuickStat icon="⛽" label="Fuel" value={car.fuel || '—'} />
                <QuickStat icon="🎨" label="Color" value={car.color || '—'} />
                <QuickStat icon="🔧" label="Drive" value={car.driveSystem || '—'} />
                <QuickStat icon="🔩" label="Engine" value={car.specs?.Displacement || '—'} />
                <QuickStat icon="🚗" label="Steering" value={car.steering || '—'} />
              </div>

              {/* Ratings */}
              <div className={styles.section}>
                <h4 className={styles.sectionTitle}>Condition Rating</h4>
                <div className={styles.ratings}>
                  <RatingBar label="Interior" value={car.interiorRating} />
                  <RatingBar label="Exterior" value={car.exteriorRating} />
                  {car.specs?.Engine && <RatingBar label="Engine" value={null} text={car.specs.Engine} />}
                  {car.specs?.Repaired && <RatingBar label="Repair History" value={null} text={car.specs.Repaired} />}
                </div>
              </div>

              {/* Full Specs Table */}
              {specRows.length > 0 && (
                <div className={styles.section}>
                  <h4 className={styles.sectionTitle}>Full Specifications</h4>
                  <table className={styles.specsTable}>
                    <tbody>
                      {specRows.map(([key, val]) => (
                        <tr key={key}>
                          <td className={styles.specKey}>{key}</td>
                          <td className={styles.specVal}>{val}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {/* Features / Equipment */}
              {car.features?.length > 0 && (
                <div className={styles.section}>
                  <h4 className={styles.sectionTitle}>Equipment & Features</h4>
                  <div className={styles.features}>
                    {[...new Set(car.features)].filter(f => !['Overview', 'Change destination'].includes(f)).map((f, i) => (
                      <span key={i} className={styles.featureTag}>{f}</span>
                    ))}
                  </div>
                </div>
              )}

              {/* Location + Stock */}
              <div className={styles.meta}>
                {car.location && <span>📍 {car.location}</span>}
                {car.stockNumber && <span>Stock: {car.stockNumber}</span>}
              </div>

              {/* CTA */}
              <a
                href={car.url}
                target="_blank"
                rel="noopener noreferrer"
                className={styles.ctaBtn}
              >
                View Full Listing ↗
              </a>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function QuickStat({ icon, label, value }) {
  return (
    <div className={styles.quickStat}>
      <span className={styles.qIcon}>{icon}</span>
      <div>
        <div className={styles.qLabel}>{label}</div>
        <div className={styles.qValue}>{value}</div>
      </div>
    </div>
  );
}

function RatingBar({ label, value, text }) {
  const v = parseInt(value) || 0;
  const colors = ['', '#ef4444', '#f97316', '#f59e0b', '#84cc16', '#22c55e'];
  return (
    <div className={styles.ratingRow}>
      <span className={styles.ratingLabel}>{label}</span>
      {value ? (
        <div className={styles.ratingBarWrap}>
          <div className={styles.ratingBar} style={{ width: `${v * 20}%`, background: colors[v] || '#22c55e' }} />
          <span className={styles.ratingNum}>{value}/5</span>
        </div>
      ) : (
        <span className={styles.ratingText}>{text}</span>
      )}
    </div>
  );
}
