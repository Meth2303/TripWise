import React, { useState, useEffect } from 'react';
import { useMutation, useQueryClient } from 'react-query';
import axios from 'axios';
import toast from 'react-hot-toast';
import { X, Calendar, Clock, MapPin, Search } from 'lucide-react';
import { format, addDays, differenceInDays } from 'date-fns';

interface AddActivityModalProps {
  isOpen: boolean;
  onClose: () => void;
  tripId: string;
  tripStartDate: string;
  tripEndDate: string;
  tripMembers: Array<{ user: { _id: string; name: string } }>;
  selectedLocation?: {
    name: string;
    address: string;
    coordinates: { lat: number; lng: number };
    place_id?: string;
  };
}

export default function AddActivityModal({ 
  isOpen, 
  onClose, 
  tripId, 
  tripStartDate, 
  tripEndDate,
  tripMembers,
  selectedLocation 
}: AddActivityModalProps) {
  const [formData, setFormData] = useState({
    day: 1,
    time: '',
    title: '',
    description: '',
    location: {
      name: '',
      address: '',
      coordinates: {
        lat: 0,
        lng: 0
      }
    },
    type: 'activity',
    estimatedCost: '',
    participants: [] as string[]
  });

  const [showPlaceSearch, setShowPlaceSearch] = useState(false);
  const [placeSearchResults, setPlaceSearchResults] = useState<any[]>([]);

  // Auto-fill location if selected from map
  useEffect(() => {
    if (selectedLocation && isOpen) {
      setFormData(prev => ({
        ...prev,
        location: selectedLocation
      }));
    }
  }, [selectedLocation, isOpen]);

  const queryClient = useQueryClient();

  // Calculate trip days
  const startDate = new Date(tripStartDate);
  const endDate = new Date(tripEndDate);
  const tripDays = differenceInDays(endDate, startDate) + 1;

  const updateItineraryMutation = useMutation(
    (itineraryData: any) => 
      axios.put(`/api/trips/${tripId}/itinerary`, itineraryData),
    {
      onSuccess: () => {
        queryClient.invalidateQueries(['trip', tripId]);
        toast.success('Activity added successfully!');
        resetForm();
        onClose();
      },
      onError: (error: any) => {
        toast.error(error.response?.data?.message || 'Failed to add activity');
      }
    }
  );

  const resetForm = () => {
    setFormData({
      day: 1,
      time: '',
      title: '',
      description: '',
      location: {
        name: '',
        address: '',
        coordinates: { lat: 0, lng: 0 }
      },
      type: 'activity',
      estimatedCost: '',
      participants: []
    });
    setShowPlaceSearch(false);
    setPlaceSearchResults([]);
  };

  const handleParticipantToggle = (userId: string) => {
    setFormData(prev => ({
      ...prev,
      participants: prev.participants.includes(userId)
        ? prev.participants.filter(id => id !== userId)
        : [...prev.participants, userId]
    }));
  };

  const searchPlaces = async (query: string) => {
    if (!query.trim() || !window.google) return;

    const service = new window.google.maps.places.PlacesService(document.createElement('div'));
    const request = {
      query: `${query} ${tripStartDate}`, // Include trip location context
      fields: ['place_id', 'name', 'formatted_address', 'geometry', 'rating', 'types']
    };

    service.textSearch(request, (results: any, status: any) => {
      if (status === window.google.maps.places.PlacesServiceStatus.OK && results) {
        setPlaceSearchResults(results.slice(0, 5));
      }
    });
  };

  const handlePlaceSelect = (place: any) => {
    setFormData(prev => ({
      ...prev,
      title: prev.title || place.name,
      location: {
        name: place.name,
        address: place.formatted_address,
        coordinates: {
          lat: place.geometry.location.lat(),
          lng: place.geometry.location.lng()
        }
      }
    }));
    setShowPlaceSearch(false);
    setPlaceSearchResults([]);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.title.trim()) {
      toast.error('Please enter an activity title');
      return;
    }

    // Get current trip data to update itinerary
    const currentTrip = queryClient.getQueryData(['trip', tripId]) as any;
    const currentItinerary = currentTrip?.itinerary || [];

    // Find or create the day entry
    let dayEntry = currentItinerary.find((item: any) => item.day === formData.day);
    if (!dayEntry) {
      dayEntry = {
        day: formData.day,
        date: addDays(startDate, formData.day - 1),
        activities: []
      };
      currentItinerary.push(dayEntry);
    }

    // Add the new activity
    const newActivity = {
      time: formData.time,
      title: formData.title.trim(),
      description: formData.description.trim(),
      location: {
        name: formData.location.name.trim(),
        address: formData.location.address.trim()
      },
      type: formData.type,
      estimatedCost: parseFloat(formData.estimatedCost) || 0,
      participants: formData.participants
    };

    dayEntry.activities.push(newActivity);

    // Sort itinerary by day
    currentItinerary.sort((a: any, b: any) => a.day - b.day);

    updateItineraryMutation.mutate({ itinerary: currentItinerary });
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg p-6 w-full max-w-lg mx-4 max-h-[90vh] overflow-y-auto">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-lg font-semibold text-gray-900">Add Activity</h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Trip Day *
              </label>
              <select
                className="input"
                value={formData.day}
                onChange={(e) => setFormData(prev => ({ ...prev, day: parseInt(e.target.value) }))}
              >
                {Array.from({ length: tripDays }, (_, i) => i + 1).map(day => (
                  <option key={day} value={day}>
                    Day {day} - {format(addDays(startDate, day - 1), 'MMM d')}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Time
              </label>
              <input
                type="time"
                className="input"
                value={formData.time}
                onChange={(e) => setFormData(prev => ({ ...prev, time: e.target.value }))}
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Activity Title *
            </label>
            <input
              type="text"
              required
              className="input"
              placeholder="e.g., Visit Tokyo Tower"
              value={formData.title}
              onChange={(e) => setFormData(prev => ({ ...prev, title: e.target.value }))}
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Description
            </label>
            <textarea
              className="input"
              rows={2}
              placeholder="Optional details about the activity"
              value={formData.description}
              onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Location
            </label>
            <div className="relative">
              <div className="flex space-x-2">
                <input
                  type="text"
                  className="input flex-1"
                  placeholder="Search for a place or click on map..."
                  value={formData.location.name}
                  onChange={(e) => {
                    setFormData(prev => ({ 
                      ...prev, 
                      location: { ...prev.location, name: e.target.value }
                    }));
                    if (e.target.value.length > 2) {
                      searchPlaces(e.target.value);
                      setShowPlaceSearch(true);
                    }
                  }}
                  onFocus={() => {
                    if (placeSearchResults.length > 0) {
                      setShowPlaceSearch(true);
                    }
                  }}
                />
                <button
                  type="button"
                  onClick={() => {
                    if (formData.location.name) {
                      searchPlaces(formData.location.name);
                      setShowPlaceSearch(true);
                    }
                  }}
                  className="btn btn-secondary flex items-center space-x-1"
                >
                  <Search className="h-4 w-4" />
                </button>
              </div>
              
              {selectedLocation && (
                <div className="mt-2 p-2 bg-green-50 border border-green-200 rounded text-sm">
                  <div className="flex items-center space-x-1 text-green-700">
                    <MapPin className="h-3 w-3" />
                    <span>Location selected from map</span>
                  </div>
                </div>
              )}

              {/* Place Search Results */}
              {showPlaceSearch && placeSearchResults.length > 0 && (
                <div className="absolute z-10 w-full mt-1 bg-white border rounded-lg shadow-lg max-h-60 overflow-y-auto">
                  {placeSearchResults.map((place) => (
                    <button
                      key={place.place_id}
                      type="button"
                      onClick={() => handlePlaceSelect(place)}
                      className="w-full text-left px-3 py-2 hover:bg-gray-50 border-b last:border-b-0"
                    >
                      <div className="flex items-start space-x-2">
                        <MapPin className="h-4 w-4 text-gray-400 mt-1 flex-shrink-0" />
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-gray-900 truncate">{place.name}</p>
                          <p className="text-xs text-gray-600 truncate">{place.formatted_address}</p>
                          {place.rating && (
                            <p className="text-xs text-yellow-600 mt-1">★ {place.rating}</p>
                          )}
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
            {formData.location.address && (
              <p className="text-xs text-gray-500 mt-1">{formData.location.address}</p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Type
              </label>
              <select
                className="input"
                value={formData.type}
                onChange={(e) => setFormData(prev => ({ ...prev, type: e.target.value }))}
              >
                <option value="activity">Activity</option>
                <option value="accommodation">Accommodation</option>
                <option value="restaurant">Restaurant</option>
                <option value="transport">Transportation</option>
                <option value="other">Other</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Estimated Cost ($)
              </label>
              <input
                type="number"
                min="0"
                step="0.01"
                className="input"
                placeholder="0.00"
                value={formData.estimatedCost}
                onChange={(e) => setFormData(prev => ({ ...prev, estimatedCost: e.target.value }))}
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Participants ({formData.participants.length} selected)
            </label>
            <div className="space-y-2 max-h-32 overflow-y-auto border rounded-lg p-3">
              <label className="flex items-center space-x-2">
                <input
                  type="checkbox"
                  checked={formData.participants.length === tripMembers.length}
                  onChange={(e) => {
                    if (e.target.checked) {
                      setFormData(prev => ({ 
                        ...prev, 
                        participants: tripMembers.map(member => member.user._id) 
                      }));
                    } else {
                      setFormData(prev => ({ ...prev, participants: [] }));
                    }
                  }}
                  className="rounded border-gray-300 text-primary-600 focus:ring-primary-500"
                />
                <span className="text-sm font-medium text-gray-700">Everyone</span>
              </label>
              <hr className="my-2" />
              {tripMembers.map((member) => (
                <label key={member.user._id} className="flex items-center space-x-2">
                  <input
                    type="checkbox"
                    checked={formData.participants.includes(member.user._id)}
                    onChange={() => handleParticipantToggle(member.user._id)}
                    className="rounded border-gray-300 text-primary-600 focus:ring-primary-500"
                  />
                  <span className="text-sm text-gray-700">{member.user.name}</span>
                </label>
              ))}
            </div>
            <p className="text-xs text-gray-500 mt-1">
              Select who will participate in this activity. This helps with expense splitting later.
            </p>
          </div>

          <div className="flex justify-end space-x-3 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="btn btn-secondary"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={updateItineraryMutation.isLoading}
              className="btn btn-primary flex items-center space-x-2 disabled:opacity-50"
            >
              <Calendar className="h-4 w-4" />
              <span>
                {updateItineraryMutation.isLoading ? 'Adding...' : 'Add Activity'}
              </span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}