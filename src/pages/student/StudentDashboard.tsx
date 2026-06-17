import { Header } from "@/components/layout/Header";
import { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import { StatsCard } from "@/components/common/StatsCard";
import { ContributionBadge } from "@/components/common/ContributionBadge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import {
  Users,
  Briefcase,
  Calendar,
  Trophy,
  MessageSquare,
  Bell,
  Search,
  ClipboardList,
  Brain,
  Sparkles,
  ArrowRight,
  Star,
  Loader2,
  RefreshCw,
} from "lucide-react";
import { Link } from "react-router-dom";
import api from "@/utils/api";
import { useAuth } from "@/contexts/AuthContext";

// ==========================================
// TYPES
// ==========================================
interface DashboardStats {
  applicationsSent: number;
  eventAttendances: number;
  mentorshipSessions: number;
  achievementPoints: number;
  profileCompletion: number;
}

interface QuickLink {
  title: string;
  description: string;
  icon: any;
  color: string;
  link: string;
}

// ==========================================
// COMPONENT
// ==========================================
const StudentDashboard = () => {
  const { user } = useAuth();

  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string>("");

  const [dashboardStats, setDashboardStats] = useState<DashboardStats>({
    applicationsSent: 0,
    eventAttendances: 0,
    mentorshipSessions: 0,
    achievementPoints: 0,
    profileCompletion: 0,
  });

  const [recommendedJobs, setRecommendedJobs] = useState<any[]>([]);
  const [upcomingEvents, setUpcomingEvents] = useState<any[]>([]);
  const [recentActivities, setRecentActivities] = useState<string[]>([]);

  // ========================================
  // FETCH DASHBOARD DATA
  // ========================================
  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      setError("");

      const [jobsRes, eventsRes, mentorshipRes] = await Promise.allSettled([
        api.get("/jobs"),
        api.get("/events"),
        api.get("/mentorship"),
      ]);

      const jobs =
        jobsRes.status === "fulfilled"
          ? jobsRes.value.data?.jobs ||
            jobsRes.value.data?.data ||
            jobsRes.value.data ||
            []
          : [];

      const events =
        eventsRes.status === "fulfilled"
          ? eventsRes.value.data?.events ||
            eventsRes.value.data?.data ||
            eventsRes.value.data ||
            []
          : [];

      const mentorships =
        mentorshipRes.status === "fulfilled"
          ? mentorshipRes.value.data?.mentorships ||
            mentorshipRes.value.data?.data ||
            mentorshipRes.value.data ||
            []
          : [];

      setRecommendedJobs(Array.isArray(jobs) ? jobs.slice(0, 3) : []);
      setUpcomingEvents(Array.isArray(events) ? events.slice(0, 3) : []);

      // ======================================
      // COUNT APPLICATIONS FOR THIS STUDENT
      // ======================================
      let applicationsCount = 0;

      if (Array.isArray(jobs)) {
        jobs.forEach((job: any) => {
          if (Array.isArray(job.applications)) {
            applicationsCount += job.applications.filter((app: any) => {
              const studentId =
                typeof app.student === "string"
                  ? app.student
                  : app.student?._id;

              return studentId === user?._id;
            }).length;
          }
        });
      }

      // ======================================
      // COUNT EVENTS ATTENDED
      // ======================================
      let attendedEvents = 0;

      if (Array.isArray(events)) {
        events.forEach((event: any) => {
          if (Array.isArray(event.attendees)) {
            attendedEvents += event.attendees.filter((attendee: any) => {
              const attendeeId =
                typeof attendee === "string" ? attendee : attendee?._id;

              return attendeeId === user?._id;
            }).length;
          }
        });
      }

      // ======================================
      // COUNT MENTORSHIPS
      // ======================================
      let mentorshipCount = 0;

      if (Array.isArray(mentorships)) {
        mentorshipCount = mentorships.filter((mentor: any) => {
          const studentId =
            typeof mentor.student === "string"
              ? mentor.student
              : mentor.student?._id;

          return (
            studentId === user?._id &&
            (mentor.status === "Accepted" || mentor.status === "Completed")
          );
        }).length;
      }

      // ======================================
      // PROFILE COMPLETION
      // ======================================
      let completion = 0;

      if (user?.name) completion += 10;
      if (user?.email) completion += 10;
      if (user?.profileImage) completion += 15;
      if (user?.bio) completion += 15;
      if (user?.skills?.length) completion += 15;
      if (user?.linkedinUrl) completion += 10;
      if (user?.githubUrl) completion += 10;
      if ((user as any)?.resumeUrl) completion += 15;

      const totalPoints =
        applicationsCount * 5 +
        attendedEvents * 3 +
        mentorshipCount * 10 +
        (user?.trustScore || 0);

      setDashboardStats({
        applicationsSent: applicationsCount,
        eventAttendances: attendedEvents,
        mentorshipSessions: mentorshipCount,
        achievementPoints: totalPoints,
        profileCompletion: completion,
      });

      // ======================================
      // RECENT ACTIVITIES
      // ======================================
      const activities: string[] = [];

      if (applicationsCount > 0) {
        activities.push(`Applied to ${applicationsCount} opportunities`);
      }

      if (attendedEvents > 0) {
        activities.push(`Joined ${attendedEvents} events`);
      }

      if (mentorshipCount > 0) {
        activities.push(`Completed ${mentorshipCount} mentorship sessions`);
      }

      activities.push("Updated profile recently");

      setRecentActivities(activities);
    } catch (err) {
      console.error("Dashboard Error:", err);
      setError("Failed to load dashboard data. Please refresh.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user?._id) {
      fetchDashboardData();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?._id]);

  // ==========================================
  // QUICK LINKS
  // ==========================================
  const quickLinks: QuickLink[] = useMemo(
    () => [
      {
        title: "Alumni Directory",
        description: "Browse alumni mentors",
        icon: Users,
        color: "bg-primary/10 text-primary",
        link: "/student/alumni-directory",
      },
      {
        title: "Jobs",
        description: "Find opportunities",
        icon: Briefcase,
        color: "bg-green-100 text-green-600",
        link: "/student/jobs",
      },
      {
        title: "Events",
        description: "Join workshops",
        icon: Calendar,
        color: "bg-blue-100 text-blue-600",
        link: "/student/events",
      },
      {
        title: "Mentorship",
        description: "Accepted mentor connections",
        icon: MessageSquare,
        color: "bg-purple-100 text-purple-600",
        link: "/student/mentorship",
      },
      {
        title: "Search Users",
        description: "Find students & alumni",
        icon: Search,
        color: "bg-orange-100 text-orange-600",
        link: "/student/search",
      },
      {
        title: "Notifications",
        description: "View updates",
        icon: Bell,
        color: "bg-red-100 text-red-600",
        link: "/notifications",
      },
      {
        title: "Guidance Requests",
        description: "Track request status",
        icon: ClipboardList,
        color: "bg-yellow-100 text-yellow-600",
        link: "/student/my-guidance",
      },
      {
        title: "Raise Doubt",
        description: "Ask expert help",
        icon: Sparkles,
        color: "bg-fuchsia-100 text-fuchsia-600",
        link: "/student/raise-doubt",
      },
      {
        title: "AI Assistant",
        description: "Career chatbot",
        icon: Brain,
        color: "bg-violet-100 text-violet-600",
        link: "/student/ai-chat",
      },
      {
        title: "Find My Mentor Match",
        description: "ML mentor match",
        icon: Brain,
        color: "bg-yellow-100 text-yellow-700",
        link: "/student/ml-recommendations",
      },
    ],
    []
  );

  // ==========================================
  // LOADING
  // ==========================================
  if (loading) {
    return (
      <div className="min-h-screen bg-background">
        <Header />

        <div className="flex items-center justify-center h-[80vh]">
          <div className="text-center">
            <Loader2 className="h-12 w-12 animate-spin text-primary mx-auto mb-4" />
            <h2 className="text-2xl font-bold">Loading Dashboard...</h2>
          </div>
        </div>
      </div>
    );
  }

  // ==========================================
  // UI
  // ==========================================
  return (
    <div className="min-h-screen bg-background">
      <Header />

      <main className="max-w-7xl mx-auto px-4 py-6">
        {/* ERROR BANNER */}
        {error && (
          <div className="mb-6 p-4 rounded-xl bg-red-50 border border-red-200 text-red-700 flex items-center justify-between">
            <span>{error}</span>

            <Button variant="ghost" size="sm" onClick={fetchDashboardData}>
              <RefreshCw className="h-4 w-4 mr-1" />
              Retry
            </Button>
          </div>
        )}

        {/* HERO */}
        <motion.div
          initial={{
            opacity: 0,
            y: 30,
          }}
          animate={{
            opacity: 1,
            y: 0,
          }}
          transition={{
            duration: 0.5,
          }}
          className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-primary via-purple-600 to-indigo-600 text-white shadow-2xl mb-10"
        >
          <div className="absolute inset-0 bg-black/10" />

          <div className="relative p-8 md:p-10">
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-8">
              <div>
                <div className="flex items-center gap-3 mb-4">
                  <Sparkles className="h-8 w-8 text-yellow-300" />

                  <Badge className="bg-white/20 border-0 text-white">
                    Student Dashboard
                  </Badge>
                </div>

                <h1 className="text-4xl md:text-5xl font-bold leading-tight">
                  Welcome back, {user?.name || "Student"} 👋
                </h1>

                <p className="text-white/90 mt-4 text-lg max-w-2xl">
                  Manage applications, mentorships, events, networking, and
                  career growth in one place.
                </p>

                <div className="flex flex-wrap gap-4 mt-6">
                  <Button
                    size="lg"
                    className="bg-white text-primary hover:bg-white/90"
                    asChild
                  >
                    <Link to="/student/mentorship">
                      Find Mentors
                      <ArrowRight className="h-4 w-4 ml-2" />
                    </Link>
                  </Button>

                  <Button
                    size="lg"
                    variant="outline"
                    className="border-white text-white hover:bg-white/10"
                    asChild
                  >
                    <Link to="/student/jobs">Explore Jobs</Link>
                  </Button>

                  <Button
                    size="lg"
                    className="bg-yellow-200 text-yellow-950 hover:bg-yellow-300 border border-yellow-400"
                    asChild
                  >
                    <Link to="/student/ml-recommendations">
                      <Brain className="h-4 w-4 mr-2" />
                      Find My Mentor Match
                      <ArrowRight className="h-4 w-4 ml-2" />
                    </Link>
                  </Button>

                  <Button
                    size="lg"
                    variant="outline"
                    className="border-white text-white hover:bg-white/10"
                    onClick={fetchDashboardData}
                  >
                    <RefreshCw className="h-4 w-4 mr-2" />
                    Refresh
                  </Button>
                </div>
              </div>

              <div className="flex justify-center">
                <div className="bg-white/10 backdrop-blur-md rounded-3xl p-8 border border-white/20 text-center">
                  <ContributionBadge
                    points={dashboardStats.achievementPoints}
                    size="lg"
                  />
                  <p className="mt-4 text-white/90">Achievement Score</p>
                </div>
              </div>
            </div>
          </div>
        </motion.div>

        {/* QUICK LINKS */}
        <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-5 mb-10">
          {quickLinks.map((item) => {
            const Icon = item.icon;

            return (
              <Link to={item.link} key={item.title}>
                <Card className="rounded-3xl shadow-md border-0 hover:shadow-xl transition h-full">
                  <CardContent className="p-5">
                    <div
                      className={`h-12 w-12 rounded-2xl flex items-center justify-center mb-4 ${item.color}`}
                    >
                      <Icon className="h-6 w-6" />
                    </div>

                    <h3 className="font-bold text-lg">{item.title}</h3>

                    <p className="text-sm text-muted-foreground mt-1">
                      {item.description}
                    </p>
                  </CardContent>
                </Card>
              </Link>
            );
          })}
        </div>

        {/* STATS */}
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6 mb-10">
          <StatsCard
            title="Applications"
            value={dashboardStats.applicationsSent}
            description="Jobs applied"
            icon={Briefcase}
          />

          <StatsCard
            title="Events"
            value={dashboardStats.eventAttendances}
            description="Events attended"
            icon={Calendar}
          />

          <StatsCard
            title="Mentorships"
            value={dashboardStats.mentorshipSessions}
            description="Guidance sessions"
            icon={MessageSquare}
          />

          <StatsCard
            title="Achievement Score"
            value={dashboardStats.achievementPoints}
            description="Overall engagement"
            icon={Trophy}
            gradient
          />
        </div>

        {/* PROFILE COMPLETION */}
        <Card className="rounded-3xl shadow-xl border-0 mb-10">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Star className="h-5 w-5 text-yellow-500" />
              Profile Completion
            </CardTitle>

            <CardDescription>
              Complete your profile for better opportunities
            </CardDescription>
          </CardHeader>

          <CardContent>
            <div className="space-y-4">
              <div className="flex justify-between">
                <span className="font-medium">Completion Status</span>

                <span className="font-bold text-primary">
                  {dashboardStats.profileCompletion}%
                </span>
              </div>

              <Progress value={dashboardStats.profileCompletion} className="h-3" />

              {dashboardStats.profileCompletion < 100 && (
                <div className="flex justify-end">
                  <Button variant="outline" size="sm" asChild>
                    <Link to="/profile/edit">
                      Complete Profile
                      <ArrowRight className="h-3 w-3 ml-1" />
                    </Link>
                  </Button>
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* RECENT ACTIVITY */}
        {recentActivities.length > 0 && (
          <Card className="rounded-3xl shadow-xl border-0">
            <CardHeader>
              <CardTitle>Recent Activity</CardTitle>
            </CardHeader>

            <CardContent>
              <ul className="space-y-3">
                {recentActivities.map((activity, i) => (
                  <li
                    key={i}
                    className="flex items-center gap-3 text-sm text-muted-foreground"
                  >
                    <div className="h-2 w-2 rounded-full bg-primary" />
                    {activity}
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        )}
      </main>
    </div>
  );
};

export default StudentDashboard;