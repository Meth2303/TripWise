import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from 'react-query';
import axios from 'axios';
import toast from 'react-hot-toast';
import { 
  Plus, Check, X, Edit2, Trash2, User, 
  Package, AlertCircle, CheckCircle2 
} from 'lucide-react';

interface PackingListManagerProps {
  tripId: string;
  tripMembers: Array<{ user: { _id: string; name: string } }>;
}

interface PackingItem {
  _id: string;
  name: string;
  category: string;
  quantity: number;
  packed: boolean;
  assignedTo?: { _id: string; name: string };
  packedBy?: { _id: string; name: string };
  notes?: string;
  priority: 'low' | 'medium' | 'high';
}

interface PackingList {
  _id: string;
  name: string;
  description: string;
  items: PackingItem[];
  createdBy: { _id: string; name: string };
}

const categories = [
  { value: 'clothing', label: 'Clothing', icon: '👕' },
  { value: 'electronics', label: 'Electronics', icon: '📱' },
  { value: 'toiletries', label: 'Toiletries', icon: '🧴' },
  { value: 'documents', label: 'Documents', icon: '📄' },
  { value: 'medications', label: 'Medications', icon: '💊' },
  { value: 'other', label: 'Other', icon: '📦' }
];

export default function PackingListManager({ tripId, tripMembers }: PackingListManagerProps) {
  const [showNewListForm, setShowNewListForm] = useState(false);
  const [showNewItemForm, setShowNewItemForm] = useState<string | null>(null);
  const [newListName, setNewListName] = useState('');
  const [newItem, setNewItem] = useState({
    name: '',
    category: 'other',
    quantity: 1,
    assignedTo: '',
    priority: 'medium' as 'low' | 'medium' | 'high',
    notes: ''
  });

  const queryClient = useQueryClient();

  const { data: packingLists, isLoading } = useQuery(
    ['packingLists', tripId],
    async () => {
      const response = await axios.get(`/api/packing-lists/trip/${tripId}`);
      return response.data;
    }
  );

  const createListMutation = useMutation(
    (listData: { trip: string; name: string }) =>
      axios.post('/api/packing-lists', listData),
    {
      onSuccess: () => {
        queryClient.invalidateQueries(['packingLists', tripId]);
        toast.success('Packing list created!');
        setNewListName('');
        setShowNewListForm(false);
      },
      onError: (error: any) => {
        toast.error(error.response?.data?.message || 'Failed to create list');
      }
    }
  );

  const addItemMutation = useMutation(
    ({ listId, itemData }: { listId: string; itemData: any }) =>
      axios.post(`/api/packing-lists/${listId}/items`, itemData),
    {
      onSuccess: () => {
        queryClient.invalidateQueries(['packingLists', tripId]);
        toast.success('Item added!');
        setNewItem({
          name: '',
          category: 'other',
          quantity: 1,
          assignedTo: '',
          priority: 'medium',
          notes: ''
        });
        setShowNewItemForm(null);
      },
      onError: (error: any) => {
        toast.error(error.response?.data?.message || 'Failed to add item');
      }
    }
  );

  const togglePackedMutation = useMutation(
    ({ listId, itemId, packed }: { listId: string; itemId: string; packed: boolean }) =>
      axios.put(`/api/packing-lists/${listId}/items/${itemId}`, { packed }),
    {
      onSuccess: () => {
        queryClient.invalidateQueries(['packingLists', tripId]);
      },
      onError: (error: any) => {
        toast.error(error.response?.data?.message || 'Failed to update item');
      }
    }
  );

  const deleteItemMutation = useMutation(
    ({ listId, itemId }: { listId: string; itemId: string }) =>
      axios.delete(`/api/packing-lists/${listId}/items/${itemId}`),
    {
      onSuccess: () => {
        queryClient.invalidateQueries(['packingLists', tripId]);
        toast.success('Item deleted');
      },
      onError: (error: any) => {
        toast.error(error.response?.data?.message || 'Failed to delete item');
      }
    }
  );

  const handleCreateList = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newListName.trim()) return;
    createListMutation.mutate({ trip: tripId, name: newListName.trim() });
  };

  const handleAddItem = (e: React.FormEvent, listId: string) => {
    e.preventDefault();
    if (!newItem.name.trim()) return;
    addItemMutation.mutate({ listId, itemData: newItem });
  };

  const getCompletionPercentage = (list: PackingList) => {
    if (list.items.length === 0) return 0;
    const packed = list.items.filter(item => item.packed).length;
    return Math.round((packed / list.items.length) * 100);
  };

  const getCategoryIcon = (category: string) => {
    return categories.find(cat => cat.value === category)?.icon || '📦';
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'high': return 'text-red-600';
      case 'medium': return 'text-yellow-600';
      case 'low': return 'text-gray-600';
      default: return 'text-gray-600';
    }
  };

  if (isLoading) {
    return <div className="text-center py-8">Loading packing lists...</div>;
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <h3 className="text-lg font-semibold text-gray-900">Packing Lists</h3>
        <button
          onClick={() => setShowNewListForm(true)}
          className="btn btn-primary flex items-center space-x-2"
        >
          <Plus className="h-4 w-4" />
          <span>New List</span>
        </button>
      </div>

      {/* New List Form */}
      {showNewListForm && (
        <div className="card bg-gray-50">
          <form onSubmit={handleCreateList} className="space-y-3">
            <input
              type="text"
              value={newListName}
              onChange={(e) => setNewListName(e.target.value)}
              placeholder="List name (e.g., Personal Items, Shared Gear)"
              className="input"
              autoFocus
            />
            <div className="flex justify-end space-x-2">
              <button
                type="button"
                onClick={() => {
                  setShowNewListForm(false);
                  setNewListName('');
                }}
                className="btn btn-secondary"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={!newListName.trim() || createListMutation.isLoading}
                className="btn btn-primary disabled:opacity-50"
              >
                Create List
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Packing Lists */}
      {packingLists?.length === 0 ? (
        <div className="text-center py-12">
          <Package className="mx-auto h-12 w-12 text-gray-400" />
          <h3 className="mt-2 text-sm font-medium text-gray-900">No packing lists yet</h3>
          <p className="mt-1 text-sm text-gray-500">Create a list to start organizing what to pack.</p>
        </div>
      ) : (
        <div className="space-y-6">
          {packingLists?.map((list: PackingList) => {
            const completion = getCompletionPercentage(list);
            const packedCount = list.items.filter(item => item.packed).length;

            return (
              <div key={list._id} className="card">
                {/* List Header */}
                <div className="flex justify-between items-start mb-4">
                  <div className="flex-1">
                    <h4 className="font-semibold text-gray-900">{list.name}</h4>
                    <p className="text-sm text-gray-600">
                      Created by {list.createdBy.name}
                    </p>
                  </div>
                  <div className="text-right">
                    <div className="text-2xl font-bold text-gray-900">{completion}%</div>
                    <div className="text-xs text-gray-600">
                      {packedCount} / {list.items.length} packed
                    </div>
                  </div>
                </div>

                {/* Progress Bar */}
                <div className="w-full bg-gray-200 rounded-full h-2 mb-4">
                  <div
                    className="bg-green-600 h-2 rounded-full transition-all duration-300"
                    style={{ width: `${completion}%` }}
                  />
                </div>

                {/* Items */}
                <div className="space-y-2">
                  {list.items.map((item: PackingItem) => (
                    <div
                      key={item._id}
                      className={`flex items-center space-x-3 p-2 rounded-lg border ${
                        item.packed ? 'bg-green-50 border-green-200' : 'bg-white border-gray-200'
                      }`}
                    >
                      <button
                        onClick={() =>
                          togglePackedMutation.mutate({
                            listId: list._id,
                            itemId: item._id,
                            packed: !item.packed
                          })
                        }
                        className={`flex-shrink-0 w-5 h-5 rounded border-2 flex items-center justify-center ${
                          item.packed
                            ? 'bg-green-600 border-green-600'
                            : 'border-gray-300 hover:border-green-600'
                        }`}
                      >
                        {item.packed && <Check className="h-3 w-3 text-white" />}
                      </button>

                      <span className="text-lg">{getCategoryIcon(item.category)}</span>

                      <div className="flex-1">
                        <div className="flex items-center space-x-2">
                          <span
                            className={`text-sm font-medium ${
                              item.packed ? 'line-through text-gray-500' : 'text-gray-900'
                            }`}
                          >
                            {item.name}
                          </span>
                          {item.quantity > 1 && (
                            <span className="text-xs text-gray-500">×{item.quantity}</span>
                          )}
                          <AlertCircle className={`h-3 w-3 ${getPriorityColor(item.priority)}`} />
                        </div>
                        {item.assignedTo && (
                          <div className="flex items-center space-x-1 text-xs text-gray-600 mt-1">
                            <User className="h-3 w-3" />
                            <span>{item.assignedTo.name}</span>
                          </div>
                        )}
                      </div>

                      <button
                        onClick={() =>
                          deleteItemMutation.mutate({ listId: list._id, itemId: item._id })
                        }
                        className="text-gray-400 hover:text-red-600"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                </div>

                {/* Add Item Form */}
                {showNewItemForm === list._id ? (
                  <form onSubmit={(e) => handleAddItem(e, list._id)} className="mt-4 space-y-3 p-3 bg-gray-50 rounded-lg">
                    <input
                      type="text"
                      value={newItem.name}
                      onChange={(e) => setNewItem(prev => ({ ...prev, name: e.target.value }))}
                      placeholder="Item name"
                      className="input"
                      autoFocus
                    />
                    <div className="grid grid-cols-2 gap-3">
                      <select
                        value={newItem.category}
                        onChange={(e) => setNewItem(prev => ({ ...prev, category: e.target.value }))}
                        className="input"
                      >
                        {categories.map(cat => (
                          <option key={cat.value} value={cat.value}>
                            {cat.icon} {cat.label}
                          </option>
                        ))}
                      </select>
                      <input
                        type="number"
                        min="1"
                        value={newItem.quantity}
                        onChange={(e) => setNewItem(prev => ({ ...prev, quantity: parseInt(e.target.value) }))}
                        className="input"
                        placeholder="Qty"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <select
                        value={newItem.assignedTo}
                        onChange={(e) => setNewItem(prev => ({ ...prev, assignedTo: e.target.value }))}
                        className="input"
                      >
                        <option value="">Assign to...</option>
                        {tripMembers.map(member => (
                          <option key={member.user._id} value={member.user._id}>
                            {member.user.name}
                          </option>
                        ))}
                      </select>
                      <select
                        value={newItem.priority}
                        onChange={(e) => setNewItem(prev => ({ ...prev, priority: e.target.value as any }))}
                        className="input"
                      >
                        <option value="low">Low Priority</option>
                        <option value="medium">Medium Priority</option>
                        <option value="high">High Priority</option>
                      </select>
                    </div>
                    <div className="flex justify-end space-x-2">
                      <button
                        type="button"
                        onClick={() => setShowNewItemForm(null)}
                        className="btn btn-secondary text-sm"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        disabled={!newItem.name.trim()}
                        className="btn btn-primary text-sm disabled:opacity-50"
                      >
                        Add Item
                      </button>
                    </div>
                  </form>
                ) : (
                  <button
                    onClick={() => setShowNewItemForm(list._id)}
                    className="mt-4 w-full btn btn-secondary flex items-center justify-center space-x-2"
                  >
                    <Plus className="h-4 w-4" />
                    <span>Add Item</span>
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}