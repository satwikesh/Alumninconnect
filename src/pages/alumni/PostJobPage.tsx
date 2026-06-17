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
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import {
  Briefcase,
  Building2,
  MapPin,
  IndianRupee,
  FileText,
  Loader2,
  CheckCircle2,
  Sparkles,
  CalendarDays,
  Users,
  ShieldCheck,
  Rocket,
  GraduationCap,
  Code2,
  Link as LinkIcon,
  Trash2,
  Eye,
  UserCheck,
  Mail,
  Clock,
  RefreshCw,
  ClipboardList,
} from "lucide-react";

const jobTypes = ["Internship", "Full-time", "Part-time", "Remote", "Hybrid"];
const experienceLevels = ["Fresher", "Junior", "Mid-Level", "Senior"];
const applicationStatuses = ["Applied", "Shortlisted", "Interview", "Rejected", "Selected"];

const toArray = (value: string) =>
  value
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);

const formatDate = (date?: string | null) => {
  if (!date) return "Not provided";
  return new Date(date).toLocaleDateString();
};

interface Application {
  _id: string;
  student?: any;
  studentName?: string;
  studentEmail?: string;
  resumeUrl?: string;
  status?: string;
  coverLetter?: string;
  atsScore?: number;
  appliedAt?: string;
}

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
  isActive?: boolean;
  views?: number;
  clicks?: number;
  totalApplications?: number;
  totalSaved?: number;
  createdAt?: string;
  applications?: Application[];
}

