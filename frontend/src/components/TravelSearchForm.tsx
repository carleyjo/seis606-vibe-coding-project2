import { useState } from 'react';
import type { ChangeEvent, FormEvent } from 'react';
import type { TripSearchRequest } from '../types/TripSearchRequest';
import './TravelSearchForm.css';

export interface TravelSearchFormValues {
  city: string;
  startDate: string;
  endDate: string;
  adultCount: string;
  childAges: string;
  budget: string;
  hasCar: 'yes' | 'no' | '';
}

export interface TravelSearchFormProps {
  onSubmit: (request: TripSearchRequest) => void;
}

type FormErrors = Partial<Record<keyof TravelSearchFormValues, string>>;

const initialValues: TravelSearchFormValues = {
  city: '',
  startDate: '',
  endDate: '',
  adultCount: '',
  childAges: '',
  budget: '',
  hasCar: '',
};

function parseChildAges(value: string): number[] | null {
  if (!value.trim()) {
    return [];
  }

  const entries = value.split(',').map((entry) => entry.trim());
  if (entries.some((entry) => !entry)) {
    return null;
  }
  const ages = entries.map(Number);
  return ages.every((age) => Number.isInteger(age) && age >= 0 && age <= 17) ? ages : null;
}

function TravelSearchForm({ onSubmit }: TravelSearchFormProps) {
  const [values, setValues] = useState<TravelSearchFormValues>(initialValues);
  const [errors, setErrors] = useState<FormErrors>({});

  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    const { name, value } = event.target;
    setValues((currentValues) => ({
      ...currentValues,
      [name]: value,
    }));

    if (errors[name as keyof TravelSearchFormValues]) {
      setErrors((currentErrors) => ({
        ...currentErrors,
        [name]: undefined,
      }));
    }
  };

  const validate = (): FormErrors => {
    const nextErrors: FormErrors = {};
    const adults = Number(values.adultCount);
    const budget = Number(values.budget);

    if (!values.city.trim()) {
      nextErrors.city = 'Enter a destination city.';
    }
    if (!values.startDate) {
      nextErrors.startDate = 'Select a start date.';
    } else if (values.startDate < new Date().toISOString().slice(0, 10)) {
      nextErrors.startDate = 'Start date cannot be in the past.';
    }
    if (!values.endDate) {
      nextErrors.endDate = 'Select an end date.';
    } else if (values.startDate && values.endDate < values.startDate) {
      nextErrors.endDate = 'End date must be on or after the start date.';
    }
    if (!values.adultCount || !Number.isInteger(adults) || adults < 1) {
      nextErrors.adultCount = 'Enter at least 1 adult.';
    }
    if (parseChildAges(values.childAges) === null) {
      nextErrors.childAges = 'Enter child ages from 0 to 17, separated by commas.';
    }
    if (!values.budget || !Number.isFinite(budget) || budget < 0) {
      nextErrors.budget = 'Enter a non-negative budget.';
    }
    if (!values.hasCar) {
      nextErrors.hasCar = 'Select yes or no for car availability.';
    }

    return nextErrors;
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const nextErrors = validate();
    setErrors(nextErrors);

    if (Object.keys(nextErrors).length === 0) {
      onSubmit({
        city: values.city.trim(),
        startDate: values.startDate,
        endDate: values.endDate,
        adultCount: Number(values.adultCount),
        childAges: parseChildAges(values.childAges) ?? [],
        hasCar: values.hasCar === 'yes',
        budget: Number(values.budget),
      });
    }
  };

  return (
    <form className="travel-search-form" onSubmit={handleSubmit} noValidate>
      <div className="travel-search-form__grid">
        <div className="travel-search-form__field travel-search-form__field--wide">
          <label htmlFor="city">Destination City</label>
          <input
            id="city"
            name="city"
            type="text"
            value={values.city}
            onChange={handleChange}
            aria-invalid={Boolean(errors.city)}
            aria-describedby={errors.city ? 'city-error' : undefined}
          />
          {errors.city && <p className="travel-search-form__error" id="city-error">{errors.city}</p>}
        </div>

        <div className="travel-search-form__field">
          <label htmlFor="startDate">Start Date</label>
          <input
            id="startDate"
            name="startDate"
            type="date"
            value={values.startDate}
            onChange={handleChange}
            aria-invalid={Boolean(errors.startDate)}
            aria-describedby={errors.startDate ? 'startDate-error' : undefined}
          />
          {errors.startDate && <p className="travel-search-form__error" id="startDate-error">{errors.startDate}</p>}
        </div>

        <div className="travel-search-form__field">
          <label htmlFor="endDate">End Date</label>
          <input
            id="endDate"
            name="endDate"
            type="date"
            value={values.endDate}
            onChange={handleChange}
            aria-invalid={Boolean(errors.endDate)}
            aria-describedby={errors.endDate ? 'endDate-error' : undefined}
          />
          {errors.endDate && <p className="travel-search-form__error" id="endDate-error">{errors.endDate}</p>}
        </div>

        <div className="travel-search-form__field">
          <label htmlFor="adultCount">Number of Adults</label>
          <input
            id="adultCount"
            name="adultCount"
            type="number"
            min="1"
            value={values.adultCount}
            onChange={handleChange}
            aria-invalid={Boolean(errors.adultCount)}
            aria-describedby={errors.adultCount ? 'adultCount-error' : undefined}
          />
          {errors.adultCount && <p className="travel-search-form__error" id="adultCount-error">{errors.adultCount}</p>}
        </div>

        <div className="travel-search-form__field">
          <label htmlFor="childAges">Children’s ages (comma-separated)</label>
          <input
            id="childAges"
            name="childAges"
            type="text"
            inputMode="numeric"
            placeholder="For example: 4, 8"
            value={values.childAges}
            onChange={handleChange}
            aria-invalid={Boolean(errors.childAges)}
            aria-describedby={errors.childAges ? 'childAges-error' : 'childAges-help'}
          />
          {errors.childAges
            ? <p className="travel-search-form__error" id="childAges-error">{errors.childAges}</p>
            : <p className="travel-search-form__help" id="childAges-help">Leave blank if no children are traveling.</p>}
        </div>

        <div className="travel-search-form__field">
          <label htmlFor="budget">Total Budget (USD)</label>
          <input
            id="budget"
            name="budget"
            type="number"
            min="0"
            step="0.01"
            value={values.budget}
            onChange={handleChange}
            aria-invalid={Boolean(errors.budget)}
            aria-describedby={errors.budget ? 'budget-error' : undefined}
          />
          {errors.budget && <p className="travel-search-form__error" id="budget-error">{errors.budget}</p>}
        </div>
      </div>

      <fieldset className="travel-search-form__radio-group" aria-describedby={errors.hasCar ? 'hasCar-error' : undefined}>
        <legend>Car Availability</legend>
        <label>
          <input type="radio" name="hasCar" value="yes" checked={values.hasCar === 'yes'} onChange={handleChange} />
          Yes
        </label>
        <label>
          <input type="radio" name="hasCar" value="no" checked={values.hasCar === 'no'} onChange={handleChange} />
          No
        </label>
        {errors.hasCar && <p className="travel-search-form__error" id="hasCar-error">{errors.hasCar}</p>}
      </fieldset>

      <button className="travel-search-form__submit" type="submit">Find Attractions</button>
    </form>
  );
}

export default TravelSearchForm;
