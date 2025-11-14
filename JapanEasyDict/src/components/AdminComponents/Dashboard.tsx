import React, { useState, useEffect } from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { Users, BarChart3 } from 'lucide-react';
import './Admin.css';

// ✅ Load từ .env
const API_BASE = import.meta.env.VITE_API_BASE_URL;
const DAILY_VIEWS_ENDPOINT = import.meta.env.VITE_WORD_VIEWS_ENDPOINT || '/daily-views';

interface DailyViewCount {
  viewDate: string; // ISO date string
  viewCount: number;
}

interface ChartData {
  name: string;
  current: number;
  previous: number;
}

const Dashboard: React.FC = () => {
  const [viewStats, setViewStats] = useState({ totalViewsToday: 0, totalViews: 0 });
  const [chartData, setChartData] = useState<ChartData[]>([]);
  const [timeFilter, setTimeFilter] = useState<'day' | 'week' | 'month' | 'year'>('week');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [allViewCounts, setAllViewCounts] = useState<DailyViewCount[]>([]);

  // Fetch all daily view counts từ API
  useEffect(() => {
    const fetchViewCounts = async () => {
      setIsLoading(true);
      try {
        const response = await fetch(`${API_BASE}${DAILY_VIEWS_ENDPOINT}/all`, {
          headers: { 'Content-Type': 'application/json' },
        });

        if (!response.ok) throw new Error('Failed to fetch view counts');

        const viewCounts: DailyViewCount[] = await response.json();
        setAllViewCounts(viewCounts);
        processViewData(viewCounts);
      } catch (err: any) {
        setError(err.message || 'Unknown error');
      } finally {
        setIsLoading(false);
      }
    };

    fetchViewCounts();
  }, []);

  // Xử lý dữ liệu để thống kê
  const processViewData = (viewCounts: DailyViewCount[]) => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const todayView = viewCounts.find(view => {
      const viewDate = new Date(view.viewDate);
      viewDate.setHours(0, 0, 0, 0);
      return viewDate.getTime() === today.getTime();
    });

    setViewStats({
      totalViews: viewCounts.reduce((sum, view) => sum + view.viewCount, 0),
      totalViewsToday: todayView ? todayView.viewCount : 0,
    });

    generateChartData(viewCounts, timeFilter);
  };

  const generateChartData = (viewCounts: DailyViewCount[], period: string) => {
    const now = new Date();
    const data: ChartData[] = [];
    const sortedViews = [...viewCounts].sort((a, b) => new Date(a.viewDate).getTime() - new Date(b.viewDate).getTime());

    switch (period) {
      case 'day': {
        const today = new Date(); today.setHours(0, 0, 0, 0);
        const yesterday = new Date(today); yesterday.setDate(today.getDate() - 1);

        const todayView = sortedViews.find(v => new Date(v.viewDate).setHours(0,0,0,0) === today.getTime());
        const yesterdayView = sortedViews.find(v => new Date(v.viewDate).setHours(0,0,0,0) === yesterday.getTime());

        data.push({
          name: `${today.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} vs ${yesterday.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}`,
          current: todayView?.viewCount || 0,
          previous: yesterdayView?.viewCount || 0,
        });
        break;
      }

      case 'week': {
        for (let i = 6; i >= 0; i--) {
          const day = new Date(now); day.setDate(now.getDate() - i); day.setHours(0, 0, 0, 0);
          const prevWeekDay = new Date(day); prevWeekDay.setDate(day.getDate() - 7);

          const currentDayView = sortedViews.find(v => new Date(v.viewDate).setHours(0,0,0,0) === day.getTime());
          const prevDayView = sortedViews.find(v => new Date(v.viewDate).setHours(0,0,0,0) === prevWeekDay.getTime());

          data.push({ name: day.toLocaleDateString('en-US', { weekday: 'short' }), current: currentDayView?.viewCount || 0, previous: prevDayView?.viewCount || 0 });
        }
        break;
      }

      case 'month': {
        for (let i = 3; i >= 0; i--) {
          const weekEnd = new Date(now); weekEnd.setDate(now.getDate() - i * 7); weekEnd.setHours(23, 59, 59, 999);
          const weekStart = new Date(weekEnd); weekStart.setDate(weekEnd.getDate() - 6); weekStart.setHours(0, 0, 0, 0);
          const prevWeekStart = new Date(weekStart); prevWeekStart.setDate(weekStart.getDate() - 28);
          const prevWeekEnd = new Date(weekEnd); prevWeekEnd.setDate(weekEnd.getDate() - 28);

          const currentWeekViews = sortedViews.filter(v => new Date(v.viewDate) >= weekStart && new Date(v.viewDate) <= weekEnd)
            .reduce((sum, v) => sum + v.viewCount, 0);
          const prevWeekViews = sortedViews.filter(v => new Date(v.viewDate) >= prevWeekStart && new Date(v.viewDate) <= prevWeekEnd)
            .reduce((sum, v) => sum + v.viewCount, 0);

          data.push({ name: `Week ${4 - i}`, current: currentWeekViews, previous: prevWeekViews });
        }
        break;
      }

      case 'year': {
        for (let i = 11; i >= 0; i--) {
          const month = new Date(now); month.setMonth(now.getMonth() - i);
          const monthStart = new Date(month.getFullYear(), month.getMonth(), 1);
          const monthEnd = new Date(month.getFullYear(), month.getMonth() + 1, 0, 23, 59, 59, 999);
          const prevMonthStart = new Date(monthStart); prevMonthStart.setFullYear(monthStart.getFullYear() - 1);
          const prevMonthEnd = new Date(monthEnd); prevMonthEnd.setFullYear(monthEnd.getFullYear() - 1);

          const currentMonthViews = sortedViews.filter(v => new Date(v.viewDate) >= monthStart && new Date(v.viewDate) <= monthEnd)
            .reduce((sum, v) => sum + v.viewCount, 0);
          const prevMonthViews = sortedViews.filter(v => new Date(v.viewDate) >= prevMonthStart && new Date(v.viewDate) <= prevMonthEnd)
            .reduce((sum, v) => sum + v.viewCount, 0);

          data.push({ name: month.toLocaleDateString('en-US', { month: 'short' }), current: currentMonthViews, previous: prevMonthViews });
        }
        break;
      }
    }

    setChartData(data);
  };

  const handleTimeFilterChange = (newFilter: 'day' | 'week' | 'month' | 'year') => {
    setTimeFilter(newFilter);
    generateChartData(allViewCounts, newFilter);
  };

  if (isLoading) return <div className="admin-dashboard-container"><div className="admin-loading">Loading view data...</div></div>;
  if (error) return <div className="admin-dashboard-container"><div className="admin-error">Error: {error}</div></div>;

  return (
    <div className="admin-dashboard-container">
      {/* Stats + Chart giống cũ */}
      {/* ... (giữ nguyên JSX hiển thị, không cần đổi) */}
    </div>
  );
};

export default Dashboard;
