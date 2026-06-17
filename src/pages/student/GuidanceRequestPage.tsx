import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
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
  ArrowLeft,
  Send,
  Loader2,
  UserCheck,
  Mail,
  Building2,
  Briefcase,
  GraduationCap,
  FileText,
  AlertCircle,
} from "lucide-react";

interface AlumniUser {
  _id: string;
  name?: string;
  email?: string;
  role?: string;
  domain?: string;
  company?: string;
  jobRole?: string;
  branch?: string;
  skills?: string[];
  bio?: string;
  profileImage?: string;
  mentorshipAvailable?: boolean;
}

const categories = [
  "General",
  "Career Guidance",
  "Project Help",
  "Interview Prep",
  "Resume Review",
  "Higher Studies",
  "Startup Mentorship",
  "Technical Doubt",
];

const urgencies = ["Low", "Medium", "High"];

const GuidanceRequestPage = () => {
  const { alumniId } = useParams();
  const navigate = useNavigate();
  const { toast } = useToast();

  const [alumni, setAlumni] = useState<AlumniUser | null>(null);
  const [loadingAlumni, setLoadingAlumni] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [domain, setDomain] = useState("");
  const [topic, setTopic] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("Career Guidance");
  const [urgency, setUrgency] = useState("Medium");

  const fetchAlumni = async () => {
    if (!alumniId) return;

    try {
      setLoadingAlumni(true);

      const res = await api.get(`/users/${alumniId}`);
      const user = res.data?.user || res.data?.profile || res.data;

      setAlumni(user);
      setDomain(user?.domain || "");
    } catch (error: any) {
      console.error("FETCH ALUMNI ERROR:", error);

      toast({
        title: "Failed to load alumni",
        description: error.response?.data?.message || "Please try again.",
        variant: "destructive",
      });
    } finally {
      setLoadingAlumni(false);
    }
  };

  useEffect(() => {
    fetchAlumni();
  }, [alumniId]);

  const submitRequest = async () => {
    if (!alumniId) {
      toast({
        title: "Alumni not selected",
        description: "Please select an alumni first.",
        variant: "destructive",
      });
      return;
    }

    if (!domain.trim() || !topic.trim() || !description.trim()) {
      toast({
        title: "Missing details",
        description: "Please fill domain, topic, and description.",
        variant: "destructive",
      });
      return;
    }

    try {
      setSubmitting(true);

      await api.post("/guidance", {
        alumniId,
        alumniName: alumni?.name || "",
        domain: domain.trim(),
        topic: topic.trim(),
        description: description.trim(),
        category,
        urgency,
      });

      toast({
        title: "Guidance request sent",
        description: "You can track it under Guidance Requests.",
      });

      navigate("/student/guidance-requests");
    } catch (error: any) {
      console.error("CREATE GUIDANCE ERROR:", error);

      toast({
        title: "Failed to send request",
        description:
          error.response?.data?.message ||
          "Please check backend and try again.",
        variant: "destructive",
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <Header />

      <main className="max-w-5xl mx-auto px-4 py-8">
        <Button
          variant="ghost"
          onClick={() => navigate(-1)}
          className="mb-6 rounded-2xl"
        >
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back
        </Button>

        <div className="mb-8 rounded-3xl bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-700 text-white p-8 shadow-2xl">
          <div className="flex items-center gap-4">
            <div className="h-20 w-20 rounded-3xl bg-white/20 flex items-center justify-center">
              <UserCheck className="h-10 w-10" />
            </div>

            <div>
              <h1 className="text-4xl font-bold">Request Guidance</h1>
              <p className="text-white/90 mt-2 text-lg">
                Send a clear guidance request to an alumni mentor.
              </p>
            </div>
          </div>
        </div>

        {loadingAlumni ? (
          <div className="text-center py-20">
            <Loader2 className="h-12 w-12 animate-spin mx-auto text-primary mb-4" />
            <p className="text-muted-foreground">Loading alumni details...</p>
          </div>
        ) : !alumni ? (
          <Card className="rounded-3xl border-0 shadow-xl">
            <CardContent className="py-16 text-center">
              <AlertCircle className="h-14 w-14 mx-auto text-destructive mb-4" />
              <h2 className="text-2xl font-bold mb-2">Alumni not found</h2>
              <p className="text-muted-foreground">
                Please go back and select another alumni.
              </p>
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <Card className="rounded-3xl border-0 shadow-xl lg:col-span-1">
              <CardHeader>
                <CardTitle>Selected Alumni</CardTitle>
                <CardDescription>
                  Your request will be sent to this alumni.
                </CardDescription>
              </CardHeader>

              <CardContent>
                <div className="flex items-center gap-4 mb-5">
                  <div className="h-16 w-16 rounded-2xl bg-primary/10 flex items-center justify-center overflow-hidden">
                    {alumni.profileImage ? (
                      <img
                        src={alumni.profileImage}
                        alt={alumni.name || "Alumni"}
                        className="h-16 w-16 object-cover"
                      />
                    ) : (
                      <span className="text-2xl font-bold text-primary">
                        {(alumni.name || "A").charAt(0).toUpperCase()}
                      </span>
                    )}
                  </div>

                  <div>
                    <h3 className="text-xl font-bold">
                      {alumni.name || "Alumni"}
                    </h3>
                    <Badge className="rounded-xl mt-1">Alumni</Badge>
                  </div>
                </div>

                <div className="space-y-3 text-sm text-muted-foreground">
                  {alumni.email && (
                    <p className="flex items-center gap-2">
                      <Mail className="h-4 w-4 text-primary" />
                      {alumni.email}
                    </p>
                  )}

                  {alumni.domain && (
                    <p className="flex items-center gap-2">
                      <Briefcase className="h-4 w-4 text-primary" />
                      {alumni.domain}
                    </p>
                  )}

                  {alumni.company && (
                    <p className="flex items-center gap-2">
                      <Building2 className="h-4 w-4 text-primary" />
                      {alumni.company}
                    </p>
                  )}

                  {alumni.jobRole && (
                    <p className="flex items-center gap-2">
                      <GraduationCap className="h-4 w-4 text-primary" />
                      {alumni.jobRole}
                    </p>
                  )}
                </div>

                {alumni.skills && alumni.skills.length > 0 && (
                  <div className="flex flex-wrap gap-2 mt-5">
                    {alumni.skills.slice(0, 8).map((skill) => (
                      <Badge key={skill} variant="secondary" className="rounded-xl">
                        {skill}
                      </Badge>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            <Card className="rounded-3xl border-0 shadow-xl lg:col-span-2">
              <CardHeader>
                <CardTitle className="text-2xl">Guidance Request Details</CardTitle>
                <CardDescription>
                  Explain what help you need so the alumni can respond properly.
                </CardDescription>
              </CardHeader>

              <CardContent className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  <div className="space-y-2">
                    <Label>Category</Label>
                    <select
                      value={category}
                      onChange={(e) => setCategory(e.target.value)}
                      className="w-full h-12 rounded-2xl border border-input bg-background px-4"
                    >
                      {categories.map((item) => (
                        <option key={item} value={item}>
                          {item}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-2">
                    <Label>Urgency</Label>
                    <select
                      value={urgency}
                      onChange={(e) => setUrgency(e.target.value)}
                      className="w-full h-12 rounded-2xl border border-input bg-background px-4"
                    >
                      {urgencies.map((item) => (
                        <option key={item} value={item}>
                          {item}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="space-y-2">
                  <Label>Domain *</Label>
                  <Input
                    value={domain}
                    onChange={(e) => setDomain(e.target.value)}
                    placeholder="Example: Data Science, Web Development, Cloud"
                    className="h-12 rounded-2xl"
                  />
                </div>

                <div className="space-y-2">
                  <Label>Topic *</Label>
                  <Input
                    value={topic}
                    onChange={(e) => setTopic(e.target.value)}
                    placeholder="Example: Resume review for data analyst role"
                    className="h-12 rounded-2xl"
                  />
                </div>

                <div className="space-y-2">
                  <Label>Description *</Label>
                  <div className="relative">
                    <FileText className="absolute left-3 top-3 h-5 w-5 text-muted-foreground" />
                    <Textarea
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      placeholder="Write what guidance you need, your current situation, and what you expect from the alumni."
                      className="pl-11 min-h-[180px] rounded-2xl resize-none"
                    />
                  </div>
                </div>

                <Button
                  onClick={submitRequest}
                  disabled={submitting}
                  className="h-12 rounded-2xl px-8 text-base font-semibold"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      Sending...
                    </>
                  ) : (
                    <>
                      <Send className="h-4 w-4 mr-2" />
                      Send Guidance Request
                    </>
                  )}
                </Button>
              </CardContent>
            </Card>
          </div>
        )}
      </main>
    </div>
  );
};

export default GuidanceRequestPage;