const PostJobPage: React.FC = () => {
  const params = new URLSearchParams(window.location.search);
  const initialTab = params.get("tab") === "posted" ? "posted" : "post";

  const [activeTab, setActiveTab] = useState<"post" | "posted">(initialTab);

  const [title, setTitle] = useState("");
  const [company, setCompany] = useState("");
  const [location, setLocation] = useState("");
  const [type, setType] = useState("Internship");
  const [experienceLevel, setExperienceLevel] = useState("Fresher");
  const [description, setDescription] = useState("");
  const [salary, setSalary] = useState("");
  const [experienceRequired, setExperienceRequired] = useState("");
  const [skillsRequired, setSkillsRequired] = useState("");
  const [preferredSkills, setPreferredSkills] = useState("");
  const [eligibility, setEligibility] = useState("");
  const [applyLink, setApplyLink] = useState("");
  const [deadline, setDeadline] = useState("");
  const [loading, setLoading] = useState(false);

  const [postedJobs, setPostedJobs] = useState<Job[]>([]);
  const [jobsLoading, setJobsLoading] = useState(false);
  const [expandedJobId, setExpandedJobId] = useState<string | null>(null);
  const [applicationsByJob, setApplicationsByJob] = useState<Record<string, Application[]>>({});
  const [applicationsLoading, setApplicationsLoading] = useState<Record<string, boolean>>({});

  const { toast } = useToast();

  const skillPreview = useMemo(() => toArray(skillsRequired), [skillsRequired]);

  const resetForm = () => {
    setTitle("");
    setCompany("");
    setLocation("");
    setType("Internship");
    setExperienceLevel("Fresher");
    setDescription("");
    setSalary("");
    setExperienceRequired("");
    setSkillsRequired("");
    setPreferredSkills("");
    setEligibility("");
    setApplyLink("");
    setDeadline("");
  };

  const fetchPostedJobs = async () => {
    try {
      setJobsLoading(true);
      const res = await api.get("/jobs/my-jobs");
      setPostedJobs(res.data?.jobs || []);
    } catch (err: any) {
      console.error("FETCH POSTED JOBS ERROR:", err);
      toast({
        title: "Failed to load posted jobs",
        description: err.response?.data?.message || "Please check backend.",
        variant: "destructive",
      });
    } finally {
      setJobsLoading(false);
    }
  };

  const fetchApplications = async (jobId: string) => {
    try {
      setApplicationsLoading((prev) => ({ ...prev, [jobId]: true }));
      const res = await api.get(`/jobs/${jobId}/applications`);
      setApplicationsByJob((prev) => ({
        ...prev,
        [jobId]: res.data?.applications || [],
      }));
    } catch (err: any) {
      console.error("FETCH APPLICATIONS ERROR:", err);
      toast({
        title: "Failed to load applicants",
        description: err.response?.data?.message || "Please check backend.",
        variant: "destructive",
      });
    } finally {
      setApplicationsLoading((prev) => ({ ...prev, [jobId]: false }));
    }
  };

  const toggleApplicants = async (jobId: string) => {
    if (expandedJobId === jobId) {
      setExpandedJobId(null);
      return;
    }

    setExpandedJobId(jobId);

    if (!applicationsByJob[jobId]) {
      await fetchApplications(jobId);
    }
  };

  const updateApplicationStatus = async (
    jobId: string,
    applicationId: string,
    status: string
  ) => {
    try {
      await api.put(`/jobs/${jobId}/applications/${applicationId}`, { status });

      setApplicationsByJob((prev) => ({
        ...prev,
        [jobId]: (prev[jobId] || []).map((app) =>
          app._id === applicationId ? { ...app, status } : app
        ),
      }));

      toast({
        title: "Application status updated",
        description: `Status changed to ${status}.`,
      });
    } catch (err: any) {
      console.error("UPDATE STATUS ERROR:", err);
      toast({
        title: "Failed to update status",
        description: err.response?.data?.message || "Please check backend.",
        variant: "destructive",
      });
    }
  };

  const deleteJob = async (jobId: string) => {
    const confirmed = window.confirm("Are you sure you want to delete this job?");
    if (!confirmed) return;

    try {
      await api.delete(`/jobs/${jobId}`);

      setPostedJobs((prev) => prev.filter((job) => job._id !== jobId));

      toast({
        title: "Job deleted",
        description: "The job has been removed successfully.",
      });
    } catch (err: any) {
      console.error("DELETE JOB ERROR:", err);
      toast({
        title: "Failed to delete job",
        description: err.response?.data?.message || "Please check backend.",
        variant: "destructive",
      });
    }
  };

  const submit = async () => {
    if (!title.trim() || !company.trim() || !location.trim() || !description.trim()) {
      toast({
        title: "Missing fields",
        description: "Please fill job title, company, location, and description.",
        variant: "destructive",
      });
      return;
    }

    try {
      setLoading(true);

      await api.post("/jobs", {
        title: title.trim(),
        company: company.trim(),
        location: location.trim(),
        type,
        experienceLevel,
        description: description.trim(),
        salary: salary.trim(),
        experienceRequired: experienceRequired.trim(),
        skillsRequired: toArray(skillsRequired),
        preferredSkills: toArray(preferredSkills),
        eligibility: eligibility.trim(),
        applyLink: applyLink.trim(),
        deadline: deadline || null,
      });

      toast({
        title: "Job posted successfully",
        description: "Your job posting is now visible to students.",
      });

      resetForm();
      await fetchPostedJobs();
      setActiveTab("posted");
      window.history.replaceState(null, "", "/alumni/post-job?tab=posted");
    } catch (err: any) {
      console.error("POST JOB ERROR:", err);
      toast({
        title: "Failed to post job",
        description: err.response?.data?.message || "Server error. Please check backend terminal.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPostedJobs();
  }, []);

  const openTab = (tab: "post" | "posted") => {
    setActiveTab(tab);
    window.history.replaceState(
      null,
      "",
      tab === "posted" ? "/alumni/post-job?tab=posted" : "/alumni/post-job"
    );
  };

  return (
    <div className="min-h-screen bg-background">
      <Header />

      <main className="max-w-6xl mx-auto px-4 py-8">
        <div className="mb-10 rounded-3xl overflow-hidden bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-700 text-white shadow-2xl">
          <div className="p-8 md:p-10">
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-8">
              <div>
                <div className="flex items-center gap-4 mb-5">
                  <div className="h-20 w-20 rounded-3xl bg-white/20 flex items-center justify-center">
                    <Briefcase className="h-10 w-10" />
                  </div>
                  <div>
                    <h1 className="text-4xl md:text-5xl font-bold">
                      Alumni Job Portal
                    </h1>
                    <p className="text-white/90 mt-2 text-lg">
                      Post jobs, track applicants, and help students find opportunities.
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap gap-3">
                  <Badge className="bg-white/20 border-0 text-white">
                    <GraduationCap className="h-3 w-3 mr-1" /> Student hiring
                  </Badge>
                  <Badge className="bg-white/20 border-0 text-white">
                    <ShieldCheck className="h-3 w-3 mr-1" /> Alumni verified
                  </Badge>
                  <Badge className="bg-white/20 border-0 text-white">
                    <Rocket className="h-3 w-3 mr-1" /> Career growth
                  </Badge>
                </div>
              </div>

              <div className="bg-white/10 backdrop-blur-md rounded-3xl p-6 w-full lg:w-[320px]">
                <h3 className="font-bold text-2xl mb-5">Job Workflow</h3>
                <div className="space-y-4">
                  <div className="flex items-center gap-3">
                    <Briefcase className="h-5 w-5" />
                    <span>Post job openings</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <Users className="h-5 w-5" />
                    <span>View student applicants</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <CheckCircle2 className="h-5 w-5" />
                    <span>Update application status</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* TABS */}
        <div className="flex flex-col sm:flex-row gap-4 mb-8">
          <Button
            onClick={() => openTab("post")}
            variant={activeTab === "post" ? "default" : "outline"}
            className="h-12 rounded-2xl px-6 font-semibold"
          >
            <Briefcase className="h-4 w-4 mr-2" />
            Post New Job
          </Button>

          <Button
            onClick={() => openTab("posted")}
            variant={activeTab === "posted" ? "default" : "outline"}
            className="h-12 rounded-2xl px-6 font-semibold"
          >
            <ClipboardList className="h-4 w-4 mr-2" />
            Posted Jobs & Applicants
          </Button>
        </div>

        {activeTab === "post" && (
          <Card className="shadow-2xl rounded-3xl border-0">
            <CardHeader className="pb-2">
              <CardTitle className="text-3xl">Post New Job</CardTitle>
              <CardDescription className="text-base">
                Fill in the information below to publish a job opening for students.
              </CardDescription>
            </CardHeader>

            <CardContent className="space-y-8">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-3">
                  <Label>Job Title *</Label>
                  <div className="relative">
                    <Briefcase className="absolute left-3 top-3 h-5 w-5 text-muted-foreground" />
                    <Input
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      placeholder="Data Analyst Intern"
                      className="pl-11 h-12 rounded-2xl"
                    />
                  </div>
                </div>

                <div className="space-y-3">
                  <Label>Company *</Label>
                  <div className="relative">
                    <Building2 className="absolute left-3 top-3 h-5 w-5 text-muted-foreground" />
                    <Input
                      value={company}
                      onChange={(e) => setCompany(e.target.value)}
                      placeholder="TCS, Infosys, Google, etc."
                      className="pl-11 h-12 rounded-2xl"
                    />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="space-y-3">
                  <Label>Location *</Label>
                  <div className="relative">
                    <MapPin className="absolute left-3 top-3 h-5 w-5 text-muted-foreground" />
                    <Input
                      value={location}
                      onChange={(e) => setLocation(e.target.value)}
                      placeholder="Hyderabad / Remote"
                      className="pl-11 h-12 rounded-2xl"
                    />
                  </div>
                </div>

                <div className="space-y-3">
                  <Label>Job Type</Label>
                  <select
                    value={type}
                    onChange={(e) => setType(e.target.value)}
                    className="w-full h-12 rounded-2xl border border-input bg-background px-4"
                  >
                    {jobTypes.map((item) => (
                      <option key={item} value={item}>
                        {item}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-3">
                  <Label>Experience Level</Label>
                  <select
                    value={experienceLevel}
                    onChange={(e) => setExperienceLevel(e.target.value)}
                    className="w-full h-12 rounded-2xl border border-input bg-background px-4"
                  >
                    {experienceLevels.map((item) => (
                      <option key={item} value={item}>
                        {item}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="space-y-3">
                <Label>Description *</Label>
                <div className="relative">
                  <FileText className="absolute left-3 top-3 h-5 w-5 text-muted-foreground" />
                  <Textarea
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Describe the role, responsibilities, expectations, and who should apply."
                    className="pl-11 min-h-[140px] rounded-2xl resize-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-3">
                  <Label>Required Skills</Label>
                  <div className="relative">
                    <Code2 className="absolute left-3 top-3 h-5 w-5 text-muted-foreground" />
                    <Input
                      value={skillsRequired}
                      onChange={(e) => setSkillsRequired(e.target.value)}
                      placeholder="Python, SQL, Power BI, React"
                      className="pl-11 h-12 rounded-2xl"
                    />
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Separate skills with commas.
                  </p>
                  {skillPreview.length > 0 && (
                    <div className="flex flex-wrap gap-2">
                      {skillPreview.map((skill) => (
                        <Badge key={skill} variant="secondary" className="rounded-xl capitalize">
                          {skill}
                        </Badge>
                      ))}
                    </div>
                  )}
                </div>

                <div className="space-y-3">
                  <Label>Preferred Skills</Label>
                  <Input
                    value={preferredSkills}
                    onChange={(e) => setPreferredSkills(e.target.value)}
                    placeholder="Machine Learning, Tableau, Excel"
                    className="h-12 rounded-2xl"
                  />
                  <p className="text-xs text-muted-foreground">
                    Optional. Separate skills with commas.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-3">
                  <Label>Salary / Stipend</Label>
                  <div className="relative">
                    <IndianRupee className="absolute left-3 top-3 h-5 w-5 text-muted-foreground" />
                    <Input
                      value={salary}
                      onChange={(e) => setSalary(e.target.value)}
                      placeholder="₹15,000/month or Not disclosed"
                      className="pl-11 h-12 rounded-2xl"
                    />
                  </div>
                </div>

                <div className="space-y-3">
                  <Label>Deadline</Label>
                  <div className="relative">
                    <CalendarDays className="absolute left-3 top-3 h-5 w-5 text-muted-foreground" />
                    <Input
                      type="date"
                      value={deadline}
                      onChange={(e) => setDeadline(e.target.value)}
                      className="pl-11 h-12 rounded-2xl"
                    />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-3">
                  <Label>Experience Required</Label>
                  <Input
                    value={experienceRequired}
                    onChange={(e) => setExperienceRequired(e.target.value)}
                    placeholder="0-1 years / Fresher / Internship experience"
                    className="h-12 rounded-2xl"
                  />
                </div>

                <div className="space-y-3">
                  <Label>Apply Link</Label>
                  <div className="relative">
                    <LinkIcon className="absolute left-3 top-3 h-5 w-5 text-muted-foreground" />
                    <Input
                      value={applyLink}
                      onChange={(e) => setApplyLink(e.target.value)}
                      placeholder="https://company.com/apply"
                      className="pl-11 h-12 rounded-2xl"
                    />
                  </div>
                </div>
              </div>

              <div className="space-y-3">
                <Label>Eligibility</Label>
                <Textarea
                  value={eligibility}
                  onChange={(e) => setEligibility(e.target.value)}
                  placeholder="Example: CSE/IT students, 2026 graduates, basic Python knowledge preferred."
                  className="min-h-[100px] rounded-2xl resize-none"
                />
              </div>

              <div className="flex flex-col sm:flex-row gap-4 pt-4">
                <Button
                  onClick={submit}
                  disabled={loading}
                  className="h-12 rounded-2xl px-8 text-base font-semibold"
                >
                  {loading ? (
                    <span className="flex items-center gap-2">
                      <Loader2 className="h-4 w-4 animate-spin" /> Posting...
                    </span>
                  ) : (
                    <span className="flex items-center gap-2">
                      <CheckCircle2 className="h-5 w-5" /> Publish Job
                    </span>
                  )}
                </Button>

                <Button
                  type="button"
                  variant="outline"
                  onClick={resetForm}
                  disabled={loading}
                  className="h-12 rounded-2xl px-8 text-base font-semibold"
                >
                  Clear Form
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {activeTab === "posted" && (
          <Card className="shadow-2xl rounded-3xl border-0">
            <CardHeader>
              <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                <div>
                  <CardTitle className="text-3xl">Posted Jobs & Applicants</CardTitle>
                  <CardDescription className="text-base mt-2">
                    View jobs posted by you and manage student applications.
                  </CardDescription>
                </div>

                <Button
                  variant="outline"
                  onClick={fetchPostedJobs}
                  disabled={jobsLoading}
                  className="rounded-2xl"
                >
                  {jobsLoading ? (
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  ) : (
                    <RefreshCw className="h-4 w-4 mr-2" />
                  )}
                  Refresh
                </Button>
              </div>
            </CardHeader>

            <CardContent>
              {jobsLoading ? (
                <div className="text-center py-16">
                  <Loader2 className="h-10 w-10 animate-spin mx-auto text-primary mb-4" />
                  <p className="text-muted-foreground">Loading your posted jobs...</p>
                </div>
              ) : postedJobs.length === 0 ? (
                <div className="text-center py-16">
                  <Briefcase className="h-16 w-16 mx-auto text-muted-foreground mb-4" />
                  <h3 className="text-2xl font-bold mb-2">No jobs posted yet</h3>
                  <p className="text-muted-foreground mb-6">
                    Post your first job to start receiving applications from students.
                  </p>
                  <Button onClick={() => openTab("post")} className="rounded-2xl">
                    Post New Job
                  </Button>
                </div>
              ) : (
                <div className="space-y-6">
                  {postedJobs.map((job) => {
                    const isExpanded = expandedJobId === job._id;
                    const applications = applicationsByJob[job._id] || [];
                    const applicantCount =
                      job.totalApplications ?? job.applications?.length ?? 0;

                    return (
                      <div
                        key={job._id}
                        className="rounded-3xl border bg-background p-6 shadow-sm"
                      >
                        <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-5">
                          <div className="flex-1">
                            <div className="flex flex-wrap items-center gap-3 mb-3">
                              <h3 className="text-2xl font-bold">{job.title}</h3>
                              <Badge className="rounded-xl">{job.type}</Badge>
                              <Badge
                                variant={job.isActive ? "secondary" : "outline"}
                                className="rounded-xl"
                              >
                                {job.isActive ? "Active" : "Inactive"}
                              </Badge>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm text-muted-foreground">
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
                                <Users className="h-4 w-4" />
                                Applicants: {applicantCount}
                              </p>
                            </div>

                            {job.skillsRequired && job.skillsRequired.length > 0 && (
                              <div className="flex flex-wrap gap-2 mt-4">
                                {job.skillsRequired.map((skill) => (
                                  <Badge
                                    key={skill}
                                    variant="outline"
                                    className="rounded-xl capitalize"
                                  >
                                    {skill}
                                  </Badge>
                                ))}
                              </div>
                            )}
                          </div>

                          <div className="flex flex-col sm:flex-row lg:flex-col gap-3">
                            <Button
                              variant="outline"
                              className="rounded-2xl"
                              onClick={() => toggleApplicants(job._id)}
                            >
                              <Eye className="h-4 w-4 mr-2" />
                              {isExpanded ? "Hide Applicants" : "View Applicants"}
                            </Button>

                            <Button
                              variant="destructive"
                              className="rounded-2xl"
                              onClick={() => deleteJob(job._id)}
                            >
                              <Trash2 className="h-4 w-4 mr-2" />
                              Delete
                            </Button>
                          </div>
                        </div>

                        {isExpanded && (
                          <div className="mt-6 pt-6 border-t">
                            <h4 className="text-xl font-bold mb-4">Applicants</h4>

                            {applicationsLoading[job._id] ? (
                              <div className="py-8 text-center">
                                <Loader2 className="h-8 w-8 animate-spin mx-auto text-primary" />
                              </div>
                            ) : applications.length === 0 ? (
                              <div className="rounded-2xl bg-muted/40 p-6 text-center">
                                <Users className="h-10 w-10 mx-auto text-muted-foreground mb-3" />
                                <p className="font-semibold">No applicants yet</p>
                                <p className="text-sm text-muted-foreground">
                                  Student applications will appear here.
                                </p>
                              </div>
                            ) : (
                              <div className="space-y-4">
                                {applications.map((app) => (
                                  <div
                                    key={app._id}
                                    className="rounded-2xl border p-5 bg-muted/20"
                                  >
                                    <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-5">
                                      <div>
                                        <h5 className="text-lg font-bold flex items-center gap-2">
                                          <UserCheck className="h-5 w-5 text-primary" />
                                          {app.studentName ||
                                            app.student?.name ||
                                            "Student"}
                                        </h5>

                                        <p className="text-sm text-muted-foreground mt-2 flex items-center gap-2">
                                          <Mail className="h-4 w-4" />
                                          {app.studentEmail ||
                                            app.student?.email ||
                                            "Email not provided"}
                                        </p>

                                        <p className="text-sm text-muted-foreground mt-2 flex items-center gap-2">
                                          <Clock className="h-4 w-4" />
                                          Applied: {formatDate(app.appliedAt)}
                                        </p>

                                        <div className="flex flex-wrap gap-2 mt-3">
                                          <Badge className="rounded-xl">
                                            Status: {app.status || "Applied"}
                                          </Badge>
                                          <Badge variant="secondary" className="rounded-xl">
                                            ATS Score: {app.atsScore || 0}%
                                          </Badge>
                                        </div>

                                        {app.coverLetter && (
                                          <p className="mt-4 text-sm leading-7">
                                            <span className="font-semibold">Cover Letter: </span>
                                            {app.coverLetter}
                                          </p>
                                        )}
                                      </div>

                                      <div className="flex flex-wrap gap-2">
                                        {applicationStatuses.map((status) => (
                                          <Button
                                            key={status}
                                            size="sm"
                                            variant={
                                              app.status === status ? "default" : "outline"
                                            }
                                            className="rounded-xl"
                                            onClick={() =>
                                              updateApplicationStatus(
                                                job._id,
                                                app._id,
                                                status
                                              )
                                            }
                                          >
                                            {status}
                                          </Button>
                                        ))}
                                      </div>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>
        )}
      </main>
    </div>
  );
};

export default PostJobPage;