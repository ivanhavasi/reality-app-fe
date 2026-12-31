import React, { useEffect, useMemo, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Circle, MapContainer, Marker, useMap, useMapEvents } from 'react-leaflet';
import { applyMapStyle, locationPinIcon, MapStyle } from '../utils/map';
import MapStyleSwitch, { useMapStyle } from './MapStyleSwitch';

type Center = [number, number];

interface AreaMapProps {
  center: Center;
  // without it the map shows only the pin
  radiusInMeters?: number;
  // without it the map only shows the area
  onCenterChange?: (center: Center) => void;
  height?: number;
  // where picking starts
  zoom?: number;
}

const round = (value: number) => Math.round(value * 1e6) / 1e6;

const toCenter = (latLng: L.LatLng): Center => {
  const { lat, lng } = latLng.wrap();
  return [round(lat), round(lng)];
};

const TileStyle: React.FC<{ style: MapStyle }> = ({ style }) => {
  const map = useMap();
  const layerRef = useRef<L.TileLayer | null>(null);
  const appliedRef = useRef<MapStyle | null>(null);
  useEffect(() => {
    layerRef.current = applyMapStyle(map, layerRef.current, appliedRef.current, style);
    appliedRef.current = style;
  }, [map, style]);
  return null;
};

const MapBehaviour: React.FC<{ onPick?: (center: Center) => void }> = ({ onPick }) => {
  const map = useMapEvents({
    click: e => onPick?.(toCenter(e.latlng)),
  });

  useEffect(() => {
    // wheel zoom only once the map is clicked, so scrolling the modal or page over it still scrolls
    const enableWheel = () => map.scrollWheelZoom.enable();
    const disableWheel = () => map.scrollWheelZoom.disable();
    map.on('focus', enableWheel).on('blur', disableWheel);
    // a map created in an opening modal measures 0 px and keeps grey tiles until told its size
    const observer = new ResizeObserver(() => map.invalidateSize());
    observer.observe(map.getContainer());
    return () => {
      map.off('focus', enableWheel).off('blur', disableWheel);
      observer.disconnect();
    };
  }, [map]);

  return null;
};

// only zooms out, when a larger radius no longer fits, so the view the user picked is kept otherwise
const KeepAreaInView: React.FC<{ center: Center; radiusInMeters: number }> = ({ center, radiusInMeters }) => {
  const map = useMap();
  const centerRef = useRef(center);
  centerRef.current = center;
  useEffect(() => {
    const bounds = L.latLng(centerRef.current).toBounds(radiusInMeters * 2);
    if (!map.getSize().x || map.getBounds().contains(bounds)) return;
    map.setView(centerRef.current, Math.min(map.getZoom(), map.getBoundsZoom(bounds, false, L.point(32, 32))));
  }, [map, radiusInMeters]);
  return null;
};

const AreaMap: React.FC<AreaMapProps> = ({ center, radiusInMeters, onCenterChange, height = 280, zoom = 11 }) => {
  const [mapStyle, setMapStyle] = useMapStyle();
  const pin = useMemo(locationPinIcon, []);
  const editable = !!onCenterChange;
  // picking starts from a Prague-wide view by default, a saved area is shown fitted
  const initialView = editable || radiusInMeters === undefined
    ? { center, zoom }
    : { bounds: L.latLng(center).toBounds(radiusInMeters * 2), boundsOptions: { padding: [16, 16] as L.PointTuple } };

  return (
    <div className="map-frame">
      <div className="map-container" style={{ height }}>
        <MapContainer
          {...initialView}
          style={{ height: '100%', width: '100%' }}
          scrollWheelZoom={false}
          doubleClickZoom={!editable}
        >
          <TileStyle style={mapStyle} />
          <MapBehaviour onPick={onCenterChange} />
          {radiusInMeters !== undefined && (
            <>
              <KeepAreaInView center={center} radiusInMeters={radiusInMeters} />
              <Circle
                center={center}
                radius={radiusInMeters}
                className="area-circle"
                weight={2}
                fillOpacity={0.12}
                interactive={false}
              />
            </>
          )}
          <Marker
            position={center}
            icon={pin}
            draggable={editable}
            interactive={editable}
            keyboard={false}
            eventHandlers={onCenterChange && { drag: e => onCenterChange(toCenter(e.target.getLatLng())) }}
          />
        </MapContainer>
        <MapStyleSwitch value={mapStyle} onChange={setMapStyle} />
      </div>
    </div>
  );
};

export default AreaMap;
