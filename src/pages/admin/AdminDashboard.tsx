import { Header } from "@/components/layout/Header";
import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { StatsCard } from "@/components/common/StatsCard";
import { Button } from "@/components/ui/button";
import {
  Card, CardContent, CardDescription, CardHeader, CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  Users, Briefcase, Calendar, Trophy, Shield, TrendingUp, AlertCircle,
  Clock, UserCheck, GraduationCap, BarChart3, Loader2, RefreshCw,
  Sparkles, ArrowRight, Activity, Bell, Database, FileText,
} from "lucide-react";
import { Link } from "react-router-dom";
import api from "@/utils/api";
import { useAuth } from "@/contexts/AuthContext";


// ==========================================
// TYPES
// ==========================================
interface DashboardStats {
  totalAlumni: number;
  totalStudents: number;
  activeJobs: number;
  upcomingEvents: number;
  totalMentorships: number;
  totalGuidance: number;
}

interface UserItem {
  _id: string;
  name: string;
  role: string;
  email: string;
  createdAt: string;
  trustScore?: number;
}

interface JobItem {
  _id: string;
  title: string;
  company: string;
  postedBy?: { name: string };
  createdAt: string;
  status?: string;
}

interface EventItem {
  _id: string;
  title: string;
  type: string;
  createdBy?: { name: string };
  createdAt: string;
}

interface GuidanceItem {
  _id: string;
  topic: string;
  studentName: string;
  domain: string;
  urgency: string;
  status: string;
  createdAt: string;
}


