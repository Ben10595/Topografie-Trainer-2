import React, { useState, useEffect } from 'react';
import { LocationManager } from './components/LocationManager';
import { MapQuiz } from './components/MapQuiz';
import { Location, QuizState, CATEGORIES } from './types';
import { Button } from './components/Button';
import { PlayCircle } from 'lucide-react';

// Initial Mock Data
const INITIAL_LOCATIONS: Location[] = [
  { id: '1', name: 'Berlin', category: 'Stadt', lat: 52.5200, lng: 13.4050 },
  { id: '2', name: 'München', category: 'Stadt', lat: 48.1351, lng: 11.5820 },
  { id: '3', name: 'Zugspitze', category: 'Gebirge', lat: 47.4211, lng: 10.9854 },
  { id: '4', name: 'Rhein (Köln)', category: 'Fluss', lat: 50.9375, lng: 6.9603 },
  { id: '5', name: 'Sylt', category: 'Land', lat: 54.9138, lng: 8.3283 },
];

function App() {
  // --- Global State ---
  const [locations, setLocations] = useState<Location[]>(() => {
    const saved = localStorage.getItem('topografie_locations');
    return saved ? JSON.parse(saved) : INITIAL_LOCATIONS;
  });

  const [mode, setMode] = useState<'manager' | 'quiz'>('manager');
  
  // Manager State
  const [selectionMode, setSelectionMode] = useState(false);
  const [pendingCoordinates, setPendingCoordinates] = useState<{lat: number, lng: number} | null>(null);
  const [selectedLocationId, setSelectedLocationId] = useState<string | null>(null);

  // Quiz State
  const [quizState, setQuizState] = useState<QuizState>({
    isActive: false,
    queue: [],
    currentLocationIndex: 0,
    results: [],
    phase: 'question'
  });

  // --- Effects ---
  useEffect(() => {
    localStorage.setItem('topografie_locations', JSON.stringify(locations));
  }, [locations]);

  // --- Handlers: Location Management ---
  
  const handleAddLocation = (newLoc: Omit<Location, 'id'>) => {
    const locWithId = { ...newLoc, id: crypto.randomUUID() };
    setLocations(prev => [...prev, locWithId]);
    setPendingCoordinates(null);
  };

  const handleDeleteLocation = (id: string) => {
    setLocations(prev => prev.filter(l => l.id !== id));
    if (selectedLocationId === id) setSelectedLocationId(null);
  };

  const handleUpdateLocation = (id: string, updates: Partial<Location>) => {
    setLocations(prev => prev.map(l => l.id === id ? { ...l, ...updates } : l));
  };

  const handleImport = (imported: Location[]) => {
    setLocations(prev => [...prev, ...imported]);
  };

  const handleStartQuiz = () => {
    if (locations.length === 0) {
      alert("Bitte erst Orte hinzufügen!");
      return;
    }
    // Shuffle locations
    const shuffled = [...locations].sort(() => 0.5 - Math.random());
    setQuizState({
      isActive: true,
      queue: shuffled,
      currentLocationIndex: 0,
      results: [],
      phase: 'question'
    });
    setMode('quiz');
  };

  const handleExitQuiz = () => {
    setMode('manager');
    setQuizState(prev => ({ ...prev, isActive: false }));
  };

  const handleCoordinateSelect = (lat: number, lng: number) => {
    setPendingCoordinates({ lat, lng });
    // If we are just editing coords for an existing place, we could do that here, 
    // but for now we focus on the "Add" flow.
  };

  const selectedLocation = locations.find(l => l.id === selectedLocationId) || null;

  return (
    <div className="w-full h-screen bg-gradient-to-br from-[#0d1117] via-[#161b22] to-[#1a1f27] text-gray-200 overflow-hidden relative">
      
      {/* Background ambient glow */}
      <div className="absolute top-0 left-0 w-full h-full overflow-hidden pointer-events-none z-0">
        <div className="absolute -top-[20%] -left-[10%] w-[60%] h-[60%] bg-blue-600/10 rounded-full blur-[120px]"></div>
        <div className="absolute top-[40%] right-[-10%] w-[40%] h-[40%] bg-indigo-600/10 rounded-full blur-[100px]"></div>
      </div>

      <div className="relative z-10 w-full h-full flex p-4 gap-4">
        
        {/* Left Panel: Location Manager (Hidden in Quiz Mode) */}
        <div 
          className={`
            transition-all duration-500 ease-[cubic-bezier(0.4,0,0.2,1)]
            ${mode === 'quiz' ? '-translate-x-[110%] w-0 opacity-0 absolute' : 'w-[400px] opacity-100'}
            flex-shrink-0 flex flex-col
          `}
        >
          {/* Header */}
          <div className="mb-6 flex items-center gap-3">
             <div className="w-10 h-10 bg-gradient-to-tr from-blue-500 to-indigo-600 rounded-xl flex items-center justify-center shadow-lg shadow-blue-500/20">
               <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3.055 11H5a2 2 0 012 2v1a2 2 0 002 2 2 2 0 012 2v2.945M8 3.935V5.5A2.5 2.5 0 0010.5 8h.5a2 2 0 012 2 2 2 0 104 0 2 2 0 012-2h1.064M15 20.488V18a2 2 0 012-2h3.064M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
               </svg>
             </div>
             <h1 className="text-xl font-bold tracking-tight text-white">Topografie Trainer</h1>
          </div>

          <LocationManager 
            locations={locations}
            onAddLocation={handleAddLocation}
            onUpdateLocation={handleUpdateLocation}
            onDeleteLocation={handleDeleteLocation}
            onImport={handleImport}
            onSelectForEdit={(loc) => setSelectedLocationId(loc?.id || null)}
            selectedLocationId={selectedLocationId}
            selectionMode={selectionMode}
            setSelectionMode={setSelectionMode}
            pendingCoordinates={pendingCoordinates}
          />
          
          <div className="mt-4">
            <Button 
              className="w-full h-14 text-lg font-bold shadow-blue-900/20" 
              onClick={handleStartQuiz}
              icon={<PlayCircle size={24} />}
            >
              Quiz Starten
            </Button>
            <div className="text-center text-xs text-gray-500 mt-2">
              {locations.length} Orte verfügbar
            </div>
          </div>
        </div>

        {/* Right Panel: Map & Quiz (Full screen in Quiz Mode) */}
        <div className={`
          flex-1 transition-all duration-500 ease-[cubic-bezier(0.4,0,0.2,1)] relative
          ${mode === 'quiz' ? 'w-full' : ''}
        `}>
          <MapQuiz 
            locations={locations}
            mode={mode}
            quizState={quizState}
            setQuizState={setQuizState}
            onExitQuiz={handleExitQuiz}
            selectionMode={selectionMode}
            onCoordinatesSelected={handleCoordinateSelect}
            selectedLocation={selectedLocation}
            pendingCoordinates={pendingCoordinates}
          />
        </div>

      </div>
    </div>
  );
}

export default App;