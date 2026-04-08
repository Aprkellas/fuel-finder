import { useState, useEffect } from 'react';
import MapView from './components/MapView';
import type { LatLng } from './types';
import './App.css';

const UK_CENTER: LatLng = { lat: 54.5, lng: -2.5 };

function App() {
  const [userLocation, setUserLocation] = useState<LatLng | null>(null);

  useEffect(() => {
    if (!navigator.geolocation) {
      setUserLocation(UK_CENTER);
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setUserLocation({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
        });
      },
      () => {
        setUserLocation(UK_CENTER);
      },
      { enableHighAccuracy: true, timeout: 10000 },
    );
  }, []);

  if (!userLocation) {
    return (
      <div className="loading-screen">
        <div className="spinner" />
        <p>Getting your location...</p>
      </div>
    );
  }

  return <MapView userLocation={userLocation} />;
}

export default App;
