import styles from './CarCard.module.css';

const PLACEHOLDER = 'https://placehold.co/400x260/1a1a2e/ffffff?text=No+Image';

export default function CarCard({ car, onClick }) {
  const image = car.images?.[0] || PLACEHOLDER;

  const badge = car.fuel === 'HYBRID'
    ? { label: 'Hybrid', cls: styles.badgeHybrid }
    : car.fuel === 'ELECTRIC'
    ? { label: 'Electric', cls: styles.badgeElectric }
    : null;

  return (
    <div className={styles.card} onClick={onClick} role="button" tabIndex={0}
      onKeyDown={(e) => e.key === 'Enter' && onClick?.()}>
      <div className={styles.imageWrap}>
        <img
          src={image}
          alt={car.title || 'Car'}
          onError={(e) => { e.target.src = PLACEHOLDER; }}
          loading="lazy"
        />
        {badge && <span className={`${styles.badge} ${badge.cls}`}>{badge.label}</span>}
        {car.stockNumber && (
          <span className={styles.stock}>#{car.stockNumber.slice(-8)}</span>
        )}
        <div className={styles.imgOverlay}>
          <span>🔍 View Details</span>
        </div>
      </div>

      <div className={styles.body}>
        <div className={styles.titleRow}>
          <h3 className={styles.title}>{car.title || '—'}</h3>
          <span className={styles.year}>{car.year || '—'}</span>
        </div>

        <div className={styles.price}>{car.price || 'Contact for price'}</div>

        <div className={styles.specs}>
          <Spec icon="⏱" label={car.mileage || '—'} />
          <Spec icon="⚙️" label={car.transmission || '—'} />
          <Spec icon="⛽" label={car.fuel || '—'} />
          <Spec icon="🎨" label={car.color || '—'} />
          <Spec icon="🔧" label={car.driveSystem || '—'} />
          <Spec icon="🔩" label={car.specs?.Displacement || car.engineCC || '—'} />
        </div>

        <div className={styles.footer}>
          <span className={styles.location}>📍 {car.location || '—'}</span>
          <div className={styles.ratings}>
            <RatingDot label="Int" value={car.interiorRating} />
            <RatingDot label="Ext" value={car.exteriorRating} />
          </div>
        </div>

        <button className={styles.viewBtn}>View Details →</button>
      </div>
    </div>
  );
}

function Spec({ icon, label }) {
  return (
    <div className={styles.spec}>
      <span>{icon}</span>
      <span>{label}</span>
    </div>
  );
}

function RatingDot({ label, value }) {
  const v = parseInt(value) || 0;
  return (
    <div className={styles.rating}>
      <span className={styles.ratingLabel}>{label}</span>
      <span className={styles.ratingValue} data-score={v}>{value || '—'}</span>
    </div>
  );
}
