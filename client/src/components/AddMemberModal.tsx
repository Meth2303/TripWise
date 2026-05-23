import React, { useState } from 'react';
import { useMutation, useQueryClient } from 'react-query';
import axios from 'axios';
import toast from 'react-hot-toast';
import { X, UserPlus } from 'lucide-react';

interface AddMemberModalProps {
  isOpen: boolean;
  onClose: () => void;
  tripId: string;
}

export default function AddMemberModal({ isOpen, onClose, tripId }: AddMemberModalProps) {
  const [email, setEmail] = useState('');
  const queryClient = useQueryClient();

  const addMemberMutation = useMutation(
    (memberData: { email: string }) => 
      axios.post(`/api/trips/${tripId}/members`, memberData),
    {
      onSuccess: () => {
        queryClient.invalidateQueries(['trip', tripId]);
        toast.success('Member added successfully!');
        setEmail('');
        onClose();
      },
      onError: (error: any) => {
        toast.error(error.response?.data?.message || 'Failed to add member');
      }
    }
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) {
      toast.error('Please enter an email address');
      return;
    }
    addMemberMutation.mutate({ email: email.trim() });
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg p-6 w-full max-w-md mx-4">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-lg font-semibold text-gray-900">Add Trip Member</h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Email Address
            </label>
            <input
              type="email"
              required
              className="input"
              placeholder="friend@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
            <p className="text-xs text-gray-500 mt-1">
              The person must have a TripWise account with this email address.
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
              disabled={addMemberMutation.isLoading}
              className="btn btn-primary flex items-center space-x-2 disabled:opacity-50"
            >
              <UserPlus className="h-4 w-4" />
              <span>
                {addMemberMutation.isLoading ? 'Adding...' : 'Add Member'}
              </span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}