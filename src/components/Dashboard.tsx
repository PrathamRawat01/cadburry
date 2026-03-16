"use client";

import { useState, useEffect } from "react";
import {
    BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
    AreaChart, Area
} from "recharts";
import { TrendingUp, Users, DollarSign, Activity, FileSpreadsheet } from "lucide-react";

const MOCK_CHART_DATA = [
    { month: "Jan", revenue: 4000, clients: 24, leads: 18 },
    { month: "Feb", revenue: 3000, clients: 13, leads: 12 },
    { month: "Mar", revenue: 2000, clients: 98, leads: 40 },
    { month: "Apr", revenue: 2780, clients: 39, leads: 20 },
    { month: "May", revenue: 1890, clients: 48, leads: 30 },
    { month: "Jun", revenue: 2390, clients: 38, leads: 25 },
    { month: "Jul", revenue: 3490, clients: 43, leads: 32 },
];

const StatCard = ({ title, value, icon: Icon, trend }: any) => (
    <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 p-6 rounded-2xl shadow-sm hover:shadow-md transition-shadow relative overflow-hidden group">
        <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity">
            <Icon size={64} />
        </div>
        <div className="flex items-center gap-4 relative z-10">
            <div className="p-3 bg-indigo-50 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400 rounded-xl">
                <Icon size={24} />
            </div>
            <div>
                <p className="text-sm font-medium text-zinc-500 dark:text-zinc-400">{title}</p>
                <h3 className="text-2xl font-bold text-zinc-900 dark:text-zinc-50 mt-1">{value}</h3>
            </div>
        </div>
        <div className="mt-4 flex items-center gap-2 relative z-10">
            <TrendingUp size={16} className="text-emerald-500" />
            <span className="text-sm font-medium text-emerald-500">{trend}</span>
            <span className="text-sm text-zinc-400">vs last month</span>
        </div>
    </div>
);

