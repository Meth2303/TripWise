import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from 'react-query';
import axios from 'axios';
import { format } from 'date-fns';
import toast from 'react-hot-toast';
import { MapPin, Calendar, Users, Plus, MoreVertical, Trash2, Settings } from 'lucide-react';

interface Trip {
  _id: string;
  name: string;
  description: string;
  destination: {
    city: string;
    country: string;
  };
  dates: {
    startDate: string;
    endDate: string;
  };
  coverImage: string;
  organizer: {
    name: string;
  };
  members: Array<{
    user: {
      name: string;
    };
  }>;
}

export default function Dashboard() {
  const [showDropdown, setShowDropdown] = useState<string | null>(null);
  const queryClient = useQueryClient();

  const { data: trips, isLoading } = useQuery('trips', async () => {
    const response = await axios.get('/api/trips');
    return response.data;
  });

  const deleteTripMutation = useMutation(
    (tripId: string) => axios.delete(`/api/trips/${tripId}`),
    {
      onSuccess: () => {
        queryClient.invalidateQueries('trips');
        toast.success('Trip deleted successfully');
        setShowDropdown(null);
      },
      onError: (error: any) => {
        toast.error(error.response?.data?.message || 'Failed to delete trip');
      }
    }
  );

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Your Trips</h1>
          <p className="text-gray-600 mt-2">Plan, track, and split expenses for your adventures</p>
        </div>
        <Link to="/trips/new" className="btn btn-primary flex items-center space-x-2">
          <Plus className="h-4 w-4" />
          <span>Create Trip</span>
        </Link>
      </div>

      {trips?.length === 0 ? (
        <div className="text-center py-12">
          <MapPin className="mx-auto h-12 w-12 text-gray-400" />
          <h3 className="mt-2 text-sm font-medium text-gray-900">No trips yet</h3>
          <p className="mt-1 text-sm text-gray-500">Get started by creating your first trip.</p>
          <div className="mt-6">
            <Link to="/trips/new" className="btn btn-primary">
              Create your first trip
            </Link>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {trips?.map((trip: Trip) => (
            <div key={trip._id} className="card hover:shadow-lg transition-shadow duration-200 relative">
              {/* Trip Options Dropdown */}
              <div className="absolute top-4 right-4 z-10">
                <button
                  onClick={(e) => {
                    e.preventDefault();
                    setShowDropdown(showDropdown === trip._id ? null : trip._id);
                  }}
                  className="p-2 bg-white/80 backdrop-blur-sm rounded-full hover:bg-white/90 transition-colors"
                >
                  <MoreVertical className="h-4 w-4 text-gray-600" />
                </button>
                
                {showDropdown === trip._id && (
                  <div className="absolute right-0 mt-2 w-48 bg-white rounded-md shadow-lg py-1 z-20 border">
                    <Link
                      to={`/trips/${trip._id}`}
                      className="flex items-center space-x-2 px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                      onClick={() => setShowDropdown(null)}
                    >
                      <Settings className="h-4 w-4" />
                      <span>Manage Trip</span>
                    </Link>
                    <button
                      onClick={(e) => {
                        e.preventDefault();
                        if (window.confirm(`Are you sure you want to delete "${trip.name}"? This action cannot be undone.`)) {
                          deleteTripMutation.mutate(trip._id);
                        }
                      }}
                      className="flex items-center space-x-2 px-4 py-2 text-sm text-red-600 hover:bg-red-50 w-full text-left"
                    >
                      <Trash2 className="h-4 w-4" />
                      <span>Delete Trip</span>
                    </button>
                  </div>
                )}
              </div>

              <Link to={`/trips/${trip._id}`} className="block">
                <div className="aspect-w-16 aspect-h-9 mb-4">
                  {trip.coverImage ? (
                    <img
                      src={trip.coverImage}
                      alt={trip.name}
                      className="w-full h-48 object-cover rounded-lg"
                    />
                  ) : (
                    <div className="w-full h-48 bg-gradient-to-br from-primary-400 to-primary-600 rounded-lg flex items-center justify-center">
                      <MapPin className="h-12 w-12 text-white" />
                    </div>
                  )}
                </div>
                
                <h3 className="text-lg font-semibold text-gray-900 mb-2">{trip.name}</h3>
                
                <div className="space-y-2 text-sm text-gray-600">
                  <div className="flex items-center space-x-2">
                    <MapPin className="h-4 w-4" />
                    <span>{trip.destination.city}, {trip.destination.country}</span>
                  </div>
                  
                  <div className="flex items-center space-x-2">
                    <Calendar className="h-4 w-4" />
                    <span>
                      {format(new Date(trip.dates.startDate), 'MMM d')} - {format(new Date(trip.dates.endDate), 'MMM d, yyyy')}
                    </span>
                  </div>
                  
                  <div className="flex items-center space-x-2">
                    <Users className="h-4 w-4" />
                    <span>{trip.members.length} members</span>
                  </div>
                </div>
                
                <div className="mt-4 pt-4 border-t border-gray-200">
                  <p className="text-xs text-gray-500">
                    Organized by {trip.organizer.name}
                  </p>
                </div>
              </Link>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}