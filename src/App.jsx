import { useState, useMemo } from 'react';
import carsData from './data/cars.json';
import CarCard from './components/CarCard';
import SearchBar from './components/SearchBar';
import CarModal from './components/CarModal';
import styles from './App.module.css';

const CARS = carsData;
const DEFAULT_FILTERS = { make: '', model: '', fuel: '', transmission: '' };

export default function App() {
  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const [showAll, setShowAll] = useState(false);
  const [selectedCar, setSelectedCar] = useState(null);

  const makes = useMemo(() => [...new Set(CARS.map((c) => c.make).filter(Boolean))].sort(), []);

  const models = useMemo(() => {
    if (!filters.make) return [];
    const raw = CARS.filter((c) => c.make === filters.make).map((c) => {
      const title = (c.title || '').replace(filters.make, '').trim();
      return title.split(' ')[0] || '';
    }).filter(Boolean);
    return [...new Set(raw)].sort();
  }, [filters.make]);

  const filtered = useMemo(() => {
    return CARS.filter((c) => {
      if (filters.make && c.make !== filters.make) return false;
      if (filters.model) {
        const title = (c.title || '').replace(filters.make, '').trim();
        if (!title.startsWith(filters.model)) return false;
      }
      if (filters.fuel && c.fuel !== filters.fuel) return false;
      if (filters.transmission && c.transmission !== filters.transmission) return false;
      return true;
    });
  }, [filters]);

  const displayed = showAll ? filtered : filtered.slice(0, 12);
  const hasFilters = filters.make || filters.model || filters.fuel || filters.transmission;

  const updateFilter = (patch) => { setFilters((f) => ({ ...f, ...patch })); setShowAll(false); };
  const clearFilters = () => { setFilters(DEFAULT_FILTERS); setShowAll(false); };

  return (
    <div className={styles.root}>

      {/* ── Header ── */}
      <header className={styles.header}>
        <div className={styles.headerInner}>
          <div className={styles.logo}>
            <div className={styles.logoMark}>
              <span>i</span>
            </div>
            <div>
              <div className={styles.logoTitle}>iGetAuto</div>
              <div className={styles.logoSub}>Japanese Used Cars</div>
            </div>
          </div>
          <div className={styles.headerStats}>
            <Stat value={CARS.length} label="Cars Listed" />
            <Stat value={makes.length} label="Makes" />
            <Stat value="Japan" label="Origin" />
          </div>
        </div>
      </header>

      {/* ── Hero ── */}
      <section className={styles.hero}>
        <div className={styles.heroContent}>
          <div className={styles.heroBadge}>🇯🇵 Quality Japanese Used Cars</div>
          <h1>Find Your Perfect<br /><span>Japanese Used Car</span></h1>
          <p>Browse {CARS.length}+ quality vehicles sourced directly from Japan's largest used car marketplace</p>
          <div className={styles.heroPills}>
            <span>✓ Verified Stock</span>
            <span>✓ Full Specs</span>
            <span>✓ Real Photos</span>
          </div>
        </div>
      </section>

      {/* ── Main ── */}
      <main className={styles.main}>
        <SearchBar
          makes={makes}
          models={models}
          filters={filters}
          onChange={updateFilter}
          onClear={clearFilters}
          total={CARS.length}
          filtered={filtered.length}
        />

        {filters.make && (
          <div className={styles.groupHeader}>
            <h2>{filters.make}{filters.model ? ` › ${filters.model}` : ''}</h2>
            <span>{filtered.length} result{filtered.length !== 1 ? 's' : ''}</span>
          </div>
        )}

        {displayed.length > 0 ? (
          <>
            <div className={styles.grid}>
              {displayed.map((car, i) => (
                <CarCard key={car.url || i} car={car} onClick={() => setSelectedCar(car)} />
              ))}
            </div>
            {filtered.length > 12 && (
              <div className={styles.loadMore}>
                {!showAll
                  ? <button onClick={() => setShowAll(true)}>Show all {filtered.length} cars ↓</button>
                  : <button onClick={() => { setShowAll(false); window.scrollTo(0, 0); }}>↑ Show less</button>
                }
              </div>
            )}
          </>
        ) : (
          <div className={styles.empty}>
            <span>🔍</span>
            <p>No cars match your filters.</p>
            <button onClick={clearFilters}>Clear filters</button>
          </div>
        )}

        {!hasFilters && (
          <ByMakeSection cars={CARS} onSelectMake={(make) => updateFilter({ make })} />
        )}
      </main>

      <footer className={styles.footer}>
        <div className={styles.footerInner}>
          <div className={styles.footerLogo}>
            <div className={styles.logoMark}><span>i</span></div>
            <span>iGetAuto</span>
          </div>
          <p>© 2025 iGetAuto. All rights reserved.</p>
        </div>
      </footer>

      {/* ── Car Detail Modal ── */}
      {selectedCar && (
        <CarModal car={selectedCar} onClose={() => setSelectedCar(null)} />
      )}
    </div>
  );
}

function Stat({ value, label }) {
  return (
    <div className={styles.stat}>
      <strong>{value}</strong>
      <span>{label}</span>
    </div>
  );
}

function ByMakeSection({ cars, onSelectMake }) {
  const grouped = useMemo(() => {
    const map = {};
    cars.forEach((c) => { if (c.make) { (map[c.make] = map[c.make] || []).push(c); } });
    return Object.entries(map).sort((a, b) => b[1].length - a[1].length);
  }, [cars]);

  if (!grouped.length) return null;

  return (
    <section className={styles.byMake}>
      <h2 className={styles.sectionTitle}>Browse by Make</h2>
      <div className={styles.makeGrid}>
        {grouped.map(([make, makeCars]) => (
          <button key={make} className={styles.makeCard} onClick={() => onSelectMake(make)}>
            <div className={styles.makeThumb}>
              <img
                src={makeCars[0]?.images?.[0] || ''}
                alt={make}
                onError={(e) => { e.target.style.display = 'none'; }}
                loading="lazy"
              />
            </div>
            <div className={styles.makeName}>{make.replace('_', ' ')}</div>
            <div className={styles.makeCount}>{makeCars.length} car{makeCars.length !== 1 ? 's' : ''}</div>
          </button>
        ))}
      </div>
    </section>
  );
}
