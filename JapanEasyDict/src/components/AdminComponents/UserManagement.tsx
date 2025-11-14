import React, { useState, useEffect } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { BarChart3, Users, TrendingUp, UserPlus } from 'lucide-react';
import './Admin.css';

// ✅ Load từ .env
const API_BASE = import.meta.env.VITE_APP_API_BASE_URL;
const USERS_ENDPOINT = import.meta.env.VITE_APP_AUTH_ENDPOINT || '/users';

const UserManagement: React.FC = () => {
  const [userStats, setUserStats] = useState({
    totalUsers: 0,
    newUsersToday: 0,
  });
  
  const [allUsers, setAllUsers] = useState<any[]>([]);
  const [todayNewUsers, setTodayNewUsers] = useState<any[]>([]);
  const [chartData, setChartData] = useState<any[]>([]);
  const [timeFilter, setTimeFilter] = useState<'week' | 'month' | 'year'>('week');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  // Fetch all users from API
  useEffect(() => {
    const fetchUsers = async () => {
      setIsLoading(true);
      try {
        const response = await fetch(`${API_BASE}${USERS_ENDPOINT}`, {
          headers: { 'Content-Type': 'application/json' },
        });

        if (!response.ok) throw new Error('Failed to fetch users');

        const users = await response.json();
        setAllUsers(users);
        processUserData(users);
      } catch (err: any) {
        setError(err.message);
      } finally {
        setIsLoading(false);
      }
    };

    fetchUsers();
  }, []);

  // Process user data
  const processUserData = (users: any[]) => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const newUsersToday = users.filter(user => {
      if (!user.createdAt) return false;
      const userDate = new Date(user.createdAt);
      userDate.setHours(0, 0, 0, 0);
      return userDate.getTime() === today.getTime();
    });

    setTodayNewUsers(newUsersToday);

    setUserStats({
      totalUsers: users.length,
      newUsersToday: newUsersToday.length,
    });

    generateChartData(users, timeFilter);
  };

  // Generate chart data
  const generateChartData = (users: any[], period: 'week' | 'month' | 'year') => {
    const now = new Date();
    let data: any[] = [];
    const sortedUsers = [...users].sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());

    switch (period) {
      case 'week': {
        const today = new Date(now);
        today.setHours(23, 59, 59, 999);
        for (let i = 6; i >= 0; i--) {
          const day = new Date(today);
          day.setDate(today.getDate() - i);
          day.setHours(0, 0, 0, 0);

          const dayEnd = new Date(day);
          dayEnd.setHours(23, 59, 59, 999);

          const newUsersCount = sortedUsers.filter(u => {
            const created = new Date(u.createdAt);
            created.setHours(0, 0, 0, 0);
            return created.getTime() === day.getTime();
          }).length;

          const totalUsersCount = sortedUsers.filter(u => new Date(u.createdAt) <= dayEnd).length;

          data.push({
            name: day.toLocaleDateString('en-US', { weekday: 'short' }),
            newUsers: newUsersCount,
            totalUsers: totalUsersCount,
          });
        }
        break;
      }

      case 'month': {
        for (let i = 3; i >= 0; i--) {
          const weekEnd = new Date(now);
          weekEnd.setDate(weekEnd.getDate() - i * 7);
          weekEnd.setHours(23, 59, 59, 999);

          const weekStart = new Date(weekEnd);
          weekStart.setDate(weekEnd.getDate() - 6);
          weekStart.setHours(0, 0, 0, 0);

          const newUsersCount = sortedUsers.filter(u => {
            const created = new Date(u.createdAt);
            return created >= weekStart && created <= weekEnd;
          }).length;

          const totalUsersCount = sortedUsers.filter(u => new Date(u.createdAt) <= weekEnd).length;

          data.push({
            name: `Week ${4 - i}`,
            newUsers: newUsersCount,
            totalUsers: totalUsersCount,
          });
        }
        break;
      }

      case 'year': {
        for (let i = 11; i >= 0; i--) {
          const month = new Date(now);
          month.setMonth(month.getMonth() - i);
          const monthStart = new Date(month.getFullYear(), month.getMonth(), 1);
          const monthEnd = new Date(month.getFullYear(), month.getMonth() + 1, 0, 23, 59, 59, 999);

          const newUsersCount = sortedUsers.filter(u => {
            const created = new Date(u.createdAt);
            return created >= monthStart && created <= monthEnd;
          }).length;

          const totalUsersCount = sortedUsers.filter(u => new Date(u.createdAt) <= monthEnd).length;

          data.push({
            name: month.toLocaleDateString('en-US', { month: 'short' }),
            newUsers: newUsersCount,
            totalUsers: totalUsersCount,
          });
        }
        break;
      }
    }

    setChartData(data);
  };

  const handleTimeFilterChange = (newFilter: 'week' | 'month' | 'year') => {
    setTimeFilter(newFilter);
    generateChartData(allUsers, newFilter);
  };

  if (isLoading) return <div className="admin-dashboard-container"><div className="admin-loading">Loading user data...</div></div>;
  if (error) return <div className="admin-dashboard-container"><div className="admin-error">Error: {error}</div></div>;

  return (
    <div className="admin-dashboard-container">
      {/* ... phần JSX chart và user stats giữ nguyên ... */}
    </div>
  );
};

export default UserManagement;