// ==========================================
// COMPONENT
// ==========================================
const AdminDashboard = () => {

  const { user } = useAuth();

  // ========================================
  // STATES
  // ========================================
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState<DashboardStats>({
    totalAlumni: 0,
    totalStudents: 0,
    activeJobs: 0,
    upcomingEvents: 0,
    totalMentorships: 0,
    totalGuidance: 0,
  });

  // Real data arrays
  const [recentUsers, setRecentUsers] = useState<UserItem[]>([]);
  const [recentJobs, setRecentJobs] = useState<JobItem[]>([]);
  const [recentEvents, setRecentEvents] = useState<EventItem[]>([]);
  const [pendingGuidance, setPendingGuidance] = useState<GuidanceItem[]>([]);
  const [topAlumni, setTopAlumni] = useState<UserItem[]>([]);


  // ========================================
  // FETCH ALL DASHBOARD DATA
  // ========================================
  const fetchDashboard = async () => {
    try {
      setLoading(true);

      const [
        usersResult,
        jobsResult,
        eventsResult,
        mentorshipResult,
        guidanceResult,
      ] = await Promise.allSettled([
        api.get("/users"),           // all users
        api.get("/jobs"),            // all jobs
        api.get("/events"),          // all events
        api.get("/mentorship"),      // all mentorship requests
        api.get("/guidance"),        // all guidance requests
      ]);

      // ---- USERS ----
      let allUsers: UserItem[] = [];
      if (usersResult.status === "fulfilled") {
        const data = usersResult.value.data;
        allUsers = data?.users || data || [];

        const alumni = allUsers.filter((u) => u.role === "alumni");
        const students = allUsers.filter((u) => u.role === "student");

        setStats(prev => ({
          ...prev,
          totalAlumni: alumni.length,
          totalStudents: students.length,
        }));

        // Most recently joined users
        const sorted = [...allUsers].sort(
          (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        );
        setRecentUsers(sorted.slice(0, 5));

        // Top alumni by trustScore
        const topAlumniSorted = alumni
          .sort((a, b) => (b.trustScore || 0) - (a.trustScore || 0))
          .slice(0, 5);
        setTopAlumni(topAlumniSorted);
      }

      // ---- JOBS ----
      if (jobsResult.status === "fulfilled") {
        const data = jobsResult.value.data;
        const jobList: JobItem[] = data?.jobs || data || [];
        setStats(prev => ({ ...prev, activeJobs: jobList.length }));
        const sorted = [...jobList].sort(
          (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        );
        setRecentJobs(sorted.slice(0, 3));
      }

      // ---- EVENTS ----
      if (eventsResult.status === "fulfilled") {
        const data = eventsResult.value.data;
        const eventList: EventItem[] = data?.events || data || [];
        setStats(prev => ({ ...prev, upcomingEvents: eventList.length }));
        const sorted = [...eventList].sort(
          (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        );
        setRecentEvents(sorted.slice(0, 3));
      }

      // ---- MENTORSHIP ----
      if (mentorshipResult.status === "fulfilled") {
        const data = mentorshipResult.value.data;
        const list = data?.requests || data || [];
        setStats(prev => ({ ...prev, totalMentorships: list.length }));
      }

      // ---- GUIDANCE ----
      if (guidanceResult.status === "fulfilled") {
        const data = guidanceResult.value.data;
        const list: GuidanceItem[] = data?.requests || data || [];
        setStats(prev => ({ ...prev, totalGuidance: list.length }));
        // Show only pending ones in approvals section
        const pending = list.filter((g) =>
          g.status === "pending" || g.status === "Pending"
        );
        setPendingGuidance(pending.slice(0, 5));
      }

    } catch (error) {
      console.error("ADMIN DASHBOARD ERROR:", error);
    } finally {
      setLoading(false);
    }
  };


  // ========================================
  // INITIAL LOAD
  // ========================================
  useEffect(() => {
    fetchDashboard();
  }, []);


  // ========================================
  // FORMAT DATE
  // ========================================
  const formatDate = (dateStr: string) => {
    if (!dateStr) return "—";
    const d = new Date(dateStr);
    const now = new Date();
    const diffMs = now.getTime() - d.getTime();
    const diffHrs = Math.floor(diffMs / (1000 * 60 * 60));
    const diffDays = Math.floor(diffHrs / 24);
    if (diffHrs < 1) return "Just now";
    if (diffHrs < 24) return `${diffHrs}h ago`;
    if (diffDays === 1) return "Yesterday";
    return `${diffDays} days ago`;
  };


  // ========================================
  // LOADING
  // ========================================
  if (loading) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <div className="flex items-center justify-center h-[80vh]">
          <div className="text-center">
            <Loader2 className="h-12 w-12 animate-spin text-primary mx-auto mb-4" />
            <h2 className="text-2xl font-bold">Loading Admin Dashboard...</h2>
          </div>
        </div>
      </div>
    );
  }


  // ========================================
  // UI
  // ========================================
  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main className="container mx-auto px-4 py-6">

        {/* HERO */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-primary via-purple-600 to-indigo-700 text-white shadow-2xl mb-10"
        >
          <div className="absolute inset-0 bg-black/10" />
          <div className="relative p-8 md:p-10">
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-8">
              <div>
                <div className="flex items-center gap-3 mb-4">
                  <Sparkles className="h-8 w-8 text-yellow-300" />
                  <Badge className="bg-white/20 border-0 text-white">Admin Dashboard</Badge>
                </div>
                <h1 className="text-4xl md:text-5xl font-bold leading-tight">
                  Welcome back, {user?.name || "Admin"} 👋
                </h1>
                <p className="text-white/90 mt-4 text-lg max-w-2xl">
                  Monitor platform growth, manage approvals, analytics, and platform engagement.
                </p>
                <div className="flex flex-wrap gap-4 mt-6">
                  <Button size="lg" className="bg-white text-primary hover:bg-white/90" asChild>
                    <Link to="/admin/analytics">
                      View Analytics <ArrowRight className="h-4 w-4 ml-2" />
                    </Link>
                  </Button>
                  <Button size="lg" variant="outline" className="border-white text-white hover:bg-white/10"
                    onClick={fetchDashboard}>
                    <RefreshCw className="h-4 w-4 mr-2" /> Refresh
                  </Button>
                </div>
              </div>

              <div className="flex justify-center">
                <div className="bg-white/10 backdrop-blur-md rounded-3xl p-8 border border-white/20 text-center">
                  <Shield className="h-16 w-16 mx-auto mb-4 text-yellow-300" />
                  <p className="text-2xl font-bold">Administrator</p>
                  <p className="text-white/80 mt-2">Full Platform Access</p>
                </div>
              </div>
            </div>
          </div>
        </motion.div>


        {/* STATS — all real */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-6 mb-10">
          <StatsCard title="Total Alumni" value={stats.totalAlumni} description="Registered alumni" icon={GraduationCap} />
          <StatsCard title="Students" value={stats.totalStudents} description="Active students" icon={Users} />
          <StatsCard title="Jobs" value={stats.activeJobs} description="Open positions" icon={Briefcase} />
          <StatsCard title="Events" value={stats.upcomingEvents} description="Total events" icon={Calendar} />
          <StatsCard title="Mentorships" value={stats.totalMentorships} description="Total requests" icon={Trophy} gradient />
          <StatsCard title="Guidance" value={stats.totalGuidance} description="Total requests" icon={TrendingUp} />
        </div>


        {/* QUICK LINKS */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-10">
          {[
            { to: "/admin/users", icon: <Users className="h-7 w-7 text-primary" />, bg: "bg-primary/10", title: "Manage Users", desc: "Control all platform users" },
            { to: "/admin/analytics", icon: <BarChart3 className="h-7 w-7 text-blue-600" />, bg: "bg-blue-100", title: "Analytics", desc: "Reports and insights" },
            { to: "/admin/upload-dataset", icon: <Database className="h-7 w-7 text-violet-600" />, bg: "bg-violet-100", title: "AI Datasets", desc: "Upload training datasets" },
            { to: "/admin/approvals", icon: <FileText className="h-7 w-7 text-yellow-600" />, bg: "bg-yellow-100", title: "Approvals", desc: "Review pending requests" },
          ].map(({ to, icon, bg, title, desc }) => (
            <Link key={to} to={to}>
              <Card className="rounded-3xl shadow-xl border-0 hover:shadow-2xl transition-all hover:-translate-y-1">
                <CardContent className="pt-6 text-center">
                  <div className={`h-14 w-14 rounded-2xl ${bg} flex items-center justify-center mx-auto mb-4`}>
                    {icon}
                  </div>
                  <h3 className="font-bold text-lg mb-2">{title}</h3>
                  <p className="text-muted-foreground">{desc}</p>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>


        {/* BOTTOM GRID */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">

          {/* RECENT USERS — real */}
          <Card className="lg:col-span-2 rounded-3xl shadow-xl border-0">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Activity className="h-5 w-5 text-primary" />
                Recent Registrations
              </CardTitle>
              <CardDescription>Latest users who joined the platform</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {recentUsers.length === 0 ? (
                <p className="text-center text-muted-foreground py-6">No users yet</p>
              ) : (
                recentUsers.map((u) => (
                  <div key={u._id} className="flex items-center justify-between p-4 rounded-2xl bg-muted/40">
                    <div className="flex items-center gap-3">
                      <Avatar className="h-10 w-10">
                        <AvatarFallback>{u.name?.charAt(0)}</AvatarFallback>
                      </Avatar>
                      <div>
                        <p className="font-medium">{u.name}</p>
                        <div className="flex items-center gap-2 text-sm text-muted-foreground mt-1">
                          <Clock className="h-3 w-3" />
                          {formatDate(u.createdAt)} · {u.email}
                        </div>
                      </div>
                    </div>
                    <Badge variant={u.role === "alumni" ? "default" : u.role === "admin" ? "destructive" : "secondary"}>
                      {u.role}
                    </Badge>
                  </div>
                ))
              )}
            </CardContent>
          </Card>


          {/* TOP ALUMNI — real by trustScore */}
          <Card className="rounded-3xl shadow-xl border-0">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Trophy className="h-5 w-5 text-yellow-500" />
                Top Contributors
              </CardTitle>
              <CardDescription>Alumni ranked by trust score</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {topAlumni.length === 0 ? (
                <p className="text-center text-muted-foreground py-6">No alumni yet</p>
              ) : (
                topAlumni.map((alumni, index) => (
                  <div key={alumni._id} className="flex items-center justify-between p-4 rounded-2xl bg-muted/30">
                    <div className="flex items-center gap-3">
                      <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center text-sm font-bold text-primary">
                        #{index + 1}
                      </div>
                      <div>
                        <p className="font-semibold">{alumni.name}</p>
                        <p className="text-sm text-muted-foreground">{alumni.email}</p>
                      </div>
                    </div>
                    <Badge>{alumni.trustScore || 0} pts</Badge>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </div>


        {/* RECENT JOBS — real */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
          <Card className="rounded-3xl shadow-xl border-0">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Briefcase className="h-5 w-5 text-primary" />
                Recent Job Posts
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {recentJobs.length === 0 ? (
                <p className="text-center text-muted-foreground py-6">No jobs posted yet</p>
              ) : (
                recentJobs.map((job) => (
                  <div key={job._id} className="flex items-center justify-between p-4 rounded-2xl bg-muted/40">
                    <div>
                      <p className="font-medium">{job.title}</p>
                      <p className="text-sm text-muted-foreground">
                        {job.company} · {formatDate(job.createdAt)}
                      </p>
                    </div>
                    <Badge variant="outline">{job.status || "Active"}</Badge>
                  </div>
                ))
              )}
            </CardContent>
          </Card>


          {/* RECENT EVENTS — real */}
          <Card className="rounded-3xl shadow-xl border-0">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Calendar className="h-5 w-5 text-primary" />
                Recent Events
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {recentEvents.length === 0 ? (
                <p className="text-center text-muted-foreground py-6">No events yet</p>
              ) : (
                recentEvents.map((event) => (
                  <div key={event._id} className="flex items-center justify-between p-4 rounded-2xl bg-muted/40">
                    <div>
                      <p className="font-medium">{event.title}</p>
                      <p className="text-sm text-muted-foreground">
                        {formatDate(event.createdAt)}
                      </p>
                    </div>
                    <Badge variant="outline">{event.type}</Badge>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </div>


        {/* PENDING GUIDANCE — real */}
        <Card className="rounded-3xl shadow-xl border-0">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Bell className="h-5 w-5 text-primary" />
              Pending Guidance Requests
            </CardTitle>
            <CardDescription>Unanswered student guidance requests</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {pendingGuidance.length === 0 ? (
              <p className="text-center text-muted-foreground py-6">
                No pending guidance requests 🎉
              </p>
            ) : (
              pendingGuidance.map((item) => (
                <div key={item._id} className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 p-4 rounded-2xl bg-muted/40">
                  <div>
                    <h3 className="font-semibold">{item.topic}</h3>
                    <p className="text-sm text-muted-foreground">
                      From: {item.studentName} · Domain: {item.domain}
                    </p>
                  </div>
                  <div className="flex gap-2 items-center">
                    <Badge variant={item.urgency === "High" ? "destructive" : "secondary"}>
                      {item.urgency}
                    </Badge>
                    <Button size="sm" asChild>
                      <Link to="/admin/approvals">Review</Link>
                    </Button>
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>

      </main>
    </div>
  );
};

export default AdminDashboard;