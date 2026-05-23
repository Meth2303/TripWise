import React from 'react';
import { format } from 'date-fns';
import { X, User, DollarSign, Users, Calendar, Tag, MapPin, FileText, Trash2 } from 'lucide-react';

interface ExpenseDetailModalProps {
  expense: any;
  isOpen: boolean;
  onClose: () => void;
  onDelete: (expenseId: string) => void;
}

export default function ExpenseDetailModal({
  expense,
  isOpen,
  onClose,
  onDelete
}: ExpenseDetailModalProps) {
  if (!isOpen || !expense) return null;

  const handleDelete = () => {
    if (window.confirm('Are you sure you want to delete this expense? This action cannot be undone.')) {
      onDelete(expense._id);
      onClose();
    }
  };

  const totalSplits = expense.splits.reduce((sum: number, split: any) => sum + split.amount, 0);

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg w-full max-w-2xl mx-4 max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="sticky top-0 flex justify-between items-start p-6 border-b bg-white">
          <div className="flex-1">
            <h2 className="text-2xl font-bold text-gray-900">{expense.title}</h2>
            <p className="text-sm text-gray-500 mt-1">{expense.description}</p>
          </div>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 p-1"
          >
            <X className="h-6 w-6" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-6">
          {/* Amount Section */}
          <div className="bg-blue-50 rounded-lg p-4 border border-blue-200">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600 flex items-center space-x-2">
                  <DollarSign className="h-4 w-4" />
                  <span>Total Amount</span>
                </p>
              </div>
              <p className="text-3xl font-bold text-blue-600">${expense.amount.toFixed(2)}</p>
            </div>
          </div>

          {/* Who Paid */}
          <div>
            <div className="flex items-center space-x-2 mb-3">
              <User className="h-5 w-5 text-gray-600" />
              <h3 className="text-lg font-semibold text-gray-900">Paid By</h3>
            </div>
            <div className="bg-gray-50 rounded-lg p-4 flex items-center space-x-3">
              <div className="w-10 h-10 bg-primary-600 rounded-full flex items-center justify-center">
                <span className="text-white font-medium">
                  {expense.paidBy.name.charAt(0)}
                </span>
              </div>
              <div>
                <p className="font-medium text-gray-900">{expense.paidBy.name}</p>
                <p className="text-sm text-gray-600">paid ${expense.amount.toFixed(2)}</p>
              </div>
            </div>
          </div>

          {/* Split Details */}
          <div>
            <div className="flex items-center space-x-2 mb-3">
              <Users className="h-5 w-5 text-gray-600" />
              <h3 className="text-lg font-semibold text-gray-900">Split Among</h3>
              <span className="text-sm text-gray-500">({expense.splits.length} people)</span>
            </div>
            <div className="space-y-2">
              {expense.splits.map((split: any, index: number) => (
                <div key={index} className="flex items-center justify-between bg-gray-50 p-3 rounded-lg">
                  <div className="flex items-center space-x-3">
                    <div className="w-8 h-8 bg-primary-100 rounded-full flex items-center justify-center">
                      <span className="text-primary-600 font-medium text-sm">
                        {split.user.name.charAt(0)}
                      </span>
                    </div>
                    <div>
                      <p className="font-medium text-gray-900">{split.user.name}</p>
                      <p className="text-xs text-gray-500">
                        {split.percentage && `${split.percentage.toFixed(1)}%`}
                        {split.percentage && split.amount && ' • '}
                        ${split.amount.toFixed(2)}
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="font-semibold text-gray-900">${split.amount.toFixed(2)}</p>
                  </div>
                </div>
              ))}
            </div>
            {totalSplits !== expense.amount && (
              <div className="mt-3 p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
                <p className="text-sm text-yellow-800">
                  ⚠️ Split total (${totalSplits.toFixed(2)}) differs from amount (${expense.amount.toFixed(2)})
                </p>
              </div>
            )}
          </div>

          {/* Details Grid */}
          <div className="grid grid-cols-2 gap-4">
            {/* Category */}
            <div>
              <div className="flex items-center space-x-2 mb-2">
                <Tag className="h-4 w-4 text-gray-600" />
                <label className="text-sm font-medium text-gray-600">Category</label>
              </div>
              <div className="px-3 py-2 bg-gray-50 rounded-lg">
                <p className="text-gray-900 capitalize font-medium">{expense.category}</p>
              </div>
            </div>

            {/* Date */}
            <div>
              <div className="flex items-center space-x-2 mb-2">
                <Calendar className="h-4 w-4 text-gray-600" />
                <label className="text-sm font-medium text-gray-600">Date</label>
              </div>
              <div className="px-3 py-2 bg-gray-50 rounded-lg">
                <p className="text-gray-900 font-medium">
                  {format(new Date(expense.date), 'MMM d, yyyy')}
                </p>
              </div>
            </div>

            {/* Split Type */}
            <div>
              <label className="text-sm font-medium text-gray-600 block mb-2">Split Type</label>
              <div className="px-3 py-2 bg-gray-50 rounded-lg">
                <p className="text-gray-900 capitalize font-medium">{expense.splitType}</p>
              </div>
            </div>

            {/* Currency */}
            <div>
              <label className="text-sm font-medium text-gray-600 block mb-2">Currency</label>
              <div className="px-3 py-2 bg-gray-50 rounded-lg">
                <p className="text-gray-900 font-medium">{expense.currency}</p>
              </div>
            </div>
          </div>

          {/* Location */}
          {expense.location && (
            <div>
              <div className="flex items-center space-x-2 mb-2">
                <MapPin className="h-4 w-4 text-gray-600" />
                <label className="text-sm font-medium text-gray-600">Location</label>
              </div>
              <div className="px-3 py-2 bg-gray-50 rounded-lg">
                <p className="text-gray-900">{expense.location}</p>
              </div>
            </div>
          )}

          {/* Notes */}
          {expense.notes && (
            <div>
              <div className="flex items-center space-x-2 mb-2">
                <FileText className="h-4 w-4 text-gray-600" />
                <label className="text-sm font-medium text-gray-600">Notes</label>
              </div>
              <div className="px-3 py-2 bg-gray-50 rounded-lg">
                <p className="text-gray-900 whitespace-pre-wrap">{expense.notes}</p>
              </div>
            </div>
          )}

          {/* Action Buttons */}
          <div className="flex gap-3 pt-4 border-t">
            <button
              onClick={onClose}
              className="flex-1 px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-900 rounded-lg transition font-medium"
            >
              Close
            </button>
            <button
              onClick={handleDelete}
              className="flex-1 px-4 py-2 bg-red-50 hover:bg-red-100 text-red-600 rounded-lg transition font-medium flex items-center justify-center space-x-2"
            >
              <Trash2 className="h-4 w-4" />
              <span>Delete Expense</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
