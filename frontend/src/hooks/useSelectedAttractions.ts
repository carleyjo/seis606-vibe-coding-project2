import { useState } from 'react';
import type { SelectedAttraction } from '../components/SelectedAttractionsPanel';

export interface UseSelectedAttractionsResult {
  /** Attractions currently selected by the user. */
  selectedAttractions: SelectedAttraction[];
  /** Error shown when a selection violates duplicate or budget rules. */
  selectionError: string | null;
  /** Adds an attraction unless its id is already selected. */
  addAttraction: (attraction: SelectedAttraction) => boolean;
  /** Removes an attraction by id. */
  removeAttraction: (attractionId: SelectedAttraction['id']) => void;
  /** Clears the current selection error message. */
  clearSelectionError: () => void;
  /** Clears the current plan before starting a new search. */
  clearAttractions: () => void;
}

export function useSelectedAttractions(totalBudget: number): UseSelectedAttractionsResult {
  const [selectedAttractions, setSelectedAttractions] = useState<SelectedAttraction[]>([]);
  const [selectionError, setSelectionError] = useState<string | null>(null);

  const addAttraction = (attraction: SelectedAttraction): boolean => {
    if (selectedAttractions.some((selected) => selected.id === attraction.id)) {
      setSelectionError(`${attraction.name} is already in your trip plan.`);
      return false;
    }

    const nextAttractions = [...selectedAttractions, attraction];
    const hasUnknownCost = nextAttractions.some((selected) => selected.cost === null);
    const knownTotal = nextAttractions.reduce((total, selected) => total + (selected.cost ?? 0), 0);
    if (!hasUnknownCost && knownTotal > totalBudget) {
      setSelectionError('Selection exceeds the budget.');
      return false;
    }

    setSelectedAttractions((currentAttractions) => [...currentAttractions, attraction]);
    setSelectionError(null);
    return true;
  };

  const removeAttraction = (attractionId: SelectedAttraction['id']) => {
    setSelectedAttractions((currentAttractions) =>
      currentAttractions.filter((attraction) => attraction.id !== attractionId),
    );
  };

  const clearSelectionError = () => {
    setSelectionError(null);
  };

  const clearAttractions = () => {
    setSelectedAttractions([]);
    setSelectionError(null);
  };

  return {
    selectedAttractions,
    selectionError,
    addAttraction,
    removeAttraction,
    clearSelectionError,
    clearAttractions,
  };
}
