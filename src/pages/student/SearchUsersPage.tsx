import { useEffect, useMemo, useState } from "react";
import api from "@/utils/api";
import { useNavigate } from "react-router-dom";
import { Header } from "@/components/layout/Header";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import {
  Search,
  Loader2,
  MessageCircle,
  GraduationCap,
  Building2,
  Sparkles,
  Users,
  Briefcase,
  Filter,
  RefreshCw,
  UserCheck,
  Mail,
  Github,
  Linkedin,
  ExternalLink,
  BookOpen,
  CheckCircle2,
} from "lucide-react";

interface UserProfile {
  _id: string;
  identifier?: string;
  name?: string;
  email?: string;
  role?: string;
  phone?: string;
  branch?: string;
  batch?: string;
  year?: string;
  domain?: string;
  company?: string;
  jobRole?: string;
  experience?: string;
  bio?: string;
  skills?: string[];
  interests?: string[];
  linkedinUrl?: string;
  githubUrl?: string;
  portfolioUrl?: string;
  resumeUrl?: string;
  profileImage?: string;
  mentorshipAvailable?: boolean;
  isOnline?: boolean;
  isVerified?: boolean;
  profileCompleted?: boolean;
}

const normalize = (value?: string) => String(value || "").trim();

const getInitial = (name?: string) => {
  return normalize(name).charAt(0).toUpperCase() || "U";
};

const getSkills = (user: UserProfile) => {
  return Array.isArray(user.skills) ? user.skills.filter(Boolean) : [];
};

const getInterests = (user: UserProfile) => {
  return Array.isArray(user.interests) ? user.interests.filter(Boolean) : [];
};