export default function Dashboard() {
    const [sheetData, setSheetData] = useState<any[][]>([]);
    const [isSyncing, setIsSyncing] = useState(true);

    useEffect(() => {
        async function fetchData() {
            try {
                const res = await fetch("/api/sheet");
                const json = await res.json();
                if (json.data) {
                    setSheetData(json.data);
                }
            } catch (e) {
                console.error("Failed to fetch sheet data");
            } finally {
                setIsSyncing(false);
            }
        }
        fetchData();
        // Poll every 10 seconds for real-time vibe
        const interval = setInterval(fetchData, 10000);
        return () => clearInterval(interval);
    }, []);

    const headers = sheetData.length > 0 ? sheetData[0] : ["Client", "Headshots", "Price", "Status", "Email"];
    const rows = sheetData.length > 1
        ? sheetData.slice(1).filter(row => row.length > 0 && row[0] !== undefined && row[0]?.toString().trim() !== "")
        : [];

    // Calculate Live Stats
    const totalRevenue = rows.reduce((acc, row) => acc + (parseInt(row[2]) || 0), 0);
    const totalClients = rows.length;
    const completedClients = rows.filter(row => row[3]?.toString().trim().toLowerCase() === 'complete').length;
    const completionRate = totalClients > 0 ? Math.round((completedClients / totalClients) * 100) : 0;
    const totalHeadshots = rows.reduce((acc, row) => acc + (parseInt(row[1]) || 0), 0);

    // Map rows directly to chart format
    const liveChartData = rows.map((row, index) => ({
        name: row[0] ? row[0].split(' ')[0] : `C${index + 1}`,
        revenue: parseInt(row[2]) || 0,
        headshots: parseInt(row[1]) || 0,
    }));

    return (
        <div className="space-y-6">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8">
                <div>
                    <h2 className="text-3xl font-bold text-zinc-900 dark:text-zinc-50 tracking-tight">Studio Analytics</h2>
                    <p className="text-zinc-500 dark:text-zinc-400 mt-1">Real-time headshot booking data synced from your Google Sheet.</p>
                </div>
                <div className="flex items-center gap-2 px-4 py-2 bg-zinc-100 dark:bg-zinc-800 rounded-lg text-sm font-medium border border-zinc-200 dark:border-zinc-700">
                    <div className={`w-2 h-2 rounded-full ${isSyncing ? "bg-amber-500 animate-pulse" : "bg-emerald-500"}`}></div>
                    {isSyncing ? "Syncing..." : "Live Sync"}
                </div>
            </div>

            {/* Stats Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                <StatCard title="Studio Revenue" value={`$${totalRevenue.toLocaleString()}`} icon={DollarSign} trend="+ Live" />
                <StatCard title="Booked Clients" value={totalClients.toString()} icon={Users} trend="+ Live" />
                <StatCard title="Completion Rate" value={`${completionRate}%`} icon={Activity} trend="+ Live" />
                <StatCard title="Delivered Headshots" value={totalHeadshots.toLocaleString()} icon={FileSpreadsheet} trend="+ Live" />
            </div>

            {/* Charts Array */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mt-8">
                <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 p-6 rounded-2xl shadow-sm h-[400px] flex flex-col">
                    <h3 className="text-lg font-semibold text-zinc-900 dark:text-zinc-50 mb-6">Revenue per Client</h3>
                    <div className="flex-1 w-full relative">
                        <ResponsiveContainer width="100%" height="100%">
                            <AreaChart data={liveChartData}>
                                <defs>
                                    <linearGradient id="colorRev" x1="0" y1="0" x2="0" y2="1">
                                        <stop offset="5%" stopColor="#6366f1" stopOpacity={0.3} />
                                        <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                                    </linearGradient>
                                </defs>
                                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#3f3f46" opacity={0.2} />
                                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: '#71717a' }} dy={10} />
                                <YAxis axisLine={false} tickLine={false} tick={{ fill: '#71717a' }} dx={-10} />
                                <Tooltip
                                    contentStyle={{ backgroundColor: '#18181b', borderColor: '#27272a', borderRadius: '12px', color: '#fff' }}
                                    itemStyle={{ color: '#818cf8' }}
                                />
                                <Area type="monotone" dataKey="revenue" stroke="#6366f1" strokeWidth={3} fillOpacity={1} fill="url(#colorRev)" />
                            </AreaChart>
                        </ResponsiveContainer>
                    </div>
                </div>

                <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 p-6 rounded-2xl shadow-sm h-[400px] flex flex-col">
                    <h3 className="text-lg font-semibold text-zinc-900 dark:text-zinc-50 mb-6">Headshots per Client</h3>
                    <div className="flex-1 w-full relative">
                        <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={liveChartData}>
                                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#3f3f46" opacity={0.2} />
                                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: '#71717a' }} dy={10} />
                                <YAxis axisLine={false} tickLine={false} tick={{ fill: '#71717a' }} dx={-10} />
                                <Tooltip
                                    cursor={{ fill: '#3f3f46', opacity: 0.1 }}
                                    contentStyle={{ backgroundColor: '#18181b', borderColor: '#27272a', borderRadius: '12px', color: '#fff' }}
                                />
                                <Bar dataKey="headshots" fill="#818cf8" radius={[4, 4, 0, 0]} />
                            </BarChart>
                        </ResponsiveContainer>
                    </div>
                </div>
            </div>

            {/* Data Table */}
            <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl shadow-sm overflow-hidden mt-8">
                <div className="p-6 border-b border-zinc-200 dark:border-zinc-800 flex justify-between items-center bg-zinc-50/50 dark:bg-zinc-900/50">
                    <h3 className="text-lg font-semibold text-zinc-900 dark:text-zinc-50 flex items-center gap-2">
                        <FileSpreadsheet size={20} className="text-indigo-500" />
                        Live Sheet Data
                    </h3>
                    <span className="text-xs text-zinc-500 font-medium px-2 py-1 bg-zinc-200 dark:bg-zinc-800 rounded-md">10s Auto-refresh</span>
                </div>
                <div className="overflow-x-auto">
                    {rows.length === 0 ? (
                        <div className="p-12 text-center text-zinc-500 dark:text-zinc-400">
                            No data available. Add some rows using the Cadbury AI Agent!
                        </div>
                    ) : (
                        <table className="w-full text-left text-sm whitespace-nowrap">
                            <thead className="bg-zinc-100/50 dark:bg-zinc-800/50 text-zinc-500 dark:text-zinc-400 font-medium">
                                <tr>
                                    {headers.map((header: any, i: number) => (
                                        <th key={i} className="px-6 py-4">{header}</th>
                                    ))}
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800 text-zinc-700 dark:text-zinc-300">
                                {rows.map((row, rowIndex) => (
                                    <tr key={rowIndex} className="hover:bg-zinc-50 dark:hover:bg-zinc-800/50 transition-colors">
                                        {row.map((cell: any, cellIndex: number) => (
                                            <td key={cellIndex} className="px-6 py-4">
                                                {/* Try to detect status columns to make them look nice */}
                                                {cell === 'Complete' || cell === 'Pending' || cell === 'In Progress' ? (
                                                    <span className={`px-2.5 py-1 rounded-full text-xs font-semibold ${cell === 'Complete'
                                                        ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400'
                                                        : cell === 'In Progress'
                                                            ? 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400'
                                                            : 'bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-400'
                                                        }`}>
                                                        {cell}
                                                    </span>
                                                ) : cell}
                                            </td>
                                        ))}
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    )}
                </div>
            </div>
        </div>
    );
}
