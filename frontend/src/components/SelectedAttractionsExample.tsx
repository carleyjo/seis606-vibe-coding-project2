import AttractionList from './AttractionList';
import SelectedAttractionsPanel from './SelectedAttractionsPanel';
import { useSelectedAttractions } from '../hooks/useSelectedAttractions';
import type { Attraction } from '../types/attraction';

interface SelectedAttractionsExampleProps {
  attractions: Attraction[];
  totalBudget: number;
}

function SelectedAttractionsExample({
  attractions,
  totalBudget,
}: SelectedAttractionsExampleProps) {
  const {
    selectedAttractions,
    selectionError,
    addAttraction,
    removeAttraction,
    clearSelectionError,
  } = useSelectedAttractions(totalBudget);

  const handleAddToPlan = (attraction: Attraction) => {
    addAttraction({
      id: attraction.id,
      name: attraction.name,
      cost: attraction.pricing.groupCost,
    });
  };

  return (
    <div>
      {selectionError && (
        <p role="alert" onClick={clearSelectionError}>
          {selectionError}
        </p>
      )}
      <AttractionList
        attractions={attractions}
        onAddToPlan={handleAddToPlan}
        selectedIds={new Set(selectedAttractions.map((attraction) => attraction.id))}
      />
      <SelectedAttractionsPanel
        attractions={selectedAttractions}
        totalBudget={totalBudget}
        onRemove={(attraction) => removeAttraction(attraction.id)}
      />
    </div>
  );
}

export default SelectedAttractionsExample;
