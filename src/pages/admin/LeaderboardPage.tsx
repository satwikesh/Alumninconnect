import { Header } from "@/components/layout/Header";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Trophy, Medal, Star, GraduationCap, TrendingUp,
  Sparkles, Crown, Users, Award, ArrowUpRight,
  Loader2, RefreshCw, User,
} from "lucide-react";
import { useEffect, useState } from "react";
import api from "@/utils/api";
import { useToast } from "@/hooks/use-toast";

// ==========================================
// COMPONENT
// ==========================================
const LeaderboardPage = () => {
  const { toast } = useToast();
  const [contributors, setContributors] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    total: 0,
    totalPoints: 0,
    totalMentorships: 0,
  });

  // ========================================
  // FETCH REAL LEADERBOARD DATA
  // ========================================
  const fetchLeaderboard = async () => {
    try {
      setLoading(true);

      // Fetch all users from backend
      const response = await api.get("/users");
      const data = response.data;
      const allUsers = data?.users || data?.data || (Array.isArray(data) ? data : []);

      // Sort by trustScore descending, take top 10
      const sorted = [...allUsers]
        .sort((a, b) => (b.trustScore || 0) - (a.trustScore || 0))
        .slice(0, 10);

      setContributors(sorted);

      setStats({
        total: sorted.length,
        totalPoints: sorted.reduce((acc, u) => acc + (u.trustScore || 0), 0),
        totalMentorships: sorted.reduce((acc, u) => acc + (u.mentorshipCount || 0), 0),
      });

    } catch (error) {
      console.log("LEADERBOARD ERROR:", error);
      toast({
        title: "Error",
        description: "Failed to load leaderboard data",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLeaderboard();
  }, []);

  // ========================================
  // RANK ICON
  // ========================================
  const getRankIcon = (index: number) => {
    switch (index) {
      case 0: return <Trophy className="h-7 w-7 text-yellow-400" />;
      case 1: return <Medal className="h-7 w-7 text-gray-300" />;
      case 2: return <Medal className="h-7 w-7 text-amber-600" />;
      default: return <Star className="h-6 w-6 text-primary" />;
    }
  };

  // ========================================
  // CARD STYLE
  // ========================================
  const getCardStyle = (index: number) => {
    switch (index) {
      case 0: return "bg-gradient-to-r from-yellow-500 to-amber-500 text-white";
      case 1: return "bg-gradient-to-r from-gray-400 to-gray-500 text-white";
      case 2: return "bg-gradient-to-r from-amber-600 to-orange-500 text-white";
      default: return "bg-background";
    }
  };

  // ========================================
  // ROLE BADGE COLOR
  // ========================================
  const getRoleBadge = (role: string) => {
    switch (role) {
      case "alumni": return "bg-purple-100 text-purple-700";
      case "student": return "bg-blue-100 text-blue-700";
      case "faculty": return "bg-green-100 text-green-700";
      default: return "bg-gray-100 text-gray-700";
    }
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
            <h2 className="text-2xl font-bold">Loading Leaderboard...</h2>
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

      <main className="max-w-7xl mx-auto px-4 py-6">

        {/* HERO */}
        <div className="mb-10">
          <div className="rounded-3xl overflow-hidden bg-gradient-to-r from-primary via-purple-600 to-indigo-700 text-white shadow-2xl">
            <div className="p-8 md:p-10">
              <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-8">
                <div>
                  <div className="flex items-center gap-3 mb-4">
                    <Sparkles className="h-8 w-8 text-yellow-300" />
                    <Badge className="bg-white/20 border-0 text-white">Leaderboard</Badge>
                  </div>
                  <h1 className="text-4xl md:text-5xl font-bold leading-tight">
                    Top Contributors 🏆
                  </h1>
                  <p className="text-white/90 mt-4 text-lg max-w-2xl">
                    Recognizing users who make the biggest impact through mentorship, engagement, and profile completeness.
                  </p>
                  <div className="flex flex-wrap gap-4 mt-6">
                    <Button
                      className="bg-white text-primary hover:bg-white/90 rounded-2xl"
                      onClick={fetchLeaderboard}
                    >
                      <RefreshCw className="h-4 w-4 mr-2" /> Refresh
                    </Button>
                  </div>
                </div>

                {/* TOP 1 SHOWCASE */}
                {contributors[0] && (
                  <div className="bg-white/10 backdrop-blur-md rounded-3xl p-8 border border-white/20 text-center">
                    <div className="h-20 w-20 rounded-full bg-white/20 flex items-center justify-center mx-auto mb-4">
                      <Crown className="h-10 w-10 text-yellow-300" />
                    </div>
                    <h2 className="text-3xl font-bold">{contributors[0]?.name}</h2>
                    <p className="text-white/80 mt-1 capitalize">{contributors[0]?.role}</p>
                    <p className="text-white/80 mt-1">{contributors[0]?.company || contributors[0]?.domain || ''}</p>
                    <div className="mt-4 text-4xl font-bold">
                      {contributors[0]?.trustScore || 0}
                    </div>
                    <p className="text-white/70 text-sm">Trust Score</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* STATS */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-10">
          <Card className="rounded-3xl shadow-xl border-0">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-muted-foreground">Total Contributors</p>
                  <h2 className="text-4xl font-bold mt-2">{stats.total}</h2>
                </div>
                <div className="h-14 w-14 rounded-2xl bg-primary/10 flex items-center justify-center">
                  <Users className="h-7 w-7 text-primary" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="rounded-3xl shadow-xl border-0">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-muted-foreground">Total Trust Points</p>
                  <h2 className="text-4xl font-bold mt-2">{stats.totalPoints}</h2>
                </div>
                <div className="h-14 w-14 rounded-2xl bg-yellow-100 flex items-center justify-center">
                  <Award className="h-7 w-7 text-yellow-600" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="rounded-3xl shadow-xl border-0">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-muted-foreground">Total Mentorships</p>
                  <h2 className="text-4xl font-bold mt-2">{stats.totalMentorships}</h2>
                </div>
                <div className="h-14 w-14 rounded-2xl bg-green-100 flex items-center justify-center">
                  <GraduationCap className="h-7 w-7 text-green-600" />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* LEADERBOARD LIST */}
        {contributors.length === 0 ? (
          <Card className="rounded-3xl shadow-xl border-0">
            <CardContent className="py-16 text-center">
              <Trophy className="h-16 w-16 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-xl font-bold mb-2">No Contributors Yet</h3>
              <p className="text-muted-foreground">
                Users will appear here as they complete profiles and engage with the platform.
              </p>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-5">
            {contributors.map((contributor, index) => (
              <Card
                key={contributor._id}
                className={`rounded-3xl shadow-xl border-0 overflow-hidden transition-all duration-300 hover:scale-[1.01] hover:shadow-2xl ${getCardStyle(index)}`}
              >
                <CardContent className="p-6">
                  <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">

                    {/* LEFT */}
                    <div className="flex items-center gap-5">
                      {/* RANK */}
                      <div className="h-16 w-16 rounded-2xl bg-white/20 backdrop-blur-md flex items-center justify-center flex-shrink-0">
                        {getRankIcon(index)}
                      </div>

                      {/* AVATAR */}
                      <div className="h-14 w-14 rounded-full bg-white/20 flex items-center justify-center flex-shrink-0">
                        {contributor.profileImage ? (
                          <img
                            src={contributor.profileImage}
                            className="h-14 w-14 rounded-full object-cover"
                            alt={contributor.name}
                          />
                        ) : (
                          <User className="h-7 w-7" />
                        )}
                      </div>

                      {/* INFO */}
                      <div>
                        <div className="flex items-center gap-3 flex-wrap">
                          <h2 className="text-2xl font-bold">{contributor.name}</h2>
                          {index < 3 && (
                            <Badge className="bg-white text-primary border-0">
                              Top {index + 1}
                            </Badge>
                          )}
                          <Badge className={`border-0 ${index < 3 ? 'bg-white/20 text-white' : getRoleBadge(contributor.role)}`}>
                            {contributor.role}
                          </Badge>
                        </div>
                        <div className="flex items-center gap-2 mt-2 opacity-90">
                          <GraduationCap className="h-4 w-4" />
                          <span>{contributor.company || contributor.domain || contributor.branch || 'Member'}</span>
                        </div>
                        {contributor.batch && (
                          <p className="text-sm opacity-70 mt-1">Batch {contributor.batch}</p>
                        )}
                      </div>
                    </div>

                    {/* RIGHT */}
                    <div className="flex flex-wrap items-center gap-8">
                      <div className="text-center">
                        <p className="text-sm opacity-80">Trust Score</p>
                        <h3 className="text-3xl font-bold">{contributor.trustScore || 0}</h3>
                      </div>
                      <div className="text-center">
                        <p className="text-sm opacity-80">Mentorships</p>
                        <h3 className="text-3xl font-bold">{contributor.mentorshipCount || 0}</h3>
                      </div>
                      <div className="text-center">
                        <p className="text-sm opacity-80">Profile</p>
                        <h3 className="text-3xl font-bold">{contributor.profileStrength || 'Beginner'}</h3>
                      </div>
                    </div>

                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}

      </main>
    </div>
  );
};

export default LeaderboardPage;