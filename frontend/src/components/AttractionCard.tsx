import type { Attraction } from '../types/attraction';
import './AttractionCard.css';

export interface AttractionCardProps {
  attraction: Attraction;
  onAddToPlan: () => void;
  isAdded?: boolean;
}

function formatGroupCost(attraction: Attraction): string {
  const { groupCost, currency } = attraction.pricing;
  if (groupCost === null) {
    return 'Unknown';
  }

  if (currency && /^[A-Z]{3}$/.test(currency)) {
    return new Intl.NumberFormat('en-US', { style: 'currency', currency }).format(groupCost);
  }
  return `${currency || '$'}${groupCost.toFixed(2)}`;
}

function AttractionCard({ attraction, onAddToPlan, isAdded = false }: AttractionCardProps) {
  const transportation = attraction.transportation.status === 'available'
    ? attraction.transportation.details || 'Details are unavailable.'
    : 'No transportation information available.';
  const isHoursVerified = attraction.opening.status === 'open';

  return (
    <article className="attraction-card">
      <div className="attraction-card__header">
        <div>
          <p className="attraction-card__eyebrow">ATTRACTION</p>
          <h2>{attraction.name}</h2>
        </div>
        <span className={`attraction-card__status${isHoursVerified ? ' attraction-card__status--open' : ''}`}>
          {isHoursVerified ? 'Open on selected dates' : 'Hours not verified'}
        </span>
      </div>

      <p className="attraction-card__description">
        {attraction.description || 'No description available.'}
      </p>

      <dl className="attraction-card__details">
        <div>
          <dt>Group cost</dt>
          <dd>{formatGroupCost(attraction)}</dd>
        </div>
        <div>
          <dt>Pricing</dt>
          <dd>{attraction.pricing.status}</dd>
        </div>
      </dl>

      {attraction.pricing.disclaimer && (
        <p className="attraction-card__disclaimer">{attraction.pricing.disclaimer}</p>
      )}

      <div className="attraction-card__information">
        <div>
          <h3>Transportation</h3>
          <p>{transportation}</p>
        </div>
        <div>
          <h3>Source</h3>
          <p>
            {attraction.articleUrl
              ? <a href={attraction.articleUrl} target="_blank" rel="noreferrer">{attraction.source.provider}</a>
              : attraction.source.provider}
          </p>
        </div>
      </div>

      <button
        className="attraction-card__button"
        type="button"
        onClick={onAddToPlan}
        disabled={isAdded}
      >
        {isAdded ? 'Added to Plan' : 'Add to Plan'}
      </button>
    </article>
  );
}

export default AttractionCard;
