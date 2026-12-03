import AttractionCard from './AttractionCard';
import type { Attraction } from '../types/attraction';
import './AttractionList.css';

export interface AttractionListProps {
  /** Attractions to display in the results list. */
  attractions: Attraction[];
  /** Called when a user adds an attraction to their trip plan. */
  onAddToPlan: (attraction: Attraction) => void;
  /** IDs of attractions that are already in the current plan. */
  selectedIds: Set<string>;
}

function AttractionList({ attractions, onAddToPlan, selectedIds }: AttractionListProps) {
  if (attractions.length === 0) {
    return (
      <section className="attraction-list attraction-list--empty" aria-live="polite">
        <p>No attractions found</p>
      </section>
    );
  }

  return (
    <section className="attraction-list" aria-label="Attraction results">
      {attractions.map((attraction) => (
        <AttractionCard
          key={attraction.id}
          attraction={attraction}
          isAdded={selectedIds.has(attraction.id)}
          onAddToPlan={() => onAddToPlan(attraction)}
        />
      ))}
    </section>
  );
}

export default AttractionList;
