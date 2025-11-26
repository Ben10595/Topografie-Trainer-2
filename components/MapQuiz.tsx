import React, { useEffect, useState, useMemo } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMapEvents, useMap } from 'react-leaflet';
import L from 'leaflet';
import { Location, QuizState, QuizResult } from '../types';
import { calculateDistance, formatDistance, calculateScore } from '../utils/geo';
import { Button } from './Button';
import { ArrowRight, Trophy, XCircle, CheckCircle, Target } from 'lucide-react';

// --- Custom Icons using DivIcon for SVG rendering ---
const createIcon = (color: string, size = 30) => L.divIcon({
  className: 'custom-marker',
  html: `<svg viewBox="0 0 24 24" fill="${color}" stroke="white" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path><circle cx="12" cy="10" r="3"></circle></svg>`,
  iconSize: [size, size],
  iconAnchor: [size / 2, size],
  popupAnchor: [0, -size]
});

const Icons = {
  Default: createIcon('#3b82f6'), // Blue
  Correct: createIcon('#22c55e'), // Green
  Wrong: createIcon('#ef4444'),   // Red
  UserGuess: createIcon('#f59e0b') // Amber/Orange
};

// --- Sub-components for Map Logic ---

// Helper to handle map clicks based on mode
const MapEvents = ({ 
  mode, 
  onLocationSelect, 
  onQuizGuess 
}: { 
  mode: 'manager' | 'quiz', 
  onLocationSelect: (lat: number, lng: number) => void,
  onQuizGuess: (lat: number, lng: number) => void
}) => {
  useMapEvents({
    click(e) {
      if (mode === 'manager') {
        onLocationSelect(e.latlng.lat, e.latlng.lng);
      } else if (mode === 'quiz') {
        onQuizGuess(e.latlng.lat, e.latlng.lng);
      }
    },
  });
  return null;
};

// Helper to update map view smoothly
const MapUpdater = ({ center, zoom }: { center?: [number, number], zoom?: number }) => {
  const map = useMap();
  useEffect(() => {
    if (center) map.flyTo(center, zoom || map.getZoom(), { duration: 1.5 });
  }, [center, zoom, map]);
  return null;
};

interface MapQuizProps {
  locations: Location[];
  mode: 'manager' | 'quiz';
  quizState: QuizState;
  setQuizState: React.Dispatch<React.SetStateAction<QuizState>>;
  onExitQuiz: () => void;
  // Manager Props
  selectionMode: boolean;
  onCoordinatesSelected: (lat: number, lng: number) => void;
  selectedLocation: Location | null;
  pendingCoordinates: { lat: number, lng: number } | null;
}

