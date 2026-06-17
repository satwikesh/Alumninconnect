import { useEffect, useState } from "react";
import api from "@/utils/api";
import { Header } from "@/components/layout/Header";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Users, TrendingUp, Briefcase, Activity,
  Award, RefreshCw, Sparkles, BarChart3,
  PieChart as PieChartIcon, LineChart as LineChartIcon,
  Loader2, GraduationCap, CalendarDays, MessageSquare,
} from "lucide-react";
import {
  BarChart, Bar, LineChart, Line, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
} from "recharts";

// ── TYPES ──────────────────────────────────────────────────────────────────
interface Analytics {
  totalUsers: number;
  totalAlumni: number;
  totalStudents: number;
  totalJobs: number;
  totalEvents: number;
  totalMentorships: number;
  totalGuidance: number;
  totalMessages?: number;
  activeUsers?: number;
  recentRegistrations?: { name: string; role: string; createdAt: string }[];
  topAlumni?: { name: string; trustScore: number }[];
}

const COLORS = ["#8B5CF6", "#06B6D4", "#22C55E", "#F59E0B", "#EF4444"];

// ── COMPONENT ──────────────────────────────────────────────────────────────
export const AnalyticsPage = () => {
  const [analytics, setAnalytics] = useState<Analytics | null>(null);
  const [loading, setLoading]     = useState(true);
  const [error, setError]         = useState("");

  // ── FETCH ─────────────────────────────────────────────────────────────────
  const fetchAnalytics = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await api.get("/admin/analytics");

      // backend returns { success, stats: {} } or { success, ...fields }
      const data = response.data?.stats || response.data;
      setAnalytics(data);
    } catch (err) {
      console.error("ANALYTICS ERROR:", err);
      setError("Failed to load analytics");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchAnalytics(); }, []);

  // ── LOADING ───────────────────────────────────────────────────────────────
  if (loading) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <div className="flex items-center justify-center h-[80vh]">
          <div className="text-center">
            <Loader2 className="h-12 w-12 animate-spin text-primary mx-auto mb-4" />
            <h2 className="text-2xl font-bold">Loading Analytics...</h2>
          </div>
        </div>
      </div>
    );
  }

  // ── PIE DATA ──────────────────────────────────────────────────────────────
  const engagementData = [
    { name: "Jobs",        value: analytics?.totalJobs        || 0 },
    { name: "Events",      value: analytics?.totalEvents      || 0 },
    { name: "Mentorships", value: analytics?.totalMentorships || 0 },
    { name: "Guidance",    value: analytics?.totalGuidance    || 0 },
  ].filter((d) => d.value > 0);

  // ── USER BREAKDOWN BAR ────────────────────────────────────────────────────
  const userBreakdown = [
    { name: "Students", count: analytics?.totalStudents || 0 },
    { name: "Alumni",   count: analytics?.totalAlumni   || 0 },
  ];

  // ── UI ────────────────────────────────────────────────────────────────────
  return (
    <div className="min-h-screen bg-background">
      <Header />

      <main className="max-w-7xl mx-auto p-6">

        {/* HERO */}
        <div className="mb-10">
          <div className="rounded-3xl overflow-hidden bg-gradient-to-r from-primary via-purple-600 to-indigo-700 text-white shadow-2xl">
            <div className="p-8 md:p-10">
              <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-8">
                <div>
                  <div className="flex items-center gap-3 mb-4">
                    <Sparkles className="h-8 w-8 text-yellow-300" />
                    <Badge className="bg-white/20 border-0 text-white">Admin Analytics</Badge>
                  </div>
                  <h1 className="text-4xl md:text-5xl font-bold">Platform Analytics</h1>
                  <p className="text-white/90 mt-4 text-lg max-w-2xl">
                    Monitor growth, engagement, mentorships, and overall platform performance.
                  </p>
                </div>
                <Button
                  className="bg-white text-primary hover:bg-white/90 rounded-2xl self-start"
                  onClick={fetchAnalytics}
                >
                  <RefreshCw className="h-4 w-4 mr-2" /> Refresh Data
                </Button>
              </div>
            </div>
          </div>
        </div>

        {/* ERROR */}
        {error && (
          <div className="bg-red-100 text-red-600 p-4 rounded-2xl mb-8">{error}</div>
        )}

        {/* STATS GRID */}
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6 mb-10">
          {[
            { label: "Total Users",    value: analytics?.totalUsers    || 0, icon: Users,        bg: "bg-primary/10",  color: "text-primary"    },
            { label: "Total Alumni",   value: analytics?.totalAlumni   || 0, icon: GraduationCap,bg: "bg-purple-100",  color: "text-purple-600" },
            { label: "Total Students", value: analytics?.totalStudents || 0, icon: Users,        bg: "bg-blue-100",    color: "text-blue-600"   },
            { label: "Active Jobs",    value: analytics?.totalJobs     || 0, icon: Briefcase,    bg: "bg-green-100",   color: "text-green-600"  },
            { label: "Events",         value: analytics?.totalEvents   || 0, icon: CalendarDays, bg: "bg-orange-100",  color: "text-orange-600" },
            { label: "Mentorships",    value: analytics?.totalMentorships || 0, icon: Award,     bg: "bg-yellow-100",  color: "text-yellow-600" },
            { label: "Guidance",       value: analytics?.totalGuidance || 0, icon: MessageSquare,bg: "bg-indigo-100",  color: "text-indigo-600" },
            { label: "Active Users",   value: analytics?.activeUsers   || 0, icon: Activity,     bg: "bg-teal-100",    color: "text-teal-600"   },
          ].map(({ label, value, icon: Icon, bg, color }) => (
            <Card key={label} className="rounded-3xl shadow-xl border-0">
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-muted-foreground">{label}</p>
                    <h2 className="text-4xl font-bold mt-2">{value.toLocaleString()}</h2>
                  </div>
                  <div className={`h-14 w-14 rounded-2xl ${bg} flex items-center justify-center`}>
                    <Icon className={`h-7 w-7 ${color}`} />
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* CHARTS */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-10">

          {/* USER BREAKDOWN BAR */}
          <Card className="rounded-3xl shadow-xl border-0">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-2xl">
                <BarChart3 className="h-6 w-6 text-primary" /> User Breakdown
              </CardTitle>
              <CardDescription>Students vs Alumni on the platform</CardDescription>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={280}>
                <BarChart data={userBreakdown}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="name" />
                  <YAxis />
                  <Tooltip />
                  <Bar dataKey="count" fill="#8B5CF6" radius={[8, 8, 0, 0]} name="Count" />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          {/* PIE CHART */}
          <Card className="rounded-3xl shadow-xl border-0">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-2xl">
                <PieChartIcon className="h-6 w-6 text-primary" /> Engagement Distribution
              </CardTitle>
              <CardDescription>Platform activity breakdown</CardDescription>
            </CardHeader>
            <CardContent>
              {engagementData.length === 0 ? (
                <div className="h-[280px] flex items-center justify-center text-muted-foreground">
                  No engagement data yet
                </div>
              ) : (
                <ResponsiveContainer width="100%" height={280}>
                  <PieChart>
                    <Pie
                      data={engagementData}
                      cx="50%"
                      cy="50%"
                      outerRadius={90}
                      dataKey="value"
                      label
                    >
                      {engagementData.map((_, index) => (
                        <Cell key={index} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              )}
            </CardContent>
          </Card>

        </div>

        {/* RECENT REGISTRATIONS + TOP ALUMNI */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">

          {/* RECENT REGISTRATIONS */}
          <Card className="rounded-3xl shadow-xl border-0">
            <CardHeader>
              <CardTitle>Recent Registrations</CardTitle>
              <CardDescription>Latest users who joined the platform</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {(analytics?.recentRegistrations || []).length === 0 ? (
                <p className="text-muted-foreground text-center py-8">No registrations yet</p>
              ) : (
                (analytics?.recentRegistrations || []).slice(0, 5).map((u, i) => (
                  <div
                    key={i}
                    className="flex items-center justify-between p-4 rounded-2xl bg-muted/40"
                  >
                    <div>
                      <p className="font-semibold">{u.name}</p>
                      <p className="text-sm text-muted-foreground capitalize">{u.role}</p>
                    </div>
                    <Badge variant="outline" className="text-xs">
                      {new Date(u.createdAt).toLocaleDateString()}
                    </Badge>
                  </div>
                ))
              )}
            </CardContent>
          </Card>

          {/* TOP ALUMNI BY TRUST SCORE */}
          <Card className="rounded-3xl shadow-xl border-0">
            <CardHeader>
              <CardTitle>Top Contributors</CardTitle>
              <CardDescription>Alumni ranked by trust score</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {(analytics?.topAlumni || []).length === 0 ? (
                <p className="text-muted-foreground text-center py-8">No alumni data yet</p>
              ) : (
                (analytics?.topAlumni || []).slice(0, 5).map((a, i) => (
                  <div
                    key={i}
                    className="flex items-center justify-between p-4 rounded-2xl bg-gradient-to-r from-primary/10 to-purple-500/10"
                  >
                    <div className="flex items-center gap-3">
                      <div className="h-10 w-10 rounded-2xl bg-primary flex items-center justify-center text-white font-bold text-sm">
                        #{i + 1}
                      </div>
                      <p className="font-semibold">{a.name}</p>
                    </div>
                    <Badge className="bg-primary text-white">
                      Score: {a.trustScore}
                    </Badge>
                  </div>
                ))
              )}
            </CardContent>
          </Card>

        </div>

      </main>
    </div>
  );
};

export default AnalyticsPage;