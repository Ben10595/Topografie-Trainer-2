import React, { useState, useRef } from 'react';
import { Location, Category, CATEGORIES } from '../types';
import { Button } from './Button';
import { Plus, Trash2, Edit2, Download, Upload, MapPin, Search } from 'lucide-react';

interface LocationManagerProps {
  locations: Location[];
  onAddLocation: (loc: Omit<Location, 'id'>) => void;
  onUpdateLocation: (id: string, loc: Partial<Location>) => void;
  onDeleteLocation: (id: string) => void;
  onImport: (locations: Location[]) => void;
  onSelectForEdit: (loc: Location | null) => void;
  selectedLocationId: string | null;
  selectionMode: boolean;
  setSelectionMode: (active: boolean) => void;
  pendingCoordinates: { lat: number; lng: number } | null;
}

export const LocationManager: React.FC<LocationManagerProps> = ({
  locations,
  onAddLocation,
  onUpdateLocation,
  onDeleteLocation,
  onImport,
  onSelectForEdit,
  selectedLocationId,
  selectionMode,
  setSelectionMode,
  pendingCoordinates
}) => {
  const [name, setName] = useState('');
  const [category, setCategory] = useState<Category>('Stadt');
  const [filter, setFilter] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Handle coordinates directly from map click or manual entry
  // If editing, these display the selected location's coords
  // If adding new, these display pending map click coords
  
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !pendingCoordinates) return;

    onAddLocation({
      name,
      category,
      lat: pendingCoordinates.lat,
      lng: pendingCoordinates.lng
    });

    // Reset
    setName('');
    setSelectionMode(false);
  };

  const handleExport = () => {
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(locations, null, 2));
    const downloadAnchorNode = document.createElement('a');
    downloadAnchorNode.setAttribute("href", dataStr);
    downloadAnchorNode.setAttribute("download", "orte.json");
    document.body.appendChild(downloadAnchorNode);
    downloadAnchorNode.click();
    downloadAnchorNode.remove();
  };

  const handleImportClick = () => fileInputRef.current?.click();

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const imported = JSON.parse(event.target?.result as string);
        if (Array.isArray(imported)) {
          onImport(imported);
        }
      } catch (err) {
        alert('Fehler beim Importieren der JSON-Datei');
      }
    };
    reader.readAsText(file);
    // Reset value so same file can be selected again
    e.target.value = '';
  };

  const filteredLocations = locations.filter(l => 
    l.name.toLowerCase().includes(filter.toLowerCase()) || 
    l.category.toLowerCase().includes(filter.toLowerCase())
  );

  return (
    <div className="flex flex-col h-full animate-fade-in-up">
      {/* Header */}
      <div className="mb-6 space-y-4">
        <h2 className="text-2xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-blue-400 to-indigo-400">
          Orte verwalten
        </h2>
        
        <div className="flex gap-2">
          <Button variant="secondary" size="sm" onClick={handleExport} icon={<Download size={14} />}>
            Export
          </Button>
          <Button variant="secondary" size="sm" onClick={handleImportClick} icon={<Upload size={14} />}>
            Import
          </Button>
          <input 
            type="file" 
            ref={fileInputRef} 
            onChange={handleFileUpload} 
            className="hidden" 
            accept=".json"
          />
        </div>
      </div>

      {/* Add Form */}
      <div className="glass-panel p-4 rounded-2xl mb-6 relative overflow-hidden group">
        <div className="absolute top-0 left-0 w-1 h-full bg-blue-500 opacity-50"></div>
        <h3 className="text-sm font-semibold text-gray-300 mb-3 uppercase tracking-wider">Neuer Ort</h3>
        
        <form onSubmit={handleSubmit} className="space-y-3">
          <input
            type="text"
            placeholder="Name des Ortes"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full bg-black/20 border border-white/10 rounded-lg px-3 py-2 text-white placeholder-gray-500 focus:outline-none focus:border-blue-500/50 focus:ring-1 focus:ring-blue-500/50 transition-all"
          />
          
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value as Category)}
            className="w-full bg-black/20 border border-white/10 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-blue-500/50"
          >
            {CATEGORIES.map(c => <option key={c} value={c} className="bg-gray-900">{c}</option>)}
          </select>

          <div className="flex items-center justify-between bg-black/20 rounded-lg p-2 border border-white/5">
            <span className="text-xs text-gray-400 font-mono">
              {pendingCoordinates 
                ? `${pendingCoordinates.lat.toFixed(4)}, ${pendingCoordinates.lng.toFixed(4)}`
                : 'Keine Koordinaten'}
            </span>
            <Button 
              type="button" 
              size="sm" 
              variant={selectionMode ? "primary" : "secondary"}
              onClick={() => setSelectionMode(!selectionMode)}
              icon={<MapPin size={14} />}
            >
              {selectionMode ? 'Wähle...' : 'Wählen'}
            </Button>
          </div>

          <Button 
            type="submit" 
            className="w-full" 
            disabled={!name || !pendingCoordinates}
            icon={<Plus size={16} />}
          >
            Ort speichern
          </Button>
        </form>
      </div>

      {/* List */}
      <div className="flex-1 flex flex-col min-h-0">
        <div className="relative mb-3">
          <Search className="absolute left-3 top-2.5 text-gray-500" size={16} />
          <input 
            type="text" 
            placeholder="Suchen..." 
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            className="w-full bg-black/20 border border-white/10 rounded-xl pl-9 pr-3 py-2 text-sm text-white focus:outline-none focus:border-white/20"
          />
        </div>

        <div className="flex-1 overflow-y-auto pr-2 space-y-2">
          {filteredLocations.length === 0 && (
            <div className="text-center py-8 text-gray-500 text-sm">
              Keine Orte gefunden.
            </div>
          )}
          
          {filteredLocations.map(loc => (
            <div 
              key={loc.id}
              className="glass-panel p-3 rounded-xl flex items-center justify-between group hover:bg-white/10 transition-colors"
            >
              <div className="min-w-0">
                <div className="font-medium text-white truncate">{loc.name}</div>
                <div className="text-xs text-gray-400 flex items-center gap-2">
                  <span className={`w-2 h-2 rounded-full ${
                    loc.category === 'Stadt' ? 'bg-red-400' :
                    loc.category === 'Fluss' ? 'bg-blue-400' :
                    loc.category === 'Gebirge' ? 'bg-yellow-400' :
                    'bg-green-400'
                  }`}></span>
                  {loc.category}
                </div>
              </div>
              <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                {/* Simplified for this demo: Clicking edit just logs or centers map */}
                <button 
                  onClick={() => onSelectForEdit(loc)}
                  className="p-1.5 hover:bg-white/10 rounded text-blue-300 transition-colors"
                  title="Auf Karte zeigen"
                >
                  <MapPin size={14} />
                </button>
                <button 
                  onClick={() => onDeleteLocation(loc.id)}
                  className="p-1.5 hover:bg-red-500/20 rounded text-red-300 transition-colors"
                  title="Löschen"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};