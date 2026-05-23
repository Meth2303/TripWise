import React, { useState, useEffect } from 'react';
import { useMutation, useQueryClient } from 'react-query';
import axios from 'axios';
import toast from 'react-hot-toast';
import { X, Receipt } from 'lucide-react';
import { useSocket } from '../contexts/SocketContext';

interface AddExpenseModalProps {
  isOpen: boolean;
  onClose: () => void;
  tripId: string;
  tripMembers: Array<{ user: { _id: string; name: string } }>;
}

interface SplitMember {
  userId: string;
  name: string;
  amount: number;
  percentage: number;
}

export default function AddExpenseModal({ isOpen, onClose, tripId, tripMembers }: AddExpenseModalProps) {
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    amount: '',
    category: 'food',
    paidBy: tripMembers[0]?.user._id || '',
    splitType: 'equal',
    selectedMembers: tripMembers.map(member => member.user._id)
  });

  const [splits, setSplits] = useState<SplitMember[]>(
    tripMembers.map(member => ({
      userId: member.user._id,
      name: member.user.name,
      amount: 0,
      percentage: 0
    }))
  );

  const queryClient = useQueryClient();
  const { socket } = useSocket();

  const addExpenseMutation = useMutation(
    (expenseData: any) => axios.post('/api/expenses', expenseData),
    {
      onSuccess: (response) => {
        // Invalidate queries to refresh data
        queryClient.invalidateQueries(['expenses', tripId]);
        queryClient.invalidateQueries(['balance', tripId]);
        
        toast.success('Expense added successfully!');
        resetForm();
        onClose();
      },
      onError: (error: any) => {
        toast.error(error.response?.data?.message || 'Failed to add expense');
      }
    }
  );

  const resetForm = () => {
    setFormData({
      title: '',
      description: '',
      amount: '',
      category: 'food',
      paidBy: tripMembers[0]?.user._id || '',
      splitType: 'equal',
      selectedMembers: tripMembers.map(member => member.user._id)
    });
    setSplits(tripMembers.map(member => ({
      userId: member.user._id,
      name: member.user.name,
      amount: 0,
      percentage: 0
    })));
  };

  // Calculate splits when amount or split type changes
  useEffect(() => {
    const amount = parseFloat(formData.amount) || 0;
    const selectedSplits = splits.filter(split => 
      formData.selectedMembers.includes(split.userId)
    );

    if (amount > 0 && selectedSplits.length > 0) {
      if (formData.splitType === 'equal') {
        const equalAmount = amount / selectedSplits.length;
        const equalPercentage = 100 / selectedSplits.length;
        
        setSplits(prev => prev.map(split => ({
          ...split,
          amount: formData.selectedMembers.includes(split.userId) ? equalAmount : 0,
          percentage: formData.selectedMembers.includes(split.userId) ? equalPercentage : 0
        })));
      }
    }
  }, [formData.amount, formData.splitType, formData.selectedMembers]);

  const updateSplitAmount = (userId: string, amount: number) => {
    setSplits(prev => prev.map(split => 
      split.userId === userId ? { ...split, amount } : split
    ));
  };

  const updateSplitPercentage = (userId: string, percentage: number) => {
    const totalAmount = parseFloat(formData.amount) || 0;
    setSplits(prev => prev.map(split => 
      split.userId === userId 
        ? { ...split, percentage, amount: (totalAmount * percentage) / 100 }
        : split
    ));
  };

  const getTotalSplitAmount = () => {
    return splits
      .filter(split => formData.selectedMembers.includes(split.userId))
      .reduce((sum, split) => sum + split.amount, 0);
  };

  const getTotalSplitPercentage = () => {
    return splits
      .filter(split => formData.selectedMembers.includes(split.userId))
      .reduce((sum, split) => sum + split.percentage, 0);
  };

  const isValidSplit = () => {
    const totalAmount = parseFloat(formData.amount) || 0;
    const splitTotal = getTotalSplitAmount();
    return Math.abs(totalAmount - splitTotal) < 0.01; // Allow for small rounding differences
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.title.trim() || !formData.amount || formData.selectedMembers.length === 0) {
      toast.error('Please fill in all required fields');
      return;
    }

    if (!formData.paidBy) {
      toast.error('Please select who paid for this expense');
      return;
    }

    if (!isValidSplit()) {
      toast.error('Split amounts must add up to the total expense amount');
      return;
    }

    const expenseSplits = splits
      .filter(split => formData.selectedMembers.includes(split.userId))
      .map(split => ({
        user: split.userId,
        amount: split.amount,
        percentage: split.percentage
      }));

    const expenseData = {
      trip: tripId,
      title: formData.title.trim(),
      description: formData.description.trim(),
      amount: parseFloat(formData.amount),
      category: formData.category,
      paidBy: formData.paidBy,
      splitType: formData.splitType,
      splits: expenseSplits
    };

    addExpenseMutation.mutate(expenseData);
  };

  const handleMemberToggle = (userId: string) => {
    setFormData(prev => ({
      ...prev,
      selectedMembers: prev.selectedMembers.includes(userId)
        ? prev.selectedMembers.filter(id => id !== userId)
        : [...prev.selectedMembers, userId]
    }));
  };

  const selectedSplits = splits.filter(split => 
    formData.selectedMembers.includes(split.userId)
  );

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg p-6 w-full max-w-lg mx-4 max-h-[90vh] overflow-y-auto">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-lg font-semibold text-gray-900">Add Expense</h2>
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
              Expense Title *
            </label>
            <input
              type="text"
              required
              className="input"
              placeholder="e.g., Dinner at restaurant"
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
              placeholder="Optional details about the expense"
              value={formData.description}
              onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Amount ($) *
              </label>
              <input
                type="number"
                required
                min="0"
                step="0.01"
                className="input"
                placeholder="0.00"
                value={formData.amount}
                onChange={(e) => setFormData(prev => ({ ...prev, amount: e.target.value }))}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Category
              </label>
              <select
                className="input"
                value={formData.category}
                onChange={(e) => setFormData(prev => ({ ...prev, category: e.target.value }))}
              >
                <option value="food">Food & Dining</option>
                <option value="accommodation">Accommodation</option>
                <option value="transport">Transportation</option>
                <option value="activities">Activities</option>
                <option value="shopping">Shopping</option>
                <option value="other">Other</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Paid By *
            </label>
            <select
              className="input"
              value={formData.paidBy}
              onChange={(e) => setFormData(prev => ({ ...prev, paidBy: e.target.value }))}
              required
            >
              <option value="">Select who paid</option>
              {tripMembers.map((member) => (
                <option key={member.user._id} value={member.user._id}>
                  {member.user.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Split Type
            </label>
            <select
              className="input"
              value={formData.splitType}
              onChange={(e) => setFormData(prev => ({ ...prev, splitType: e.target.value }))}
            >
              <option value="equal">Split Equally</option>
              <option value="percentage">By Percentage</option>
              <option value="custom">Custom Amounts</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Split Between ({formData.selectedMembers.length} people)
            </label>
            <div className="space-y-2 max-h-32 overflow-y-auto border rounded-lg p-3">
              {tripMembers.map((member) => (
                <label key={member.user._id} className="flex items-center space-x-2">
                  <input
                    type="checkbox"
                    checked={formData.selectedMembers.includes(member.user._id)}
                    onChange={() => handleMemberToggle(member.user._id)}
                    className="rounded border-gray-300 text-primary-600 focus:ring-primary-500"
                  />
                  <span className="text-sm text-gray-700 flex-1">{member.user.name}</span>
                  {formData.paidBy === member.user._id && (
                    <span className="text-xs bg-green-100 text-green-800 px-2 py-1 rounded">
                      Paid
                    </span>
                  )}
                </label>
              ))}
            </div>
          </div>

          {/* Split Details */}
          {formData.selectedMembers.length > 0 && parseFloat(formData.amount) > 0 && (
            <div className="border rounded-lg p-4 bg-gray-50">
              <div className="flex justify-between items-center mb-3">
                <h4 className="font-medium text-gray-900">Split Details</h4>
                <div className="text-sm text-gray-600">
                  Total: ${getTotalSplitAmount().toFixed(2)} / ${formData.amount}
                  {!isValidSplit() && (
                    <span className="text-red-600 ml-2">⚠️ Amounts don't match</span>
                  )}
                </div>
              </div>
              
              <div className="space-y-2">
                {selectedSplits.map((split) => (
                  <div key={split.userId} className="flex items-center space-x-3">
                    <span className="text-sm font-medium text-gray-700 w-20 truncate">
                      {split.name}
                    </span>
                    
                    {formData.splitType === 'equal' && (
                      <div className="flex-1 text-sm text-gray-600">
                        ${split.amount.toFixed(2)} ({split.percentage.toFixed(1)}%)
                      </div>
                    )}
                    
                    {formData.splitType === 'custom' && (
                      <div className="flex-1">
                        <input
                          type="number"
                          min="0"
                          step="0.01"
                          className="input text-sm py-1"
                          placeholder="0.00"
                          value={split.amount || ''}
                          onChange={(e) => updateSplitAmount(split.userId, parseFloat(e.target.value) || 0)}
                        />
                      </div>
                    )}
                    
                    {formData.splitType === 'percentage' && (
                      <div className="flex-1 flex items-center space-x-2">
                        <input
                          type="number"
                          min="0"
                          max="100"
                          step="0.1"
                          className="input text-sm py-1 w-20"
                          placeholder="0"
                          value={split.percentage || ''}
                          onChange={(e) => updateSplitPercentage(split.userId, parseFloat(e.target.value) || 0)}
                        />
                        <span className="text-sm text-gray-600">% = ${split.amount.toFixed(2)}</span>
                      </div>
                    )}
                  </div>
                ))}
              </div>
              
              {formData.splitType === 'percentage' && (
                <div className="mt-2 text-sm text-gray-600">
                  Total percentage: {getTotalSplitPercentage().toFixed(1)}% / 100%
                </div>
              )}
            </div>
          )}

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
              disabled={addExpenseMutation.isLoading}
              className="btn btn-primary flex items-center space-x-2 disabled:opacity-50"
            >
              <Receipt className="h-4 w-4" />
              <span>
                {addExpenseMutation.isLoading ? 'Adding...' : 'Add Expense'}
              </span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}