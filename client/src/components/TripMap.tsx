import React, { useEffect, useRef, useState } from 'react';
import { MapPin, Navigation, Star } from 'lucide-react';

interface TripMapProps {
  destination: {
    city: string;
    country: string;
    coordinates?: {
      lat: number;
      lng: number;
    };
  };
  activities: Array<{
    title: string;
    location: {
      name: string;
      address: string;
      coordinates?: {
        lat: number;
        lng: number;
      };
    };
    type: string;
    day: number;
  }>;
  onLocationSelect?: (location: any) => void;
}

declare global {
  interface Window {
    google: any;
    initMap: () => void;
  }
}

export default function TripMap({ destination, activities, onLocationSelect }: TripMapProps) {
  const mapRef = useRef<HTMLDivElement>(null);
  const [map, setMap] = useState<any>(null);
  const [placesService, setPlacesService] = useState<any>(null);
  const [nearbyPlaces, setNearbyPlaces] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState('tourist_attraction');

  const placeCategories = [
    { value: 'tourist_attraction', label: 'Attractions', icon: '🏛️' },
    { value: 'restaurant', label: 'Restaurants', icon: '🍽️' },
    { value: 'lodging', label: 'Hotels', icon: '🏨' },
    { value: 'museum', label: 'Museums', icon: '🏛️' },
    { value: 'park', label: 'Parks', icon: '🌳' },
    { value: 'shopping_mall', label: 'Shopping', icon: '🛍️' }
  ];

  useEffect(() => {
    const loadGoogleMaps = () => {
      if (window.google) {
        initializeMap();
        return;
      }

      // Check if script is already loading
      if (document.querySelector('script[src*="maps.googleapis.com"]')) {
        const checkGoogle = setInterval(() => {
          if (window.google) {
            clearInterval(checkGoogle);
            initializeMap();
          }
        }, 100);
        return;
      }

      // Load Google Maps script
      const script = document.createElement('script');
      script.src = `https://maps.googleapis.com/maps/api/js?key=${process.env.REACT_APP_GOOGLE_MAPS_API_KEY}&libraries=places`;
      script.async = true;
      script.defer = true;
      
      window.initMap = initializeMap;
      script.onload = initializeMap;
      
      document.head.appendChild(script);
    };

    const initializeMap = () => {
      if (!mapRef.current || !window.google) return;

      // Default to destination coordinates or city center
      const center = destination.coordinates || { lat: 35.6762, lng: 139.6503 }; // Default to Tokyo

      const mapInstance = new window.google.maps.Map(mapRef.current, {
        zoom: 13,
        center,
        styles: [
          {
            featureType: 'poi',
            elementType: 'labels',
            stylers: [{ visibility: 'on' }]
          }
        ]
      });

      const placesServiceInstance = new window.google.maps.places.PlacesService(mapInstance);
      
      setMap(mapInstance);
      setPlacesService(placesServiceInstance);
      setIsLoading(false);

      // Add markers for existing activities
      activities.forEach((activity, index) => {
        if (activity.location.coordinates) {
          // Create custom activity marker with day and activity number
          const activityNumber = index + 1;
          const dayNumber = activity.day;
          
          const marker = new window.google.maps.Marker({
            position: activity.location.coordinates,
            map: mapInstance,
            title: activity.title,
            icon: {
              url: `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(`
                <svg width="35" height="45" viewBox="0 0 35 45" xmlns="http://www.w3.org/2000/svg">
                  <path d="M17.5 0C7.835 0 0 7.835 0 17.5c0 9.665 17.5 27.5 17.5 27.5s17.5-17.835 17.5-27.5C35 7.835 27.165 0 17.5 0z" fill="#10B981"/>
                  <circle cx="17.5" cy="17.5" r="12" fill="white"/>
                  <text x="17.5" y="14" text-anchor="middle" font-size="8" font-weight="bold" fill="#10B981">Day ${dayNumber}</text>
                  <text x="17.5" y="23" text-anchor="middle" font-size="10" font-weight="bold" fill="#10B981">#${activityNumber}</text>
                </svg>
              `)}`,
              scaledSize: new window.google.maps.Size(35, 45)
            }
          });

          const infoWindow = new window.google.maps.InfoWindow({
            content: `
              <div class="p-3 min-w-[200px]">
                <div class="flex items-center space-x-2 mb-2">
                  <span class="bg-green-100 text-green-800 text-xs px-2 py-1 rounded">Day ${activity.day}</span>
                  <span class="bg-blue-100 text-blue-800 text-xs px-2 py-1 rounded">Activity #${activityNumber}</span>
                </div>
                <h3 class="font-semibold text-gray-900 mb-1">${activity.title}</h3>
                <p class="text-sm text-gray-600 mb-1">${activity.location.name}</p>
                ${activity.location.address ? `<p class="text-xs text-gray-500 mb-2">${activity.location.address}</p>` : ''}
                ${activity.type ? `<span class="inline-block bg-gray-100 text-gray-700 text-xs px-2 py-1 rounded capitalize">${activity.type}</span>` : ''}
                ${(activity as any).estimatedCost ? `<span class="inline-block bg-yellow-100 text-yellow-800 text-xs px-2 py-1 rounded ml-1">$${(activity as any).estimatedCost}</span>` : ''}
              </div>
            `
          });

          marker.addListener('click', () => {
            infoWindow.open(mapInstance, marker);
          });
        }
      });

      // Add click listener for location selection
      if (onLocationSelect) {
        mapInstance.addListener('click', (event: any) => {
          const clickedLocation = {
            lat: event.latLng.lat(),
            lng: event.latLng.lng()
          };

          // Reverse geocode to get place information
          const geocoder = new window.google.maps.Geocoder();
          geocoder.geocode({ location: clickedLocation }, (results: any, status: any) => {
            if (status === 'OK' && results[0]) {
              const place = results[0];
              onLocationSelect({
                name: place.formatted_address.split(',')[0], // First part as name
                address: place.formatted_address,
                coordinates: clickedLocation,
                place_id: place.place_id
              });
            } else {
              // Fallback if geocoding fails
              onLocationSelect({
                name: 'Selected Location',
                address: `${clickedLocation.lat.toFixed(6)}, ${clickedLocation.lng.toFixed(6)}`,
                coordinates: clickedLocation
              });
            }
          });
        });
      }

      // Search for nearby places
      searchNearbyPlaces(center, placesServiceInstance);
    };

    loadGoogleMaps();
  }, [destination, activities, onLocationSelect]);

  const searchNearbyPlaces = (center: any, service: any) => {
    if (!service) return;

    const request = {
      location: center,
      radius: 5000, // 5km radius
      type: selectedCategory
    };

    service.nearbySearch(request, (results: any[], status: any) => {
      if (status === window.google.maps.places.PlacesServiceStatus.OK && results) {
        const topPlaces = results.slice(0, 10).map(place => ({
          place_id: place.place_id,
          name: place.name,
          rating: place.rating,
          types: place.types,
          vicinity: place.vicinity,
          photos: place.photos,
          geometry: place.geometry,
          price_level: place.price_level
        }));
        setNearbyPlaces(topPlaces);
      }
    });
  };

  const handleCategoryChange = (category: string) => {
    setSelectedCategory(category);
    if (map && placesService && destination.coordinates) {
      searchNearbyPlaces(destination.coordinates, placesService);
    }
  };

  const handlePlaceSelect = (place: any) => {
    if (onLocationSelect) {
      onLocationSelect({
        name: place.name,
        address: place.vicinity,
        coordinates: {
          lat: place.geometry.location.lat(),
          lng: place.geometry.location.lng()
        },
        place_id: place.place_id,
        rating: place.rating,
        types: place.types
      });
    }

    // Center map on selected place
    if (map) {
      map.setCenter(place.geometry.location);
      map.setZoom(15);
    }
  };

  if (!process.env.REACT_APP_GOOGLE_MAPS_API_KEY) {
    return (
      <div className="bg-gray-100 rounded-lg p-8 text-center">
        <MapPin className="mx-auto h-12 w-12 text-gray-400 mb-4" />
        <h3 className="text-lg font-medium text-gray-900 mb-2">Maps Integration</h3>
        <p className="text-sm text-gray-600">
          Add your Google Maps API key to enable interactive maps and place discovery.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Category Filter */}
      <div className="flex flex-wrap gap-2">
        {placeCategories.map(category => (
          <button
            key={category.value}
            onClick={() => handleCategoryChange(category.value)}
            className={`px-3 py-1 rounded-full text-sm flex items-center space-x-1 ${
              selectedCategory === category.value
                ? 'bg-primary-600 text-white'
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            <span>{category.icon}</span>
            <span>{category.label}</span>
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Map */}
        <div className="lg:col-span-2">
          <div className="relative">
            <div
              ref={mapRef}
              className="w-full h-96 rounded-lg border"
              style={{ minHeight: '400px' }}
            />
            {isLoading && (
              <div className="absolute inset-0 bg-gray-100 rounded-lg flex items-center justify-center">
                <div className="text-center">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600 mx-auto mb-2"></div>
                  <p className="text-sm text-gray-600">Loading map...</p>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Nearby Places */}
        <div className="space-y-3">
          <h4 className="font-medium text-gray-900">
            Nearby {placeCategories.find(c => c.value === selectedCategory)?.label}
          </h4>
          <div className="max-h-96 overflow-y-auto space-y-2">
            {nearbyPlaces.map((place, index) => (
              <div
                key={place.place_id}
                className="p-3 border rounded-lg hover:bg-gray-50 cursor-pointer transition-colors"
                onClick={() => handlePlaceSelect(place)}
              >
                <div className="flex justify-between items-start">
                  <div className="flex-1">
                    <h5 className="font-medium text-sm text-gray-900">{place.name}</h5>
                    <p className="text-xs text-gray-600 mt-1">{place.vicinity}</p>
                    {place.rating && (
                      <div className="flex items-center mt-1">
                        <Star className="h-3 w-3 text-yellow-400 fill-current" />
                        <span className="text-xs text-gray-600 ml-1">{place.rating}</span>
                      </div>
                    )}
                  </div>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handlePlaceSelect(place);
                    }}
                    className="text-primary-600 hover:text-primary-700"
                  >
                    <Navigation className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}