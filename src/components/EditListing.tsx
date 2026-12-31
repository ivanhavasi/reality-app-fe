import React, { useState } from 'react';
import { Button, Col, Form, InputGroup, Modal, Row, Spinner } from 'react-bootstrap';
import { ListingCorrection, RealEstate } from '../types/realEstate';
import {
  BUILDING_TYPE_META,
  BuildingType,
  ENABLED_BUILDING_TYPES,
  HOUSE_SUB_TYPE_LABELS,
  LAND_SUB_TYPE_LABELS,
  SIZE_LABEL,
  supportedTransaction,
  TRANSACTION_TYPE_LABELS,
  TRANSACTION_TYPES,
} from '../types/property';
import { correctRealEstate } from '../services/RealEstateService';
import { PRAGUE_CENTER } from '../utils/map';
import AreaMap from './AreaMap';
import { Segmented } from './ui';

type PositionSource = 'address' | 'pin';

interface EditListingProps {
  listing: RealEstate;
  onSaved: (listing: RealEstate) => void;
  onCancel: () => void;
}

interface NumberFieldProps {
  id: string;
  label: string;
  unit: string;
  value: string;
  onChange: (value: string) => void;
  min?: number;
  required?: boolean;
  hint?: string;
}

const NumberField: React.FC<NumberFieldProps> = ({ id, label, unit, value, onChange, min = 0, required = true, hint }) => (
  <Form.Group controlId={id}>
    <Form.Label>{label}</Form.Label>
    <InputGroup>
      <Form.Control
        type="number"
        inputMode="decimal"
        step="any"
        min={min}
        value={value}
        onChange={e => onChange(e.target.value)}
        required={required}
      />
      <InputGroup.Text>{unit}</InputGroup.Text>
    </InputGroup>
    {hint && <Form.Text>{hint}</Form.Text>}
  </Form.Group>
);

const toText = (value: number | null | undefined) => (value == null ? '' : String(value));

