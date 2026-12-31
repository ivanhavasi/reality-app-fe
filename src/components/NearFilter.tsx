import React from 'react';
import { Button, Form } from 'react-bootstrap';
import { X } from 'react-bootstrap-icons';
import {
  DEFAULT_NEAR_DISTANCE,
  MaxDistance,
  NEAR_DISTANCE_OPTIONS,
  PLACE_CATEGORIES,
  PLACE_CATEGORY_META,
  PlaceCategory,
} from '../types/places';
import { formatDistance } from '../utils/format';

interface NearFilterProps {
  value: MaxDistance[];
  onChange: (value: MaxDistance[]) => void;
}

const NearFilter: React.FC<NearFilterProps> = ({ value, onChange }) => {
  const unused = PLACE_CATEGORIES.filter(category => !value.some(near => near.category === category));

  return (
    <div className="near-filter">
      <span className="range-label">Close to</span>
      <div className="near-filter-row">
        {value.map(({ category, meters }) => {
          const { label, icon: CategoryIcon } = PLACE_CATEGORY_META[category];
          return (
            <div className="near-filter-item" key={category}>
              <CategoryIcon size={15} />
              <span className="near-filter-label">{label}</span>
              <Form.Select
                size="sm"
                value={meters}
                onChange={e =>
                  onChange(value.map(near => (near.category === category ? { category, meters: Number(e.target.value) } : near)))
                }
                aria-label={`Maximum distance: ${label}`}
              >
                {NEAR_DISTANCE_OPTIONS.map(option => (
                  <option key={option} value={option}>within {formatDistance(option)}</option>
                ))}
              </Form.Select>
              <Button
                variant="ghost"
                size="sm"
                className="btn-icon"
                onClick={() => onChange(value.filter(near => near.category !== category))}
                aria-label={`Remove ${label}`}
              >
                <X size={18} />
              </Button>
            </div>
          );
        })}
        {unused.length > 0 && (
          <Form.Select
            className="near-filter-add"
            value=""
            onChange={e => onChange([...value, { category: e.target.value as PlaceCategory, meters: DEFAULT_NEAR_DISTANCE }])}
            aria-label="Add a place to be close to"
          >
            <option value="" disabled>Add a place…</option>
            {unused.map(category => (
              <option key={category} value={category}>{PLACE_CATEGORY_META[category].label}</option>
            ))}
          </Form.Select>
        )}
      </div>
      {value.length > 0 && (
        <p className="form-text mb-0">
          Straight-line distance to the nearest one. Listings without a known location are hidden.
        </p>
      )}
    </div>
  );
};

export default NearFilter;
