import { Header } from "@/components/layout/Header";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";

import {
  User,
  Github,
  Linkedin,
  Search,
  MessageCircle,
  Briefcase,
  Users,
  ExternalLink,
  Loader2,
  RefreshCw,
  Building2,
  MapPin,
  GraduationCap,
  Mail,
  CheckCircle2,
} from "lucide-react";

import { useState, useEffect, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import api from "@/utils/api";
import { useToast } from "@/hooks/use-toast";


// ==========================================
// TYPES
// ==========================================
interface Alumni {
  _id: string;
  name?: string;
  email?: string;
  identifier?: string;
  role?: string;
  branch?: string;
  batch?: string;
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
}


// ==========================================
// COMPONENT
// ==========================================
export const AlumniDirectory = () => {
  const navigate = useNavigate();
  const { toast } = useToast();

  const [alumni, setAlumni] = useState<Alumni[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");


  // ========================================
  // FETCH ALUMNI
  // ========================================
  const fetchAlumni = async () => {
    try {
      setLoading(true);

      const response = await api.get("/users/alumni");

      const data = response.data;

      const list =
        data?.alumni ||
        data?.users ||
        data?.profiles ||
        (Array.isArray(data) ? data : []);

      setAlumni(Array.isArray(list) ? list : []);
    } catch (error: any) {
      console.log("FETCH ALUMNI ERROR:", error);

      toast({
        title: "Error",
        description: "Failed to load alumni. Please try again.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAlumni();
  }, []);


  // ========================================
  // HELPERS
  // ========================================
  const normalize = (value?: string) => {
    return String(value || "").trim();
  };

  const getAlumniSubtitle = (alum: Alumni) => {
    const jobRole = normalize(alum.jobRole);
    const company = normalize(alum.company);

    if (jobRole && company) {
      return `${jobRole} at ${company}`;
    }

    if (jobRole) {
      return jobRole;
    }

    if (company) {
      return `Alumni at ${company}`;
    }

    if (alum.domain) {
      return `${alum.domain} Alumni Mentor`;
    }

    return "Alumni Mentor";
  };

  const getInitial = (name?: string) => {
    return normalize(name).charAt(0).toUpperCase() || "A";
  };

  const getSkills = (alum: Alumni) => {
    return Array.isArray(alum.skills)
      ? alum.skills.filter(Boolean)
      : [];
  };

  const isMentorAvailable = (alum: Alumni) => {
    return alum.mentorshipAvailable !== false;
  };


  // ========================================
  // FILTER ALUMNI
  // Search by name, email, company, job role,
  // domain, branch, batch, skills, interests
  // ========================================
  const filteredAlumni = useMemo(() => {
    if (!searchQuery.trim()) return alumni;

    const q = searchQuery.toLowerCase();

    return alumni.filter((a) => {
      const skillsText = getSkills(a).join(" ").toLowerCase();
      const interestsText = Array.isArray(a.interests)
        ? a.interests.join(" ").toLowerCase()
        : "";

      const searchableText = [
        a.name,
        a.email,
        a.company,
        a.jobRole,
        a.domain,
        a.branch,
        a.batch,
        a.experience,
        a.bio,
        skillsText,
        interestsText,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      return searchableText.includes(q);
    });
  }, [alumni, searchQuery]);


  // ========================================
  // STATS
  // ========================================
  const totalAlumni = alumni.length;

  const availableMentors = alumni.filter(isMentorAvailable).length;

  const companiesCount = new Set(
    alumni
      .map((a) => normalize(a.company))
      .filter(Boolean)
      .map((c) => c.toLowerCase())
  ).size;

  const domainsCount = new Set(
    alumni
      .map((a) => normalize(a.domain))
      .filter(Boolean)
      .map((d) => d.toLowerCase())
  ).size;


  // ========================================
  // LOADING UI
  // ========================================
  if (loading) {
    return (
      <div className="min-h-screen bg-background">
        <Header />

        <div className="flex items-center justify-center h-[80vh]">
          <div className="text-center">
            <Loader2 className="h-12 w-12 animate-spin text-primary mx-auto mb-4" />
            <h2 className="text-2xl font-bold">Loading Alumni...</h2>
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
        {/* PAGE HEADER */}
        <div className="mb-8 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div>
            <h1 className="text-4xl font-bold mb-2">
              Alumni Directory
            </h1>

            <p className="text-muted-foreground max-w-2xl">
              Connect with successful alumni, discover mentors, and industry professionals.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <Badge className="bg-primary text-white px-5 py-2 text-sm rounded-2xl">
              <Users className="h-4 w-4 mr-2" />
              {filteredAlumni.length} Alumni Found
            </Badge>

            <Button variant="outline" size="sm" onClick={fetchAlumni}>
              <RefreshCw className="h-4 w-4 mr-1" />
              Refresh
            </Button>
          </div>
        </div>


        {/* STATS */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-6 mb-8">
          {[
            {
              label: "Total Alumni",
              value: totalAlumni,
              icon: Users,
            },
            {
              label: "Available Mentors",
              value: availableMentors,
              icon: CheckCircle2,
            },
            {
              label: "Companies",
              value: companiesCount,
              icon: Building2,
            },
            {
              label: "Domains",
              value: domainsCount,
              icon: Briefcase,
            },
          ].map((stat) => (
            <Card key={stat.label} className="shadow-md border-0 rounded-3xl">
              <CardContent className="pt-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">
                      {stat.label}
                    </p>

                    <p className="text-3xl font-bold">
                      {stat.value}
                    </p>
                  </div>

                  <div className="h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center">
                    <stat.icon className="h-6 w-6 text-primary" />
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>


        {/* SEARCH */}
        <div className="mb-8">
          <div className="relative max-w-2xl">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />

            <Input
              type="text"
              placeholder="Search by name, company, job role, domain, branch, or skills..."
              className="pl-10 h-12 rounded-xl"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
        </div>


        {/* ALUMNI LIST */}
        <div className="space-y-5">
          {filteredAlumni.length === 0 ? (
            <div className="text-center py-20">
              <Users className="h-16 w-16 text-muted-foreground mx-auto mb-4" />

              <h2 className="text-2xl font-bold mb-2">
                No Alumni Found
              </h2>

              <p className="text-muted-foreground">
                {searchQuery
                  ? "Try searching with another keyword."
                  : "No alumni registered yet."}
              </p>
            </div>
          ) : (
            filteredAlumni.map((alum) => {
              const skills = getSkills(alum);

              return (
                <Card
                  key={alum._id}
                  className="shadow-md hover:shadow-xl transition-all duration-300 border-0 rounded-3xl"
                >
                  <CardContent className="p-6">
                    <div className="flex flex-col xl:flex-row xl:items-start xl:justify-between gap-6">
                      {/* LEFT DETAILS */}
                      <div className="flex items-start gap-5 flex-1">
                        <div className="h-20 w-20 rounded-full bg-gradient-to-r from-primary to-purple-600 flex items-center justify-center flex-shrink-0 shadow-lg overflow-hidden">
                          {alum.profileImage ? (
                            <img
                              src={alum.profileImage}
                              alt={alum.name || "Alumni"}
                              className="h-20 w-20 rounded-full object-cover"
                            />
                          ) : (
                            <span className="text-white text-3xl font-bold">
                              {getInitial(alum.name)}
                            </span>
                          )}
                        </div>

                        <div className="flex-1 min-w-0">
                          <div className="flex flex-wrap items-center gap-2 mb-2">
                            <h2 className="text-2xl font-bold">
                              {alum.name || "Unnamed Alumni"}
                            </h2>

                            {alum.isVerified && (
                              <Badge className="bg-green-100 text-green-700">
                                Verified
                              </Badge>
                            )}

                            {isMentorAvailable(alum) && (
                              <Badge className="bg-blue-100 text-blue-700">
                                Available for Mentorship
                              </Badge>
                            )}
                          </div>

                          <p className="text-base font-medium text-muted-foreground mb-4">
                            {getAlumniSubtitle(alum)}
                          </p>

                          <div className="flex flex-wrap gap-4 mb-4">
                            {alum.domain && (
                              <div className="flex items-center gap-1 text-sm text-muted-foreground">
                                <Briefcase className="h-4 w-4" />
                                {alum.domain}
                              </div>
                            )}

                            {alum.branch && (
                              <div className="flex items-center gap-1 text-sm text-muted-foreground">
                                <GraduationCap className="h-4 w-4" />
                                {alum.branch}
                              </div>
                            )}

                            {alum.batch && (
                              <div className="flex items-center gap-1 text-sm text-muted-foreground">
                                <MapPin className="h-4 w-4" />
                                Batch {alum.batch}
                              </div>
                            )}

                            {alum.email && (
                              <div className="flex items-center gap-1 text-sm text-muted-foreground">
                                <Mail className="h-4 w-4" />
                                {alum.email}
                              </div>
                            )}
                          </div>

                          {alum.bio && (
                            <p className="text-sm text-muted-foreground leading-7 mb-4 max-w-4xl">
                              {alum.bio}
                            </p>
                          )}

                          {skills.length > 0 && (
                            <div className="mb-4">
                              <p className="text-sm font-semibold mb-2">
                                Skills
                              </p>

                              <div className="flex flex-wrap gap-2">
                                {skills.slice(0, 8).map((skill) => (
                                  <Badge
                                    key={skill}
                                    variant="outline"
                                    className="text-xs rounded-xl"
                                  >
                                    {skill}
                                  </Badge>
                                ))}

                                {skills.length > 8 && (
                                  <Badge
                                    variant="outline"
                                    className="text-xs rounded-xl"
                                  >
                                    +{skills.length - 8} more
                                  </Badge>
                                )}
                              </div>
                            </div>
                          )}

                          <div className="flex items-center gap-4">
                            {alum.linkedinUrl && (
                              <a
                                href={alum.linkedinUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-primary hover:opacity-70 transition"
                              >
                                <Linkedin className="h-5 w-5" />
                              </a>
                            )}

                            {alum.githubUrl && (
                              <a
                                href={alum.githubUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-primary hover:opacity-70 transition"
                              >
                                <Github className="h-5 w-5" />
                              </a>
                            )}
                          </div>
                        </div>
                      </div>


                      {/* ACTIONS */}
                      <div className="flex flex-col gap-3 xl:w-56">
                        <Button
                          className="w-full"
                          onClick={() =>
                            navigate(`/student/guidance/${alum._id}`)
                          }
                        >
                          <MessageCircle className="h-4 w-4 mr-2" />
                          Request Guidance
                        </Button>

                        <Button
                          variant="outline"
                          className="w-full"
                          onClick={() =>
                            navigate(`/student/chat/${alum._id}`)
                          }
                        >
                          <ExternalLink className="h-4 w-4 mr-2" />
                          Message
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })
          )}
        </div>
      </main>
    </div>
  );
};

export default AlumniDirectory;