export const MapQuiz: React.FC<MapQuizProps> = ({
  locations,
  mode,
  quizState,
  setQuizState,
  onExitQuiz,
  selectionMode,
  onCoordinatesSelected,
  selectedLocation,
  pendingCoordinates
}) => {
  // Map State
  const [mapCenter, setMapCenter] = useState<[number, number]>([51.1657, 10.4515]); // Germany Center
  const [mapZoom, setMapZoom] = useState(6);

  // --- Quiz Logic ---

  const handleQuizGuess = (lat: number, lng: number) => {
    if (quizState.phase !== 'question') return;

    const currentLoc = quizState.queue[quizState.currentLocationIndex];
    const distance = calculateDistance(lat, lng, currentLoc.lat, currentLoc.lng);
    const points = calculateScore(distance);

    const result: QuizResult = {
      locationId: currentLoc.id,
      distance,
      guessLat: lat,
      guessLng: lng,
      points
    };

    setQuizState(prev => ({
      ...prev,
      results: [...prev.results, result],
      phase: 'result'
    }));

    // Zoom to show both points
    // (Leaflet's fitBounds would be better here, but flyTo is simpler for this structure)
  };

  const handleNextQuestion = () => {
    if (quizState.currentLocationIndex >= quizState.queue.length - 1) {
      setQuizState(prev => ({ ...prev, phase: 'summary' }));
    } else {
      setQuizState(prev => ({
        ...prev,
        currentLocationIndex: prev.currentLocationIndex + 1,
        phase: 'question'
      }));
      // Reset view to Germany
      setMapCenter([51.1657, 10.4515]);
      setMapZoom(6);
    }
  };

  // --- Derived State for Rendering ---

  const currentQuizLoc = quizState.isActive ? quizState.queue[quizState.currentLocationIndex] : null;
  const currentResult = quizState.phase === 'result' ? quizState.results[quizState.results.length - 1] : null;

  // Sync map center with selected location in Manager Mode
  useEffect(() => {
    if (mode === 'manager' && selectedLocation) {
      setMapCenter([selectedLocation.lat, selectedLocation.lng]);
      setMapZoom(12);
    }
  }, [selectedLocation, mode]);

  // --- Render Helpers ---

  const renderQuizOverlay = () => {
    if (quizState.phase === 'summary') {
      const totalScore = quizState.results.reduce((acc, r) => acc + r.points, 0);
      const avgDist = quizState.results.reduce((acc, r) => acc + r.distance, 0) / quizState.results.length;

      return (
        <div className="absolute inset-0 z-[1000] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-fade-in-up">
          <div className="glass-panel p-8 rounded-3xl max-w-md w-full text-center border-t border-white/20 shadow-2xl">
            <div className="w-20 h-20 bg-gradient-to-br from-yellow-400 to-orange-500 rounded-full flex items-center justify-center mx-auto mb-6 shadow-lg shadow-orange-500/20">
              <Trophy size={40} className="text-white" />
            </div>
            <h2 className="text-3xl font-bold text-white mb-2">Quiz Beendet!</h2>
            <p className="text-gray-400 mb-8">Hier ist deine Auswertung</p>
            
            <div className="grid grid-cols-2 gap-4 mb-8">
              <div className="bg-white/5 p-4 rounded-2xl border border-white/5">
                <div className="text-2xl font-bold text-blue-400">{totalScore}</div>
                <div className="text-xs text-gray-500 uppercase tracking-wider">Punkte</div>
              </div>
              <div className="bg-white/5 p-4 rounded-2xl border border-white/5">
                <div className="text-2xl font-bold text-emerald-400">{formatDistance(avgDist)}</div>
                <div className="text-xs text-gray-500 uppercase tracking-wider">Ø Distanz</div>
              </div>
            </div>

            <Button onClick={onExitQuiz} className="w-full">Zurück zum Dashboard</Button>
          </div>
        </div>
      );
    }

    if (quizState.phase === 'result' && currentResult && currentQuizLoc) {
      return (
        <div className="absolute top-24 left-1/2 -translate-x-1/2 z-[1000] animate-scale-in">
          <div className="glass-panel px-8 py-6 rounded-2xl flex flex-col items-center gap-4 shadow-2xl border-white/20 bg-black/40 backdrop-blur-xl">
            <div className="text-center">
              <div className="text-sm text-gray-400 mb-1">Entfernung</div>
              <div className="text-4xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-emerald-400">
                {formatDistance(currentResult.distance)}
              </div>
              <div className="text-sm font-medium text-blue-300 mt-1">+{currentResult.points} Punkte</div>
            </div>
            <Button onClick={handleNextQuestion} icon={<ArrowRight size={18} />}>
              Weiter
            </Button>
          </div>
        </div>
      );
    }

    // Active Question HUD
    if (quizState.phase === 'question' && currentQuizLoc) {
      return (
        <div className="absolute top-8 left-1/2 -translate-x-1/2 z-[1000] w-full max-w-lg px-4 animate-fade-in-up">
          <div className="glass-panel px-6 py-4 rounded-2xl flex items-center justify-between shadow-lg border-white/10 bg-black/60 backdrop-blur-xl">
            <div>
              <div className="text-xs text-blue-400 font-bold uppercase tracking-widest mb-1">
                Frage {quizState.currentLocationIndex + 1} von {quizState.queue.length}
              </div>
              <div className="text-xl text-white font-medium">
                Wo liegt <span className="font-bold text-blue-200">{currentQuizLoc.name}</span>?
              </div>
            </div>
            <Button variant="danger" size="sm" onClick={onExitQuiz}>Abbrechen</Button>
          </div>
        </div>
      );
    }
    
    return null;
  };

  return (
    <div className="relative w-full h-full overflow-hidden rounded-3xl shadow-2xl border border-white/10">
      
      {mode === 'quiz' && renderQuizOverlay()}

      <MapContainer 
        center={mapCenter} 
        zoom={mapZoom} 
        className="w-full h-full bg-[#1a1f27]"
        zoomControl={false}
      >
        <MapUpdater center={mapCenter} zoom={mapZoom} />
        
        {/* German OpenStreetMap Tiles */}
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://tile.openstreetmap.de/{z}/{x}/{y}.png"
        />

        <MapEvents 
          mode={mode} 
          onLocationSelect={(lat, lng) => {
             if(selectionMode) onCoordinatesSelected(lat, lng);
          }}
          onQuizGuess={handleQuizGuess}
        />

        {/* --- Markers Rendering --- */}

        {/* Manager Mode: Show all locations or pending selection */}
        {mode === 'manager' && (
          <>
            {/* Pending Click Marker */}
            {selectionMode && pendingCoordinates && (
              <Marker position={[pendingCoordinates.lat, pendingCoordinates.lng]} icon={Icons.UserGuess} />
            )}

            {/* Existing Locations */}
            {!selectionMode && locations.map(loc => (
               <Marker key={loc.id} position={[loc.lat, loc.lng]} icon={Icons.Default}>
                 <Popup className="glass-popup">
                   <div className="font-bold">{loc.name}</div>
                   <div className="text-xs opacity-70">{loc.category}</div>
                 </Popup>
               </Marker>
            ))}
            
            {/* Highlight Selected for Edit */}
            {selectedLocation && !selectionMode && (
              <Marker position={[selectedLocation.lat, selectedLocation.lng]} icon={Icons.Correct} zIndexOffset={1000} />
            )}
          </>
        )}

        {/* Quiz Mode Markers */}
        {mode === 'quiz' && quizState.phase === 'result' && currentResult && currentQuizLoc && (
          <>
            {/* Where user clicked */}
            <Marker position={[currentResult.guessLat, currentResult.guessLng]} icon={Icons.UserGuess}>
               <Popup>Dein Tipp</Popup>
            </Marker>

            {/* Where it actually is */}
            <Marker position={[currentQuizLoc.lat, currentQuizLoc.lng]} icon={Icons.Correct}>
              <Popup>Richtige Position: {currentQuizLoc.name}</Popup>
            </Marker>

            {/* Line between them could be drawn with a Polyline if requested, 
                but keeping it clean for now per requirements */}
          </>
        )}

      </MapContainer>

      {/* Map Control Hints for Manager */}
      {mode === 'manager' && selectionMode && (
        <div className="absolute bottom-6 left-1/2 -translate-x-1/2 z-[900] animate-bounce">
          <div className="bg-blue-600 text-white px-4 py-2 rounded-full shadow-lg text-sm font-medium flex items-center gap-2">
            <Target size={16} />
            Klicke auf die Karte um die Position zu wählen
          </div>
        </div>
      )}
    </div>
  );
};