const SearchUsersPage = () => {
  const navigate = useNavigate();
  const { toast } = useToast();

  const [users, setUsers] = useState<UserProfile[]>([]);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");
  const [domainFilter, setDomainFilter] = useState("");
  const [branchFilter, setBranchFilter] = useState("");
  const [skillFilter, setSkillFilter] = useState("");

  const [expandedUserId, setExpandedUserId] = useState<string | null>(null);

  const fetchUsers = async () => {
    try {
      setLoading(true);

      const res = await api.get("/users");

      const list =
        res.data?.users ||
        res.data?.data ||
        (Array.isArray(res.data) ? res.data : []);

      setUsers(Array.isArray(list) ? list : []);
    } catch (error: any) {
      console.log("FETCH USERS ERROR:", error);

      toast({
        title: "Failed to load users",
        description: error.response?.data?.message || "Please check backend.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  const filteredUsers = useMemo(() => {
    const q = search.toLowerCase().trim();
    const domain = domainFilter.toLowerCase().trim();
    const branch = branchFilter.toLowerCase().trim();
    const skill = skillFilter.toLowerCase().trim();

    return users.filter((user) => {
      const skillsText = getSkills(user).join(" ").toLowerCase();
      const interestsText = getInterests(user).join(" ").toLowerCase();

      const searchableText = [
        user.name,
        user.email,
        user.role,
        user.branch,
        user.batch,
        user.year,
        user.domain,
        user.company,
        user.jobRole,
        user.experience,
        user.bio,
        skillsText,
        interestsText,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      const matchesSearch = !q || searchableText.includes(q);

      const matchesRole =
        roleFilter === "all" ||
        String(user.role || "").toLowerCase() === roleFilter;

      const matchesDomain =
        !domain || String(user.domain || "").toLowerCase().includes(domain);

      const matchesBranch =
        !branch || String(user.branch || "").toLowerCase().includes(branch);

      const matchesSkill = !skill || skillsText.includes(skill);

      return (
        matchesSearch &&
        matchesRole &&
        matchesDomain &&
        matchesBranch &&
        matchesSkill
      );
    });
  }, [users, search, roleFilter, domainFilter, branchFilter, skillFilter]);

  const clearFilters = () => {
    setSearch("");
    setRoleFilter("all");
    setDomainFilter("");
    setBranchFilter("");
    setSkillFilter("");
  };

  const totalUsers = users.length;
  const totalStudents = users.filter((u) => u.role === "student").length;
  const totalAlumni = users.filter((u) => u.role === "alumni").length;
  const totalDomains = new Set(
    users
      .map((u) => normalize(u.domain).toLowerCase())
      .filter(Boolean)
  ).size;

  const renderUserCard = (user: UserProfile) => {
    const isAlumni = user.role === "alumni";
    const isStudent = user.role === "student";
    const skills = getSkills(user);
    const interests = getInterests(user);
    const isExpanded = expandedUserId === user._id;

    const subtitle = isAlumni
      ? user.jobRole && user.company
        ? `${user.jobRole} at ${user.company}`
        : user.jobRole || user.company || "Alumni Mentor"
      : user.branch || user.domain || "Student";

    return (
      <Card
        key={user._id}
        className="shadow-xl rounded-3xl border-0 overflow-hidden hover:shadow-2xl transition-all duration-300"
      >
        <div className="bg-gradient-to-r from-primary via-purple-600 to-indigo-600 text-white p-6">
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="h-16 w-16 rounded-2xl bg-white/20 flex items-center justify-center overflow-hidden">
                {user.profileImage ? (
                  <img
                    src={user.profileImage}
                    alt={user.name || "User"}
                    className="h-16 w-16 object-cover"
                  />
                ) : (
                  <span className="text-2xl font-bold">
                    {getInitial(user.name)}
                  </span>
                )}
              </div>

              <div>
                <h2 className="text-2xl font-bold">{user.name || "User"}</h2>
                <p className="text-white/90">{subtitle}</p>
              </div>
            </div>

            <Badge className="bg-white/20 text-white border-0 capitalize rounded-xl">
              {user.role || "member"}
            </Badge>
          </div>
        </div>

        <CardContent className="p-6">
          <div className="flex flex-wrap items-center gap-2 mb-4">
            {user.isVerified && (
              <Badge className="rounded-xl bg-green-100 text-green-700 hover:bg-green-100">
                <CheckCircle2 className="h-3 w-3 mr-1" />
                Verified
              </Badge>
            )}

            {user.isOnline && (
              <Badge className="rounded-xl bg-blue-100 text-blue-700 hover:bg-blue-100">
                Online
              </Badge>
            )}

            {isAlumni && user.mentorshipAvailable !== false && (
              <Badge variant="secondary" className="rounded-xl">
                <UserCheck className="h-3 w-3 mr-1" />
                Mentorship Available
              </Badge>
            )}
          </div>

          <p className="text-muted-foreground mb-5 line-clamp-3 leading-7">
            {user.bio ||
              "AlumniConnect member available for networking, collaboration, and learning."}
          </p>

          <div className="space-y-3 mb-5 text-sm">
            {user.email && (
              <div className="flex items-center gap-3 text-muted-foreground">
                <Mail className="h-4 w-4 text-primary" />
                <span>{user.email}</span>
              </div>
            )}

            {user.domain && (
              <div className="flex items-center gap-3 text-muted-foreground">
                <Briefcase className="h-4 w-4 text-primary" />
                <span>
                  Domain: <span className="font-semibold">{user.domain}</span>
                </span>
              </div>
            )}

            {user.branch && (
              <div className="flex items-center gap-3 text-muted-foreground">
                <GraduationCap className="h-4 w-4 text-primary" />
                <span>Branch: {user.branch}</span>
              </div>
            )}

            {(user.batch || user.year) && (
              <div className="flex items-center gap-3 text-muted-foreground">
                <BookOpen className="h-4 w-4 text-primary" />
                <span>{user.batch ? `Batch: ${user.batch}` : `Year: ${user.year}`}</span>
              </div>
            )}

            {user.company && (
              <div className="flex items-center gap-3 text-muted-foreground">
                <Building2 className="h-4 w-4 text-primary" />
                <span>Company: {user.company}</span>
              </div>
            )}
          </div>

          {skills.length > 0 && (
            <div className="mb-5">
              <p className="text-sm font-semibold mb-2">Skills</p>

              <div className="flex flex-wrap gap-2">
                {skills.slice(0, isExpanded ? skills.length : 6).map((skill) => (
                  <Badge key={skill} variant="secondary" className="rounded-xl">
                    {skill}
                  </Badge>
                ))}

                {!isExpanded && skills.length > 6 && (
                  <Badge variant="outline" className="rounded-xl">
                    +{skills.length - 6}
                  </Badge>
                )}
              </div>
            </div>
          )}

          {isExpanded && interests.length > 0 && (
            <div className="mb-5">
              <p className="text-sm font-semibold mb-2">Interests</p>

              <div className="flex flex-wrap gap-2">
                {interests.map((interest) => (
                  <Badge key={interest} variant="outline" className="rounded-xl">
                    {interest}
                  </Badge>
                ))}
              </div>
            </div>
          )}

          {isExpanded && (
            <div className="flex items-center gap-4 mb-5">
              {user.linkedinUrl && (
                <a
                  href={user.linkedinUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-primary hover:opacity-70 transition"
                >
                  <Linkedin className="h-5 w-5" />
                </a>
              )}

              {user.githubUrl && (
                <a
                  href={user.githubUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-primary hover:opacity-70 transition"
                >
                  <Github className="h-5 w-5" />
                </a>
              )}

              {user.portfolioUrl && (
                <a
                  href={user.portfolioUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-primary hover:opacity-70 transition"
                >
                  <ExternalLink className="h-5 w-5" />
                </a>
              )}
            </div>
          )}

          <div className="flex flex-col sm:flex-row gap-3">
            <Button
              className="flex-1 rounded-xl"
              onClick={() => navigate(`/student/chat/${user._id}`)}
            >
              <MessageCircle className="h-4 w-4 mr-2" />
              Message
            </Button>

            {isAlumni && (
              <Button
                variant="outline"
                className="flex-1 rounded-xl"
                onClick={() => navigate(`/student/guidance/${user._id}`)}
              >
                Request Guidance
              </Button>
            )}

            <Button
              variant="ghost"
              className="rounded-xl"
              onClick={() =>
                setExpandedUserId(isExpanded ? null : user._id)
              }
            >
              {isExpanded ? "Less" : "Details"}
            </Button>
          </div>

          {isStudent && (
            <p className="text-xs text-muted-foreground mt-4">
              Student users are shown for peer networking, project collaboration,
              and community connection.
            </p>
          )}
        </CardContent>
      </Card>
    );
  };

  return (
    <div className="min-h-screen bg-background">
      <Header />

      <main className="max-w-7xl mx-auto px-4 py-8">
        {/* HERO */}
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-primary via-purple-600 to-indigo-600 text-white shadow-2xl mb-10">
          <div className="absolute inset-0 bg-black/10" />

          <div className="relative p-8 md:p-10">
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-8">
              <div>
                <div className="flex items-center gap-5 mb-5">
                  <div className="h-20 w-20 rounded-3xl bg-white/20 backdrop-blur-sm flex items-center justify-center">
                    <Users className="h-10 w-10 text-white" />
                  </div>

                  <div>
                    <h1 className="text-4xl md:text-5xl font-bold">
                      Search Users
                    </h1>

                    <p className="text-white/90 mt-3 text-lg max-w-2xl">
                      Discover students and alumni by name, role, skills, branch,
                      domain, company, and interests.
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap gap-3">
                  <Badge className="bg-white/20 border-0 text-white">
                    Total Users: {totalUsers}
                  </Badge>

                  <Badge className="bg-white/20 border-0 text-white">
                    Students: {totalStudents}
                  </Badge>

                  <Badge className="bg-white/20 border-0 text-white">
                    Alumni: {totalAlumni}
                  </Badge>

                  <Badge className="bg-white/20 border-0 text-white">
                    Domains: {totalDomains}
                  </Badge>
                </div>
              </div>

              <div className="bg-white/10 backdrop-blur-md rounded-3xl p-6 w-full lg:w-[340px]">
                <h3 className="font-bold text-2xl mb-4">Search Purpose</h3>

                <div className="space-y-3">
                  <p className="flex items-center gap-3">
                    <GraduationCap className="h-5 w-5" />
                    Find student peers
                  </p>

                  <p className="flex items-center gap-3">
                    <UserCheck className="h-5 w-5" />
                    Discover alumni mentors
                  </p>

                  <p className="flex items-center gap-3">
                    <MessageCircle className="h-5 w-5" />
                    Start networking
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* SEARCH + FILTER */}
        <Card className="rounded-3xl border-0 shadow-xl mb-8">
          <CardContent className="p-6">
            <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
              <div className="relative md:col-span-4">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />

                <Input
                  placeholder="Search name, company, domain, skill..."
                  className="pl-12 h-12 rounded-2xl"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>

              <div className="relative md:col-span-2">
                <Filter className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />

                <select
                  value={roleFilter}
                  onChange={(e) => setRoleFilter(e.target.value)}
                  className="w-full h-12 rounded-2xl border border-input bg-background pl-12 pr-4"
                >
                  <option value="all">All Roles</option>
                  <option value="student">Students</option>
                  <option value="alumni">Alumni</option>
                </select>
              </div>

              <div className="md:col-span-2">
                <Input
                  placeholder="Domain"
                  className="h-12 rounded-2xl"
                  value={domainFilter}
                  onChange={(e) => setDomainFilter(e.target.value)}
                />
              </div>

              <div className="md:col-span-2">
                <Input
                  placeholder="Branch"
                  className="h-12 rounded-2xl"
                  value={branchFilter}
                  onChange={(e) => setBranchFilter(e.target.value)}
                />
              </div>

              <div className="md:col-span-2">
                <Input
                  placeholder="Skill"
                  className="h-12 rounded-2xl"
                  value={skillFilter}
                  onChange={(e) => setSkillFilter(e.target.value)}
                />
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-3 mt-5">
              <Button
                variant="outline"
                className="rounded-2xl"
                onClick={clearFilters}
              >
                Clear Filters
              </Button>

              <Button
                variant="outline"
                className="rounded-2xl"
                onClick={fetchUsers}
                disabled={loading}
              >
                {loading ? (
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                ) : (
                  <RefreshCw className="h-4 w-4 mr-2" />
                )}
                Refresh
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* RESULT STATS */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-10">
          <Card className="rounded-3xl shadow-xl border-0">
            <CardContent className="p-6 flex items-center gap-4">
              <div className="h-14 w-14 rounded-2xl bg-primary/10 flex items-center justify-center">
                <Users className="h-7 w-7 text-primary" />
              </div>

              <div>
                <p className="text-muted-foreground text-sm">Results</p>
                <h2 className="text-3xl font-bold">{filteredUsers.length}</h2>
              </div>
            </CardContent>
          </Card>

          <Card className="rounded-3xl shadow-xl border-0">
            <CardContent className="p-6 flex items-center gap-4">
              <div className="h-14 w-14 rounded-2xl bg-blue-100 flex items-center justify-center">
                <GraduationCap className="h-7 w-7 text-blue-600" />
              </div>

              <div>
                <p className="text-muted-foreground text-sm">Students</p>
                <h2 className="text-3xl font-bold">
                  {filteredUsers.filter((u) => u.role === "student").length}
                </h2>
              </div>
            </CardContent>
          </Card>

          <Card className="rounded-3xl shadow-xl border-0">
            <CardContent className="p-6 flex items-center gap-4">
              <div className="h-14 w-14 rounded-2xl bg-purple-100 flex items-center justify-center">
                <Briefcase className="h-7 w-7 text-purple-600" />
              </div>

              <div>
                <p className="text-muted-foreground text-sm">Alumni</p>
                <h2 className="text-3xl font-bold">
                  {filteredUsers.filter((u) => u.role === "alumni").length}
                </h2>
              </div>
            </CardContent>
          </Card>

          <Card className="rounded-3xl shadow-xl border-0">
            <CardContent className="p-6 flex items-center gap-4">
              <div className="h-14 w-14 rounded-2xl bg-green-100 flex items-center justify-center">
                <Sparkles className="h-7 w-7 text-green-600" />
              </div>

              <div>
                <p className="text-muted-foreground text-sm">Verified</p>
                <h2 className="text-3xl font-bold">
                  {filteredUsers.filter((u) => u.isVerified).length}
                </h2>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* USERS */}
        {loading ? (
          <div className="text-center py-24">
            <Loader2 className="h-12 w-12 animate-spin mx-auto text-primary mb-4" />
            <h2 className="text-3xl font-bold mb-2">Loading Users...</h2>
            <p className="text-muted-foreground">
              Fetching students and alumni from the platform.
            </p>
          </div>
        ) : filteredUsers.length === 0 ? (
          <div className="text-center py-24">
            <Sparkles className="h-14 w-14 mx-auto text-primary mb-5" />

            <h2 className="text-3xl font-bold mb-2">No Users Found</h2>

            <p className="text-muted-foreground mb-6">
              Try changing the search keyword or clearing filters.
            </p>

            <Button onClick={clearFilters} className="rounded-2xl">
              Clear Filters
            </Button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-8">
            {filteredUsers.map(renderUserCard)}
          </div>
        )}
      </main>
    </div>
  );
};

export default SearchUsersPage;