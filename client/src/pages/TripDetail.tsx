import { useState } from 'react';
import { useParams } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from 'react-query';
import axios from 'axios';
import { format } from 'date-fns';
import toast from 'react-hot-toast';
import { 
  MapPin, Calendar, Users, Plus, 
  Receipt, PieChart, Settings, Share2, Clock, MapPinIcon, Package, Map, Trash2
} from 'lucide-react';
import AddMemberModal from '../components/AddMemberModal';
import AddExpenseModal from '../components/AddExpenseModal';
import AddActivityModal from '../components/AddActivityModal';
import ExpenseDetailModal from '../components/ExpenseDetailModal';
import TripChat from '../components/TripChat';
import PackingListManager from '../components/PackingListManager';
import TripMap from '../components/TripMap';

export default function TripDetail() {
  const { id } = useParams();
  const [activeTab, setActiveTab] = useState('overview');
  const [showAddMemberModal, setShowAddMemberModal] = useState(false);
  const [showAddExpenseModal, setShowAddExpenseModal] = useState(false);
  const [showAddActivityModal, setShowAddActivityModal] = useState(false);
  const [showExpenseDetail, setShowExpenseDetail] = useState(false);
  const [selectedExpense, setSelectedExpense] = useState<any>(null);
  const [showMap, setShowMap] = useState(true);
  const [selectedMapLocation, setSelectedMapLocation] = useState<any>(null);
  
  const queryClient = useQueryClient();

  const { data: trip, isLoading } = useQuery(['trip', id], async () => {
    const response = await axios.get(`/api/trips/${id}`);
    return response.data;
  });

  const { data: expenses } = useQuery(['expenses', id], async () => {
    const response = await axios.get(`/api/expenses/trip/${id}`);
    return response.data;
  });

  const { data: balance } = useQuery(['balance', id], async () => {
    const response = await axios.get(`/api/expenses/balance/${id}`);
    return response.data;
  });

  const deleteExpenseMutation = useMutation(
    (expenseId: string) => axios.delete(`/api/expenses/${expenseId}`),
    {
      onSuccess: () => {
        queryClient.invalidateQueries(['expenses', id]);
        queryClient.invalidateQueries(['balance', id]);
        toast.success('Expense deleted successfully');
      },
      onError: (error: any) => {
        toast.error(error.response?.data?.message || 'Failed to delete expense');
      }
    }
  );

  const deleteActivityMutation = useMutation(
    ({ dayIndex, activityIndex }: { dayIndex: number; activityIndex: number }) =>
      axios.delete(`/api/trips/${id}/itinerary/${dayIndex}/activities/${activityIndex}`),
    {
      onSuccess: () => {
        queryClient.invalidateQueries(['trip', id]);
        toast.success('Activity deleted successfully');
      },
      onError: (error: any) => {
        toast.error(error.response?.data?.message || 'Failed to delete activity');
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

  if (!trip) {
    return <div>Trip not found</div>;
  }

  const tabs = [
    { id: 'overview', label: 'Overview', icon: MapPin },
    { id: 'expenses', label: 'Expenses', icon: Receipt },
    { id: 'balance', label: 'Balance', icon: PieChart },
    { id: 'itinerary', label: 'Itinerary', icon: Calendar },
    { id: 'packing', label: 'Packing', icon: Package },
  ];

  const totalExpenses = expenses?.reduce((sum: number, expense: any) => sum + expense.amount, 0) || 0;

  const handleShare = () => {
    const shareUrl = window.location.href;
    if (navigator.share) {
      navigator.share({
        title: `${trip.name} - TripWise`,
        text: `Join me on this trip to ${trip.destination.city}!`,
        url: shareUrl,
      });
    } else {
      navigator.clipboard.writeText(shareUrl);
      toast.success('Trip link copied to clipboard!');
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Header */}
      <div className="mb-8">
        <div className="flex justify-between items-start">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">{trip.name}</h1>
            <div className="flex items-center space-x-4 mt-2 text-gray-600">
              <div className="flex items-center space-x-1">
                <MapPin className="h-4 w-4" />
                <span>{trip.destination.city}, {trip.destination.country}</span>
              </div>
              <div className="flex items-center space-x-1">
                <Calendar className="h-4 w-4" />
                <span>
                  {format(new Date(trip.dates.startDate), 'MMM d')} - {format(new Date(trip.dates.endDate), 'MMM d, yyyy')}
                </span>
              </div>
              <div className="flex items-center space-x-1">
                <Users className="h-4 w-4" />
                <span>{trip.members.length} members</span>
              </div>
            </div>
          </div>
          <div className="flex space-x-2">
            <button 
              onClick={handleShare}
              className="btn btn-secondary flex items-center space-x-2"
            >
              <Share2 className="h-4 w-4" />
              <span>Share</span>
            </button>
            <button className="btn btn-secondary">
              <Settings className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <div className="card">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Total Spent</p>
              <p className="text-2xl font-bold text-gray-900">${totalExpenses}</p>
            </div>
            <Receipt className="h-8 w-8 text-green-600" />
          </div>
        </div>
        <div className="card">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Expenses</p>
              <p className="text-2xl font-bold text-gray-900">{expenses?.length || 0}</p>
            </div>
            <Receipt className="h-8 w-8 text-blue-600" />
          </div>
        </div>
        <div className="card">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Activities</p>
              <p className="text-2xl font-bold text-gray-900">
                {trip.itinerary?.reduce((total: number, day: any) => total + (day.activities?.length || 0), 0) || 0}
              </p>
            </div>
            <Calendar className="h-8 w-8 text-purple-600" />
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="border-b border-gray-200 mb-6">
        <nav className="-mb-px flex space-x-8">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center space-x-2 py-2 px-1 border-b-2 font-medium text-sm ${
                  activeTab === tab.id
                    ? 'border-primary-500 text-primary-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                <Icon className="h-4 w-4" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      {/* Tab Content */}
      <div className="space-y-6">
        {activeTab === 'overview' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="card">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Trip Members</h3>
              <div className="space-y-3">
                {trip.members.map((member: any, index: number) => (
                  <div key={index} className="flex items-center space-x-3">
                    <div className="w-8 h-8 bg-primary-600 rounded-full flex items-center justify-center">
                      <span className="text-white text-sm font-medium">
                        {member.user.name.charAt(0)}
                      </span>
                    </div>
                    <div>
                      <p className="text-sm font-medium text-gray-900">{member.user.name}</p>
                      <p className="text-xs text-gray-500 capitalize">{member.role}</p>
                    </div>
                  </div>
                ))}
              </div>
              <button 
                onClick={() => setShowAddMemberModal(true)}
                className="mt-4 btn btn-secondary w-full flex items-center justify-center space-x-2"
              >
                <Plus className="h-4 w-4" />
                <span>Add Member</span>
              </button>
            </div>

            <div className="card">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Expense Categories</h3>
              <div className="space-y-3">
                {expenses && expenses.length > 0 ? (
                  Object.entries(
                    expenses.reduce((acc: any, expense: any) => {
                      acc[expense.category] = (acc[expense.category] || 0) + expense.amount;
                      return acc;
                    }, {})
                  ).map(([category, amount]) => (
                    <div key={category} className="flex justify-between items-center">
                      <span className="text-sm text-gray-600 capitalize">{category}</span>
                      <span className="text-sm font-medium text-gray-900">${String(amount)}</span>
                    </div>
                  ))
                ) : (
                  <p className="text-sm text-gray-500">No expenses yet</p>
                )}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'expenses' && (
          <div>
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-lg font-semibold text-gray-900">Recent Expenses</h3>
              <button 
                onClick={() => setShowAddExpenseModal(true)}
                className="btn btn-primary flex items-center space-x-2"
              >
                <Plus className="h-4 w-4" />
                <span>Add Expense</span>
              </button>
            </div>
            
            {expenses?.length === 0 ? (
              <div className="text-center py-12">
                <Receipt className="mx-auto h-12 w-12 text-gray-400" />
                <h3 className="mt-2 text-sm font-medium text-gray-900">No expenses yet</h3>
                <p className="mt-1 text-sm text-gray-500">Start tracking your trip expenses.</p>
              </div>
            ) : (
              <div className="space-y-4">
                {expenses?.map((expense: any) => (
                  <div 
                    key={expense._id} 
                    onClick={() => {
                      setSelectedExpense(expense);
                      setShowExpenseDetail(true);
                    }}
                    className="card cursor-pointer hover:shadow-md hover:border-primary-200 transition-all"
                  >
                    <div className="flex justify-between items-start">
                      <div className="flex-1">
                        <h4 className="font-medium text-gray-900 hover:text-primary-600">{expense.title}</h4>
                        <p className="text-sm text-gray-600">{expense.description}</p>
                        <div className="flex items-center space-x-4 mt-2 text-xs text-gray-500">
                          <span>Paid by {expense.paidBy.name}</span>
                          <span className="capitalize">{expense.category}</span>
                          <span>{format(new Date(expense.date), 'MMM d, yyyy')}</span>
                        </div>
                      </div>
                      <div className="flex items-center space-x-3">
                        <div className="text-right">
                          <p className="text-lg font-semibold text-gray-900">${expense.amount}</p>
                          <p className="text-sm text-gray-600">{expense.splits.length} people</p>
                        </div>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            if (window.confirm('Are you sure you want to delete this expense?')) {
                              deleteExpenseMutation.mutate(expense._id);
                            }
                          }}
                          className="text-gray-400 hover:text-red-600 p-1"
                          title="Delete expense"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === 'balance' && (
          <div className="space-y-8">
            {/* Member Balances */}
            <div>
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Member Balances</h3>
              {balance?.balances && Object.keys(balance.balances).length > 0 ? (
                <div className="space-y-3">
                  {Object.entries(balance.balances).map(([userId, amount]: [string, any]) => {
                    const member = trip.members.find((m: any) => 
                      m.user._id === userId || m.user._id.toString() === userId
                    );
                    const isPositive = amount > 0.01;
                    const isNegative = amount < -0.01;
                    
                    return (
                      <div key={userId} className="card">
                        <div className="flex justify-between items-center">
                          <div className="flex items-center space-x-3">
                            <div className="w-10 h-10 bg-primary-600 rounded-full flex items-center justify-center">
                              <span className="text-white font-medium">
                                {member?.user?.name?.charAt(0) || '?'}
                              </span>
                            </div>
                            <div>
                              <p className="font-medium text-gray-900">{member?.user?.name || 'Unknown'}</p>
                              <p className="text-xs text-gray-500">
                                {isPositive && 'is owed money'}
                                {isNegative && 'owes money'}
                                {!isPositive && !isNegative && 'all settled'}
                              </p>
                            </div>
                          </div>
                          <div className="text-right">
                            <p className={`text-lg font-semibold ${
                              isPositive ? 'text-green-600' : isNegative ? 'text-red-600' : 'text-gray-600'
                            }`}>
                              {isPositive && '+'}
                              ${Math.abs(amount as number).toFixed(2)}
                            </p>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="text-center py-8">
                  <PieChart className="mx-auto h-12 w-12 text-gray-400" />
                  <p className="mt-2 text-sm text-gray-500">No expenses yet</p>
                </div>
              )}
            </div>

            {/* Settlement Summary */}
            <div>
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Settlement Summary</h3>
              
              {balance?.settlements?.length === 0 || !balance?.settlements ? (
                <div className="text-center py-8">
                  <PieChart className="mx-auto h-12 w-12 text-gray-400" />
                  <h3 className="mt-2 text-sm font-medium text-gray-900">All settled up!</h3>
                  <p className="mt-1 text-sm text-gray-500">No outstanding balances.</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {balance.settlements.map((settlement: any, index: number) => (
                    <div key={index} className="card border-l-4 border-l-blue-600">
                      <div className="flex justify-between items-center">
                        <div>
                          <p className="font-medium text-gray-900">
                            <span className="text-blue-600">{settlement.fromName}</span>
                            <span className="text-gray-400 mx-2">→</span>
                            <span className="text-blue-600">{settlement.toName}</span>
                          </p>
                          <p className="text-sm text-gray-600">Payment needed</p>
                        </div>
                        <div className="text-right">
                          <p className="text-lg font-semibold text-blue-600">${settlement.amount.toFixed(2)}</p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {activeTab === 'itinerary' && (
          <div>
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-lg font-semibold text-gray-900">Trip Itinerary</h3>
              <div className="flex space-x-2">
                <button
                  onClick={() => setShowMap(!showMap)}
                  className={`btn ${showMap ? 'btn-primary' : 'btn-secondary'} flex items-center space-x-2`}
                >
                  <Map className="h-4 w-4" />
                  <span>{showMap ? 'Hide Map' : 'Show Map'}</span>
                </button>
                <button 
                  onClick={() => setShowAddActivityModal(true)}
                  className="btn btn-primary flex items-center space-x-2"
                >
                  <Plus className="h-4 w-4" />
                  <span>Add Activity</span>
                </button>
              </div>
            </div>

            {/* Interactive Map */}
            {showMap && (
              <div className="mb-8">
                <TripMap
                  destination={trip.destination}
                  activities={
                    trip.itinerary?.flatMap((day: any) =>
                      day.activities?.map((activity: any) => ({
                        ...activity,
                        day: day.day
                      })) || []
                    ) || []
                  }
                  onLocationSelect={(location) => {
                    setSelectedMapLocation(location);
                    setShowAddActivityModal(true);
                    toast.success('Location selected! Fill in activity details.');
                  }}
                />
              </div>
            )}
            
            {trip.itinerary && trip.itinerary.length > 0 ? (
              <div className="space-y-6">
                {trip.itinerary.map((day: any) => (
                  <div key={day.day} className="card">
                    <h4 className="font-semibold text-gray-900 mb-3">
                      Day {day.day} - {format(new Date(day.date), 'EEEE, MMM d')}
                    </h4>
                    {day.activities && day.activities.length > 0 ? (
                      <div className="space-y-3">
                        {day.activities.map((activity: any, activityIndex: number) => (
                          <div key={activityIndex} className="flex items-start space-x-3 p-3 bg-gray-50 rounded-lg">
                            <div className="flex-shrink-0">
                              {activity.time && (
                                <div className="flex items-center text-sm text-gray-600">
                                  <Clock className="h-4 w-4 mr-1" />
                                  {activity.time}
                                </div>
                              )}
                            </div>
                            <div className="flex-1">
                              <div className="flex items-start justify-between">
                                <div className="flex-1">
                                  <h5 className="font-medium text-gray-900">{activity.title}</h5>
                                  {activity.description && (
                                    <p className="text-sm text-gray-600 mt-1">{activity.description}</p>
                                  )}
                                  {activity.location.name && (
                                    <div className="flex items-center text-sm text-gray-500 mt-1">
                                      <MapPinIcon className="h-3 w-3 mr-1" />
                                      {activity.location.name}
                                    </div>
                                  )}
                                </div>
                                <button
                                  onClick={() => {
                                    if (window.confirm('Are you sure you want to delete this activity?')) {
                                      const dayIndex = trip.itinerary.findIndex((d: any) => d.day === day.day);
                                      deleteActivityMutation.mutate({ dayIndex, activityIndex });
                                    }
                                  }}
                                  className="text-gray-400 hover:text-red-600 p-1 ml-2"
                                  title="Delete activity"
                                >
                                  <Trash2 className="h-3 w-3" />
                                </button>
                              </div>
                            </div>
                            {activity.estimatedCost > 0 && (
                              <div className="text-sm font-medium text-gray-900">
                                ${activity.estimatedCost}
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-sm text-gray-500">No activities planned for this day</p>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-12">
                <Calendar className="mx-auto h-12 w-12 text-gray-400" />
                <h3 className="mt-2 text-sm font-medium text-gray-900">No itinerary yet</h3>
                <p className="mt-1 text-sm text-gray-500">Start planning your daily activities.</p>
              </div>
            )}
          </div>
        )}

        {activeTab === 'packing' && (
          <PackingListManager tripId={id!} tripMembers={trip.members} />
        )}
      </div>

      {/* Trip Chat - Always visible */}
      <TripChat tripId={id!} tripMembers={trip.members} />

      {/* Modals */}
      <AddMemberModal
        isOpen={showAddMemberModal}
        onClose={() => setShowAddMemberModal(false)}
        tripId={id!}
      />

      <AddExpenseModal
        isOpen={showAddExpenseModal}
        onClose={() => setShowAddExpenseModal(false)}
        tripId={id!}
        tripMembers={trip.members}
      />

      <AddActivityModal
        isOpen={showAddActivityModal}
        onClose={() => {
          setShowAddActivityModal(false);
          setSelectedMapLocation(null);
        }}
        tripId={id!}
        tripStartDate={trip.dates.startDate}
        tripEndDate={trip.dates.endDate}
        tripMembers={trip.members}
        selectedLocation={selectedMapLocation}
      />

      <ExpenseDetailModal
        isOpen={showExpenseDetail}
        onClose={() => {
          setShowExpenseDetail(false);
          setSelectedExpense(null);
        }}
        expense={selectedExpense}
        onDelete={(expenseId) => deleteExpenseMutation.mutate(expenseId)}
      />
    </div>
  );
}