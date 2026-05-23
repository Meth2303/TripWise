import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMutation, useQueryClient } from 'react-query';
import axios from 'axios';
import toast from 'react-hot-toast';
import { ArrowLeft } from 'lucide-react';

export default function CreateTrip() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    destination: {
      city: '',
      country: ''
    },
    dates: {
      startDate: '',
      endDate: ''
    }
  });

  const createTripMutation = useMutation(
    (tripData: any) => axios.post('/api/trips', tripData),
    {
      onSuccess: (response) => {
        queryClient.invalidateQueries('trips');
        toast.success('Trip created successfully!');
        navigate(`/trips/${response.data._id}`);
      },
      onError: (error: any) => {
        toast.error(error.response?.data?.message || 'Failed to create trip');
      }
    }
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    createTripMutation.mutate(formData);
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    
    if (name.includes('.')) {
      const [parent, child, grandchild] = name.split('.');
      setFormData(prev => ({
        ...prev,
        [parent]: {
          ...(prev as any)[parent],
          [child]: grandchild ? {
            ...((prev as any)[parent] as any)[child],
            [grandchild]: value
          } : value
        }
      }));
    } else {
      setFormData(prev => ({ ...prev, [name]: value }));
    }
  };

  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="mb-8">
        <button
          onClick={() => navigate('/')}
          className="flex items-center space-x-2 text-gray-600 hover:text-gray-900 mb-4"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to trips</span>
        </button>
        <h1 className="text-3xl font-bold text-gray-900">Create New Trip</h1>
        <p className="text-gray-600 mt-2">Plan your next adventure with friends</p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="card">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Basic Information</h2>
          
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Trip Name *
              </label>
              <input
                type="text"
                name="name"
                required
                className="input"
                placeholder="e.g., Tokyo Adventure 2024"
                value={formData.name}
                onChange={handleInputChange}
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Description
              </label>
              <textarea
                name="description"
                rows={3}
                className="input"
                placeholder="Tell us about your trip..."
                value={formData.description}
                onChange={handleInputChange}
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  City *
                </label>
                <input
                  type="text"
                  name="destination.city"
                  required
                  className="input"
                  placeholder="Tokyo"
                  value={formData.destination.city}
                  onChange={handleInputChange}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Country *
                </label>
                <input
                  type="text"
                  name="destination.country"
                  required
                  className="input"
                  placeholder="Japan"
                  value={formData.destination.country}
                  onChange={handleInputChange}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Start Date *
                </label>
                <input
                  type="date"
                  name="dates.startDate"
                  required
                  className="input"
                  value={formData.dates.startDate}
                  onChange={handleInputChange}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  End Date *
                </label>
                <input
                  type="date"
                  name="dates.endDate"
                  required
                  className="input"
                  value={formData.dates.endDate}
                  onChange={handleInputChange}
                />
              </div>
            </div>
          </div>
        </div>



        <div className="flex justify-end space-x-4">
          <button
            type="button"
            onClick={() => navigate('/')}
            className="btn btn-secondary"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={createTripMutation.isLoading}
            className="btn btn-primary disabled:opacity-50"
          >
            {createTripMutation.isLoading ? 'Creating...' : 'Create Trip'}
          </button>
        </div>
      </form>
    </div>
  );
}