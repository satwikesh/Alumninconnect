import { useEffect, useMemo, useState } from "react";
import api from "@/utils/api";
import { Header } from "@/components/layout/Header";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import {
  Briefcase,
  Building2,
  MapPin,
  Search,
  Bookmark,
  BookmarkCheck,
  Send,
  CalendarDays,
  IndianRupee,
  Loader2,
  ExternalLink,
  RefreshCw,
  CheckCircle2,
  ClipboardList,
  Users,
} from "lucide-react";

interface Job {
  _id: string;
  title: string;
  company: string;
  location: string;
  type: string;
  experienceLevel?: string;
  description: string;
  skillsRequired?: string[];
  preferredSkills?: string[];
  eligibility?: string;
  experienceRequired?: string;
  salary?: string;
  applyLink?: string;
  deadline?: string;
  postedBy?: any;
  postedByName?: string;
  isSaved?: boolean;
  hasApplied?: boolean;
  totalSaved?: number;
  totalApplications?: number;
  createdAt?: string;
}

const formatDate = (date?: string | null) => {
  if (!date) return "Not provided";
  return new Date(date).toLocaleDateString();
};

const JobsPage = () => {
  const [activeTab, setActiveTab] = useState<"all" | "saved" | "applied">("all");
  const [jobs, setJobs] = useState<Job[]>([]);
  const [savedJobs, setSavedJobs] = useState<Job[]>([]);
  const [applications, setApplications] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [savingJobId, setSavingJobId] = useState<string | null>(null);
  const [applyingJobId, setApplyingJobId] = useState<string | null>(null);
  const [keyword, setKeyword] = useState("");

  const { toast } = useToast();

  const filteredJobs = useMemo(() => {
    const source =
      activeTab === "saved"
        ? savedJobs
        : activeTab === "applied"
        ? applications.map((item) => item.job).filter(Boolean)
        : jobs;

    if (!keyword.trim()) return source;

    const q = keyword.toLowerCase();

    return source.filter((job: Job) => {
      return (
        job.title?.toLowerCase().includes(q) ||
        job.company?.toLowerCase().includes(q) ||
        job.location?.toLowerCase().includes(q) ||
        job.type?.toLowerCase().includes(q) ||
        job.skillsRequired?.some((skill) => skill.toLowerCase().includes(q))
      );
    });
  }, [activeTab, jobs, savedJobs, applications, keyword]);

  const fetchAllJobs = async () => {
    try {
      setLoading(true);
      const res = await api.get("/jobs");
      setJobs(res.data?.jobs || []);
    } catch (err: any) {
      console.error("FETCH JOBS ERROR:", err);
      toast({
        title: "Failed to load jobs",
        description: err.response?.data?.message || "Please check backend.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const fetchSavedJobs = async () => {
    try {
      const res = await api.get("/jobs/saved");
      setSavedJobs(res.data?.jobs || []);
    } catch (err: any) {
      console.error("FETCH SAVED JOBS ERROR:", err);
    }
  };

  const fetchApplications = async () => {
    try {
      const res = await api.get("/jobs/my-applications");
      setApplications(res.data?.applications || []);
    } catch (err: any) {
      console.error("FETCH APPLICATIONS ERROR:", err);
    }
  };

  const refreshAll = async () => {
    await Promise.all([fetchAllJobs(), fetchSavedJobs(), fetchApplications()]);
  };

  useEffect(() => {
    refreshAll();
  }, []);

  const saveJob = async (jobId: string) => {
    try {
      setSavingJobId(jobId);

      const res = await api.post(`/jobs/${jobId}/save`);

      const isSaved = Boolean(res.data?.saved);
      const totalSaved = Number(res.data?.totalSaved || 0);

      const updateJobState = (job: Job) =>
        job._id === jobId
          ? {
              ...job,
              isSaved,
              totalSaved,
            }
          : job;

      setJobs((prev) => prev.map(updateJobState));

      if (isSaved) {
        const savedJob = jobs.find((job) => job._id === jobId);
        if (savedJob) {
          setSavedJobs((prev) => {
            const exists = prev.some((job) => job._id === jobId);
            if (exists) {
              return prev.map(updateJobState);
            }
            return [{ ...savedJob, isSaved: true, totalSaved }, ...prev];
          });
        }
      } else {
        setSavedJobs((prev) => prev.filter((job) => job._id !== jobId));
      }

      toast({
        title: isSaved ? "Job saved" : "Job removed",
        description: isSaved
          ? "You can view this under Saved Jobs."
          : "Job removed from Saved Jobs.",
      });

      await fetchSavedJobs();
      await fetchAllJobs();
    } catch (err: any) {
      console.error("SAVE JOB ERROR:", err);
      toast({
        title: "Failed to save job",
        description: err.response?.data?.message || "Please check backend.",
        variant: "destructive",
      });
    } finally {
      setSavingJobId(null);
    }
  };

  const applyJob = async (job: Job) => {
    if (job.applyLink) {
      window.open(job.applyLink, "_blank");
    }

    try {
      setApplyingJobId(job._id);

      await api.post(`/jobs/${job._id}/apply`, {
        coverLetter: "",
      });

      setJobs((prev) =>
        prev.map((item) =>
          item._id === job._id
            ? {
                ...item,
                hasApplied: true,
                totalApplications: (item.totalApplications || 0) + 1,
              }
            : item
        )
      );

      setSavedJobs((prev) =>
        prev.map((item) =>
          item._id === job._id
            ? {
                ...item,
                hasApplied: true,
                totalApplications: (item.totalApplications || 0) + 1,
              }
            : item
        )
      );

      toast({
        title: "Applied successfully",
        description: "Your application has been submitted.",
      });

      await fetchApplications();
    } catch (err: any) {
      console.error("APPLY JOB ERROR:", err);

      if (err.response?.data?.message === "Already applied for this job") {
        toast({
          title: "Already applied",
          description: "You have already applied for this job.",
        });
      } else {
        toast({
          title: "Failed to apply",
          description: err.response?.data?.message || "Please check backend.",
          variant: "destructive",
        });
      }
    } finally {
      setApplyingJobId(null);
    }
  };

  const savedCount = savedJobs.length;
  const appliedCount = applications.length;

  const renderJobCard = (job: Job) => {
    const isSaved = Boolean(job.isSaved);
    const isApplied = Boolean(job.hasApplied);

    return (
      <Card key={job._id} className="rounded-3xl shadow-lg border-0 overflow-hidden">
        <CardContent className="p-6">
          <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-5">
            <div className="flex-1">
              <div className="flex flex-wrap items-center gap-3 mb-3">
                <h3 className="text-2xl font-bold">{job.title}</h3>
                <Badge className="rounded-xl">{job.type}</Badge>
                {isApplied && (
                  <Badge variant="secondary" className="rounded-xl">
                    <CheckCircle2 className="h-3 w-3 mr-1" />
                    Applied
                  </Badge>
                )}
                {isSaved && (
                  <Badge variant="outline" className="rounded-xl">
                    <BookmarkCheck className="h-3 w-3 mr-1" />
                    Saved
                  </Badge>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm text-muted-foreground mb-4">
                <p className="flex items-center gap-2">
                  <Building2 className="h-4 w-4" />
                  {job.company}
                </p>
                <p className="flex items-center gap-2">
                  <MapPin className="h-4 w-4" />
                  {job.location}
                </p>
                <p className="flex items-center gap-2">
                  <CalendarDays className="h-4 w-4" />
                  Deadline: {formatDate(job.deadline)}
                </p>
                <p className="flex items-center gap-2">
                  <IndianRupee className="h-4 w-4" />
                  {job.salary || "Not disclosed"}
                </p>
              </div>

              <p className="text-muted-foreground leading-7 line-clamp-3 mb-4">
                {job.description}
              </p>

              <div className="flex flex-wrap gap-2 mb-4">
                {job.skillsRequired?.map((skill) => (
                  <Badge key={skill} variant="secondary" className="rounded-xl capitalize">
                    {skill}
                  </Badge>
                ))}
              </div>

              <div className="flex flex-wrap gap-5 text-sm text-muted-foreground">
                <span className="flex items-center gap-2">
                  <Bookmark className="h-4 w-4" />
                  Saved by {job.totalSaved || 0}
                </span>

                <span className="flex items-center gap-2">
                  <Users className="h-4 w-4" />
                  Applicants {job.totalApplications || 0}
                </span>

                {job.experienceRequired && (
                  <span className="flex items-center gap-2">
                    <ClipboardList className="h-4 w-4" />
                    {job.experienceRequired}
                  </span>
                )}
              </div>
            </div>

            <div className="flex flex-col sm:flex-row lg:flex-col gap-3 min-w-[190px]">
              <Button
                variant={isSaved ? "default" : "outline"}
                className="rounded-2xl"
                disabled={savingJobId === job._id}
                onClick={() => saveJob(job._id)}
              >
                {savingJobId === job._id ? (
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                ) : isSaved ? (
                  <BookmarkCheck className="h-4 w-4 mr-2" />
                ) : (
                  <Bookmark className="h-4 w-4 mr-2" />
                )}
                {isSaved ? "Saved" : "Save Job"}
              </Button>

              <Button
                className="rounded-2xl"
                disabled={isApplied || applyingJobId === job._id}
                onClick={() => applyJob(job)}
              >
                {applyingJobId === job._id ? (
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                ) : job.applyLink ? (
                  <ExternalLink className="h-4 w-4 mr-2" />
                ) : (
                  <Send className="h-4 w-4 mr-2" />
                )}
                {isApplied ? "Applied" : job.applyLink ? "Apply / Open Link" : "Apply"}
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  };

  return (
    <div className="min-h-screen bg-background">
      <Header />

      <main className="max-w-7xl mx-auto px-4 py-8">
        <div className="mb-10 rounded-3xl overflow-hidden bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-700 text-white shadow-2xl">
          <div className="p-8 md:p-10">
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-8">
              <div>
                <div className="flex items-center gap-4 mb-5">
                  <div className="h-20 w-20 rounded-3xl bg-white/20 flex items-center justify-center">
                    <Briefcase className="h-10 w-10" />
                  </div>
                  <div>
                    <h1 className="text-4xl md:text-5xl font-bold">Student Jobs</h1>
                    <p className="text-white/90 mt-2 text-lg">
                      Explore jobs posted by alumni, save opportunities, and track applications.
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap gap-3">
                  <Badge className="bg-white/20 border-0 text-white">
                    Saved Jobs: {savedCount}
                  </Badge>
                  <Badge className="bg-white/20 border-0 text-white">
                    Applications: {appliedCount}
                  </Badge>
                  <Badge className="bg-white/20 border-0 text-white">
                    Total Jobs: {jobs.length}
                  </Badge>
                </div>
              </div>

              <div className="bg-white/10 backdrop-blur-md rounded-3xl p-6 w-full lg:w-[330px]">
                <h3 className="font-bold text-2xl mb-4">Job Flow</h3>
                <div className="space-y-3">
                  <p className="flex items-center gap-3">
                    <Search className="h-5 w-5" />
                    Search opportunities
                  </p>
                  <p className="flex items-center gap-3">
                    <BookmarkCheck className="h-5 w-5" />
                    Save jobs for later
                  </p>
                  <p className="flex items-center gap-3">
                    <Send className="h-5 w-5" />
                    Apply and track status
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* SEARCH + REFRESH */}
        <div className="flex flex-col md:flex-row gap-4 mb-6">
          <div className="relative flex-1">
            <Search className="absolute left-4 top-3.5 h-5 w-5 text-muted-foreground" />
            <Input
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              placeholder="Search by title, company, location, type, or skill..."
              className="pl-12 h-12 rounded-2xl"
            />
          </div>

          <Button
            variant="outline"
            onClick={refreshAll}
            disabled={loading}
            className="h-12 rounded-2xl px-6"
          >
            {loading ? (
              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
            ) : (
              <RefreshCw className="h-4 w-4 mr-2" />
            )}
            Refresh
          </Button>
        </div>

        {/* TABS */}
        <div className="flex flex-col sm:flex-row gap-4 mb-8">
          <Button
            onClick={() => setActiveTab("all")}
            variant={activeTab === "all" ? "default" : "outline"}
            className="h-12 rounded-2xl px-6 font-semibold"
          >
            <Briefcase className="h-4 w-4 mr-2" />
            All Jobs ({jobs.length})
          </Button>

          <Button
            onClick={() => setActiveTab("saved")}
            variant={activeTab === "saved" ? "default" : "outline"}
            className="h-12 rounded-2xl px-6 font-semibold"
          >
            <BookmarkCheck className="h-4 w-4 mr-2" />
            Saved Jobs ({savedCount})
          </Button>

          <Button
            onClick={() => setActiveTab("applied")}
            variant={activeTab === "applied" ? "default" : "outline"}
            className="h-12 rounded-2xl px-6 font-semibold"
          >
            <CheckCircle2 className="h-4 w-4 mr-2" />
            Applied Jobs ({appliedCount})
          </Button>
        </div>

        {/* JOB LIST */}
        {loading ? (
          <div className="text-center py-20">
            <Loader2 className="h-12 w-12 animate-spin mx-auto text-primary mb-4" />
            <p className="text-muted-foreground">Loading jobs...</p>
          </div>
        ) : filteredJobs.length === 0 ? (
          <Card className="rounded-3xl shadow-lg border-0">
            <CardHeader className="text-center py-16">
              <Briefcase className="h-16 w-16 mx-auto text-muted-foreground mb-4" />
              <CardTitle className="text-2xl">
                {activeTab === "saved"
                  ? "No saved jobs yet"
                  : activeTab === "applied"
                  ? "No applied jobs yet"
                  : "No jobs found"}
              </CardTitle>
              <CardDescription className="text-base">
                {activeTab === "saved"
                  ? "Click Save Job on any job to view it here."
                  : activeTab === "applied"
                  ? "Apply to jobs to track them here."
                  : "Jobs posted by alumni will appear here."}
              </CardDescription>
            </CardHeader>
          </Card>
        ) : (
          <div className="space-y-6">{filteredJobs.map(renderJobCard)}</div>
        )}
      </main>
    </div>
  );
};

export default JobsPage;