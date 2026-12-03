import { useState } from 'react';
import AttractionList from '../components/AttractionList';
import BudgetTracker from '../components/BudgetTracker';
import SelectedAttractionsPanel from '../components/SelectedAttractionsPanel';
import TravelSearchForm from '../components/TravelSearchForm';
import { useSelectedAttractions } from '../hooks/useSelectedAttractions';
import { useAttractionSearch } from '../services/attractionService';
import type { Attraction } from '../types/attraction';
import type { TripSearchRequest } from '../types/TripSearchRequest';
import './TravelBuddyPage.css';

function TravelBuddyPage() {
  const [searchValues, setSearchValues] = useState<TripSearchRequest | null>(null);
  const selectedBudget = searchValues?.budget ?? 0;
  const { attractions, isLoading, error, search } = useAttractionSearch();
  const {
    selectedAttractions,
    selectionError,
    addAttraction,
    removeAttraction,
    clearAttractions,
  } = useSelectedAttractions(selectedBudget);

  const selectedIds = new Set(selectedAttractions.map((attraction) => attraction.id));
  const currentSpending = selectedAttractions.some((attraction) => attraction.cost === null)
    ? null
    : selectedAttractions.reduce((total, attraction) => total + (attraction.cost ?? 0), 0);

  const handleSearch = (request: TripSearchRequest) => {
    setSearchValues(request);
    clearAttractions();
    void search(request);
  };

  const handleAddToPlan = (attraction: Attraction) => {
    addAttraction({
      id: attraction.id,
      name: attraction.name,
      cost: attraction.pricing.groupCost,
    });
  };

  return (
    <main className="travel-buddy-page">
      <header className="travel-buddy-header">
        <div className="travel-buddy-header__content">
          <p className="eyebrow">YOUR NEXT ADVENTURE</p>
          <h1>TravelBuddy</h1>
          <p className="travel-buddy-header__description">
            Plan memorable days with budget-aware attraction ideas, transportation details, and a simple trip plan.
          </p>
        </div>
      </header>

      <div className="travel-buddy-content">
        <section className="travel-buddy-card travel-buddy-search" aria-labelledby="search-heading">
          <div className="travel-buddy-section-heading">
            <div>
              <p className="section-kicker">PLAN AHEAD</p>
              <h2 id="search-heading">Search attractions</h2>
            </div>
          </div>
          <TravelSearchForm onSubmit={handleSearch} />
        </section>

        <div className="travel-buddy-results-column">
          <section className="travel-buddy-card" aria-labelledby="results-heading">
            <div className="travel-buddy-section-heading">
              <div>
                <p className="section-kicker">DISCOVER</p>
                <h2 id="results-heading">Attraction results</h2>
              </div>
              <span className="travel-buddy-result-count">{attractions.length} available</span>
            </div>
            <p className="travel-buddy-search-message" aria-live="polite">
              {isLoading
                ? 'Searching attractions…'
                : error
                  ? 'Search could not be completed.'
                  : searchValues
                    ? `${attractions.length} attractions found for ${searchValues.city}.`
                    : 'Enter your trip details to search real attraction data.'}
            </p>
            {error && <p className="travel-buddy-error" role="alert">{error}</p>}
            {selectionError && <p className="travel-buddy-error" role="alert">{selectionError}</p>}
            <AttractionList
              attractions={attractions}
              onAddToPlan={handleAddToPlan}
              selectedIds={selectedIds}
            />
          </section>
        </div>

        <div className="travel-buddy-sidebar">
          <BudgetTracker
            totalBudget={selectedBudget}
            currentSpending={currentSpending}
          />
          <SelectedAttractionsPanel
            attractions={selectedAttractions}
            totalBudget={selectedBudget}
            onRemove={(attraction) => removeAttraction(attraction.id)}
          />
        </div>
      </div>
    </main>
  );
}

export default TravelBuddyPage;