const EditListing: React.FC<EditListingProps> = ({ listing, onSaved, onCancel }) => {
  const { locality } = listing;
  const storedPin: [number, number] | null =
    locality.latitude != null && locality.longitude != null ? [locality.latitude, locality.longitude] : null;
  const duplicates = listing.duplicates || [];

  const [street, setStreet] = useState(locality.street ?? '');
  const [streetNumber, setStreetNumber] = useState(locality.streetNumber ?? '');
  const [district, setDistrict] = useState(locality.district ?? '');
  const [city, setCity] = useState(locality.city);
  const [pin, setPin] = useState<[number, number]>(storedPin ?? PRAGUE_CENTER);
  const [chosenSource, setChosenSource] = useState<PositionSource | null>(null);

  const [name, setName] = useState(listing.name);
  const [buildingType, setBuildingType] = useState(listing.mainCategory);
  const [transactionType, setTransactionType] = useState(listing.transactionType);
  const [subCategory, setSubCategory] = useState(listing.subCategory ?? '');
  const [size, setSize] = useState(toText(listing.sizeInM2));
  const [landSize, setLandSize] = useState(toText(listing.landSizeInM2));
  const [price, setPrice] = useState(toText(listing.price));
  const [duplicatePrices, setDuplicatePrices] = useState(duplicates.map(duplicate => toText(duplicate.price)));
  const [description, setDescription] = useState(listing.description ?? '');

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const addressChanged =
    street !== (locality.street ?? '') || district !== (locality.district ?? '') || city !== locality.city;
  // a new address moves the listing, unless the admin decides otherwise
  const positionSource = chosenSource ?? (addressChanged || !storedPin ? 'address' : 'pin');

  const currency = listing.currency === 'CZK' ? 'Kč' : listing.currency;
  const subTypeLabels = buildingType === 'LAND' ? LAND_SUB_TYPE_LABELS : HOUSE_SUB_TYPE_LABELS;

  const changeBuildingType = (type: BuildingType) => {
    setBuildingType(type);
    setTransactionType(supportedTransaction(type, transactionType));
    setSubCategory(type === listing.mainCategory ? listing.subCategory ?? '' : '');
  };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    const usesPin = positionSource === 'pin';
    const correction: ListingCorrection = {
      name,
      description: description || null,
      price: Number(price),
      duplicatePrices: duplicatePrices.map(Number),
      sizeInM2: Number(size),
      landSizeInM2: buildingType === 'HOUSE' && landSize ? Number(landSize) : null,
      mainCategory: buildingType,
      subCategory: subCategory || null,
      transactionType,
      locality: {
        city,
        district: district || null,
        street: street || null,
        streetNumber: streetNumber || null,
        latitude: usesPin ? pin[0] : null,
        longitude: usesPin ? pin[1] : null,
      },
    };

    setSaving(true);
    setError(null);
    try {
      onSaved(await correctRealEstate(listing.id, correction));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save the listing');
      setSaving(false);
    }
  };

  return (
    <>
      <Modal.Header closeButton>
        <Modal.Title>Edit listing</Modal.Title>
      </Modal.Header>

      <Modal.Body>
        <Form id="edit-listing-form" onSubmit={save}>
          <div className="form-section-label">Address</div>
          <Row className="g-3">
            <Col xs={8}>
              <Form.Group controlId="edit-street">
                <Form.Label>Street</Form.Label>
                <Form.Control value={street} onChange={e => setStreet(e.target.value)} />
              </Form.Group>
            </Col>
            <Col xs={4}>
              <Form.Group controlId="edit-street-number">
                <Form.Label>Number</Form.Label>
                <Form.Control value={streetNumber} onChange={e => setStreetNumber(e.target.value)} />
              </Form.Group>
            </Col>
            <Col sm={6}>
              <Form.Group controlId="edit-district">
                <Form.Label>City part</Form.Label>
                <Form.Control value={district} onChange={e => setDistrict(e.target.value)} placeholder="e.g. Karlín" />
              </Form.Group>
            </Col>
            <Col sm={6}>
              <Form.Group controlId="edit-city">
                <Form.Label>City</Form.Label>
                <Form.Control value={city} onChange={e => setCity(e.target.value)} required />
              </Form.Group>
            </Col>
            <Col xs={12}>
              <Form.Label as="div">Position on the map</Form.Label>
              <Segmented
                ariaLabel="Position on the map"
                block
                value={positionSource}
                onChange={setChosenSource}
                options={[
                  { value: 'address', label: 'Find by street' },
                  { value: 'pin', label: 'Pin on the map' },
                ]}
              />
              {positionSource === 'pin' ? (
                <div className="mt-3">
                  <AreaMap center={pin} onCenterChange={setPin} zoom={storedPin ? 15 : 11} />
                  <Form.Text>Click the map or drag the pin.</Form.Text>
                </div>
              ) : (
                <Form.Text>
                  Placed on the street when you save, not at the exact building. Use the pin when the street can't be found.
                </Form.Text>
              )}
            </Col>
          </Row>

          <div className="form-section-label mt-4">Price</div>
          <Row className="g-3">
            <Col sm={6}>
              <NumberField
                id="edit-price"
                label={duplicates.length > 0 ? `Price on ${listing.provider}` : 'Price'}
                unit={currency}
                value={price}
                onChange={setPrice}
                hint="0 means price on request."
              />
            </Col>
            {duplicates.map((duplicate, index) => (
              <Col sm={6} key={index}>
                <NumberField
                  id={`edit-price-${index}`}
                  label={`Price on ${duplicate.provider}`}
                  unit={currency}
                  value={duplicatePrices[index]}
                  onChange={value => setDuplicatePrices(prices => prices.map((old, i) => (i === index ? value : old)))}
                />
              </Col>
            ))}
          </Row>

          <div className="form-section-label mt-4">Property</div>
          <Row className="g-3">
            <Col xs={12}>
              <Form.Group controlId="edit-name">
                <Form.Label>Title</Form.Label>
                <Form.Control value={name} onChange={e => setName(e.target.value)} required />
              </Form.Group>
            </Col>
            <Col sm={6}>
              <Form.Label as="div">Type</Form.Label>
              <Segmented
                ariaLabel="Property type"
                block
                value={buildingType}
                onChange={changeBuildingType}
                options={ENABLED_BUILDING_TYPES.map(type => ({ value: type, label: BUILDING_TYPE_META[type].label }))}
              />
            </Col>
            <Col sm={6}>
              <Form.Label as="div">Transaction</Form.Label>
              <Segmented
                ariaLabel="Transaction"
                block
                value={transactionType}
                onChange={setTransactionType}
                options={TRANSACTION_TYPES[buildingType].map(type => ({ value: type, label: TRANSACTION_TYPE_LABELS[type] }))}
              />
            </Col>
            <Col sm={6}>
              <Form.Group controlId="edit-sub-category">
                <Form.Label>{buildingType === 'APARTMENT' ? 'Layout' : buildingType === 'HOUSE' ? 'House type' : 'Plot type'}</Form.Label>
                {buildingType === 'APARTMENT' ? (
                  <Form.Control value={subCategory} onChange={e => setSubCategory(e.target.value)} placeholder="e.g. 2+kk" />
                ) : (
                  <Form.Select value={subCategory} onChange={e => setSubCategory(e.target.value)}>
                    <option value="">Unknown</option>
                    {Object.entries(subTypeLabels).map(([value, label]) => (
                      <option key={value} value={value}>{label}</option>
                    ))}
                  </Form.Select>
                )}
              </Form.Group>
            </Col>
            <Col sm={6}>
              <NumberField id="edit-size" label={SIZE_LABEL[buildingType]} unit="m²" min={1} value={size} onChange={setSize} />
            </Col>
            {buildingType === 'HOUSE' && (
              <Col sm={6}>
                <NumberField
                  id="edit-land-size"
                  label="Plot area"
                  unit="m²"
                  min={1}
                  value={landSize}
                  onChange={setLandSize}
                  required={false}
                />
              </Col>
            )}
            <Col xs={12}>
              <Form.Group controlId="edit-description">
                <Form.Label>Description</Form.Label>
                <Form.Control as="textarea" rows={4} value={description} onChange={e => setDescription(e.target.value)} />
              </Form.Group>
            </Col>
          </Row>

          <p className="form-text mt-4 mb-0">
            Price per m², comparison with the area and nearby places are recalculated. Your changes stay when the portal is
            read again, and nobody is notified about them.
          </p>
        </Form>
      </Modal.Body>

      <Modal.Footer>
        {error && <div className="text-negative me-auto" role="alert">{error}</div>}
        <Button variant="outline-secondary" onClick={onCancel} disabled={saving}>
          Cancel
        </Button>
        <Button variant="primary" type="submit" form="edit-listing-form" disabled={saving}>
          {saving && <Spinner animation="border" size="sm" className="text-reset" />}
          {saving ? 'Saving…' : 'Save'}
        </Button>
      </Modal.Footer>
    </>
  );
};

export default EditListing;
