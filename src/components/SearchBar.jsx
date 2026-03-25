import styles from './SearchBar.module.css';

export default function SearchBar({ makes, models, filters, onChange, onClear, total, filtered }) {
  return (
    <div className={styles.bar}>
      <div className={styles.selects}>
        <div className={styles.field}>
          <label>Make</label>
          <select value={filters.make} onChange={(e) => onChange({ make: e.target.value, model: '' })}>
            <option value="">All Makes</option>
            {makes.map((m) => (
              <option key={m} value={m}>{m}</option>
            ))}
          </select>
        </div>

        <div className={styles.field}>
          <label>Model</label>
          <select
            value={filters.model}
            onChange={(e) => onChange({ model: e.target.value })}
            disabled={!filters.make}
          >
            <option value="">All Models</option>
            {models.map((m) => (
              <option key={m} value={m}>{m}</option>
            ))}
          </select>
        </div>

        <div className={styles.field}>
          <label>Fuel</label>
          <select value={filters.fuel} onChange={(e) => onChange({ fuel: e.target.value })}>
            <option value="">All Fuels</option>
            <option value="GASOLINE">Gasoline</option>
            <option value="HYBRID">Hybrid</option>
            <option value="ELECTRIC">Electric</option>
            <option value="DIESEL">Diesel</option>
          </select>
        </div>

        <div className={styles.field}>
          <label>Transmission</label>
          <select value={filters.transmission} onChange={(e) => onChange({ transmission: e.target.value })}>
            <option value="">All</option>
            <option value="AT">Automatic (AT)</option>
            <option value="MT">Manual (MT)</option>
            <option value="CVT">CVT</option>
          </select>
        </div>
      </div>

      <div className={styles.actions}>
        <span className={styles.count}>
          Showing <strong>{filtered}</strong> of <strong>{total}</strong> cars
        </span>
        {(filters.make || filters.model || filters.fuel || filters.transmission) && (
          <button className={styles.clearBtn} onClick={onClear}>
            ✕ Clear filters
          </button>
        )}
      </div>
    </div>
  );
}
