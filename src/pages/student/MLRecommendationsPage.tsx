import { useState, useEffect, useRef } from "react";
import { motion } from "framer-motion";

import { Header } from "@/components/layout/Header";

import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";

import {
  Brain,
  Search,
  UserRound,
  Briefcase,
  GraduationCap,
  Percent,
  Sparkles,
  Loader2,
  AlertTriangle,
  BarChart3,
  Network,
  Workflow,
  Database,
  Users,
  Table2,
  Route,
  Lightbulb,
  CheckCircle2,
} from "lucide-react";

import api from "@/utils/api";

interface Recommendation {
  name: string;
  email?: string;
  domain?: string;
  branch?: string;
  company?: string;
  jobRole?: string;
  clusterName?: string;
  matchPercentage: number;
  confidenceLevel?: string;
  matchedKeywords?: string[];
  mentorQualityScore?: number;
  finalScore?: number;
  reason: string;
  aiReason?: string;
}

interface ClusterSummary {
  cluster: number;
  clusterName: string;
  baseClusterName?: string;
  totalProfiles: number;
  students: number;
  alumni: number;
  domains: string[];
}

interface SegmentedUser {
  name: string;
  role: string;
  domain?: string;
  branch?: string;
  cluster: number;
  clusterName: string;
  baseClusterName?: string;
  profileCompletenessScore?: number;
}

interface LearningRecommendation {
  skill: string;
  resource: string;
  reason: string;
  priority?: string;
}

interface SkillGapItem {
  skill: string;
  currentStatus: string;
  whyImportant: string;
  recommendedAction: string;
}

interface CareerPathRecommendation {
  domain: string;
  path: string[];
  reason: string;
  aiReason?: string;
}

interface PeerSuggestion {
  name: string;
  email?: string;
  domain?: string;
  branch?: string;
  linkedinUrl?: string;
  similarityScore: number;
  commonInterests: string[];
  collaborationReason?: string;
}

interface AIGeneratedInsights {
  careerPath?: string;
  learningPath?: string;
  skillGapExplanation?: string;
  mentorRecommendationReason?: string;
  nextSteps?: string;
  source?: string;
}

interface MLGraphs {
  elbowGraph?: string;
  silhouetteGraph?: string;
  pcaGraph?: string;
  clusterDistributionGraph?: string;
}

interface MLResponse {
  success: boolean;
  studentName: string;
  studentEmail?: string;
  studentDomain?: string;
  assignedCluster: string;
  totalProfilesUsed: number;
  totalStudents: number;
  totalAlumni: number;
  optimalK: number;
  modelEvaluation?: {
    selectedK: number;
    bestKBySilhouette?: number | null;
    silhouetteScore?: number | null;
    clusterQuality: string;
    explanation: string;
  };
  profileScore?: {
    profileCompletenessScore: number;
    profileImprovementScore: number;
    profileStrength: string;
    missingFields: string[];
    improvementSuggestions: string[];
  };
  finalSegmentedUsers?: SegmentedUser[];
  clusterSummary: ClusterSummary[];
  recommendations: Recommendation[];
  skillGapAnalysis?: SkillGapItem[];
  learningRecommendations?: LearningRecommendation[];
  careerPathRecommendation?: CareerPathRecommendation;
  aiGeneratedInsights?: AIGeneratedInsights;
  studentPeers?: PeerSuggestion[];
  graphs: MLGraphs;
  message?: string;
}

const splitLines = (text?: string) => {
  if (!text) return [];
  return text
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);
};

const MLRecommendationsPage = () => {
  const [studentName, setStudentName] = useState("");
  const [studentId, setStudentId] = useState("");
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const suggestTimer = useRef<number | null>(null);

  const [data, setData] = useState<MLResponse | null>(null);
  const [learningPathData, setLearningPathData] = useState<LearningRecommendation[] | null>(null);
  const [peerSuggestionsData, setPeerSuggestionsData] = useState<PeerSuggestion[] | null>(null);
  const [lastQueriedStudentName, setLastQueriedStudentName] = useState("");

  const [isLoading, setIsLoading] = useState(false);
  const [isLearningPathLoading, setIsLearningPathLoading] = useState(false);
  const [isPeerSuggestionsLoading, setIsPeerSuggestionsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [secondaryError, setSecondaryError] = useState("");

  const fetchRecommendations = async () => {
    try {
      const cleanName = studentName.trim();
      const cleanId = studentId.trim();

      if (!cleanName && !cleanId) {
        setErrorMessage("Please enter your full name or student ID.");
        return;
      }

      setIsLoading(true);
      setErrorMessage("");
      setSecondaryError("");
      setData(null);

      const params = new URLSearchParams();
      params.append("topK", "3");

      if (cleanId) {
        params.append("studentId", cleanId);
      }

      const path = cleanName
        ? `/ml/recommendations/${encodeURIComponent(cleanName)}`
        : "/ml/recommendations";

      const response = await api.get(
        `${path}${params.toString() ? `?${params.toString()}` : ""}`
      );

      setData(response.data);
      setLastQueriedStudentName(response.data.studentName || cleanName);
      setLearningPathData(response.data.learningRecommendations || null);
      setPeerSuggestionsData(response.data.studentPeers || null);
    } catch (error: any) {
      console.log("ML RECOMMENDATION ERROR:", error);
      setErrorMessage(
        error?.response?.data?.message ||
          error?.response?.data?.detail ||
          "Unable to generate ML recommendations."
      );
    } finally {
      setIsLoading(false);
    }
  };

  const fetchLearningPath = async () => {
    if (!lastQueriedStudentName) {
      setSecondaryError("Please generate recommendations first or enter a valid student name.");
      return;
    }

    try {
      setIsLearningPathLoading(true);
      setSecondaryError("");

      const response = await api.get(
        `/ml/learning-path/${encodeURIComponent(lastQueriedStudentName)}`
      );

      const result = response.data?.data || response.data;
      setLearningPathData(result?.learningRecommendations || null);
      setPeerSuggestionsData(result?.peerSuggestions || null);
    } catch (error: any) {
      console.log("ML LEARNING PATH ERROR:", error);
      setSecondaryError(
        error?.response?.data?.message ||
          "Unable to load learning path recommendations."
      );
    } finally {
      setIsLearningPathLoading(false);
    }
  };

  const fetchPeerSuggestions = async () => {
    if (!lastQueriedStudentName) {
      setSecondaryError("Please generate recommendations first or enter a valid student name.");
      return;
    }

    try {
      setIsPeerSuggestionsLoading(true);
      setSecondaryError("");

      const response = await api.get(
        `/ml/peer-suggestions/${encodeURIComponent(lastQueriedStudentName)}?top_k=5`
      );

      setPeerSuggestionsData(
        response.data?.data?.peerSuggestions || response.data?.peerSuggestions || null
      );
    } catch (error: any) {
      console.log("ML PEER SUGGESTIONS ERROR:", error);
      setSecondaryError(
        error?.response?.data?.message || "Unable to load peer suggestions."
      );
    } finally {
      setIsPeerSuggestionsLoading(false);
    }
  };

  useEffect(() => {
    if (suggestTimer.current) {
      window.clearTimeout(suggestTimer.current);
      suggestTimer.current = null;
    }

    if (!studentName || studentName.trim().length < 3) {
      setSuggestions([]);
      setShowSuggestions(false);
      return;
    }

    suggestTimer.current = window.setTimeout(async () => {
      try {
        const response = await api.get(
          `/ml/recommendations/suggest?student_name=${encodeURIComponent(studentName.trim())}`
        );

        const items = response.data?.suggestions || [];
        setSuggestions(items);
        setShowSuggestions(items.length > 0);
      } catch (error) {
        setSuggestions([]);
        setShowSuggestions(false);
      }
    }, 350);

    return () => {
      if (suggestTimer.current) {
        window.clearTimeout(suggestTimer.current);
        suggestTimer.current = null;
      }
    };
  }, [studentName]);

  const applySuggestion = (name: string) => {
    setStudentName(name);
    setSuggestions([]);
    setShowSuggestions(false);
  };

  const effectiveLearningRecommendations =
    learningPathData || data?.learningRecommendations || [];

  const effectivePeerSuggestions = peerSuggestionsData || data?.studentPeers || [];
  const ai = data?.aiGeneratedInsights;

  const aiCareerLines = splitLines(ai?.careerPath);
  const aiLearningLines = splitLines(ai?.learningPath);
  const aiSkillGapLines = splitLines(ai?.skillGapExplanation);
  const aiNextStepLines = splitLines(ai?.nextSteps);

  return (
    <div className="min-h-screen bg-background">
      <Header />

      <main className="max-w-7xl mx-auto px-4 py-8">
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="space-y-8"
        >
          <Card className="rounded-3xl shadow-xl border-0 overflow-hidden">
            <div className="bg-gradient-to-r from-primary via-purple-600 to-indigo-600 text-white p-8">
              <div className="flex items-center gap-4">
                <div className="h-16 w-16 rounded-2xl bg-white/20 flex items-center justify-center">
                  <Brain className="h-8 w-8" />
                </div>

                <div>
                  <h1 className="text-3xl font-bold">ML Mentor Recommendations</h1>
                  <p className="text-white/90 mt-1">
                    TF-IDF, K-Means, cosine similarity, Silhouette Score, skill gap analysis, learning path, and peer suggestions.
                  </p>
                </div>
              </div>
            </div>

            <CardContent className="p-6 space-y-5">
              <div className="grid grid-cols-1 gap-3">
                <div className="relative">
                  <Input
                    value={studentName}
                    onChange={(e) => setStudentName(e.target.value)}
                    placeholder="Enter your full name, example: Rishitha Matam"
                    className="h-12 rounded-xl"
                    onKeyDown={(e) => {
                      if (e.key === "Enter") fetchRecommendations();
                    }}
                    onFocus={() => setShowSuggestions(suggestions.length > 0)}
                  />

                  {showSuggestions && suggestions.length > 0 && (
                    <div className="absolute z-50 left-0 right-0 mt-2 bg-white border rounded-xl shadow-md">
                      {suggestions.map((suggestion, index) => (
                        <button
                          key={`${suggestion}-${index}`}
                          onClick={() => applySuggestion(suggestion)}
                          className="w-full text-left px-4 py-2 hover:bg-muted/50"
                        >
                          {suggestion}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <Input
                  value={studentId}
                  onChange={(e) => setStudentId(e.target.value)}
                  placeholder="Enter your student ID (optional)"
                  className="h-12 rounded-xl"
                  onKeyDown={(e) => {
                    if (e.key === "Enter") fetchRecommendations();
                  }}
                />
              </div>

              <div className="mt-3 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                <Button
                  onClick={fetchRecommendations}
                  disabled={isLoading}
                  className="h-12 rounded-xl px-6"
                >
                  {isLoading ? (
                    <span className="flex items-center gap-2">
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Generating...
                    </span>
                  ) : (
                    <span className="flex items-center gap-2">
                      <Search className="h-4 w-4" />
                      Get Recommendations
                    </span>
                  )}
                </Button>

                <div className="flex flex-col gap-2 sm:flex-row">
                  <Button
                    variant="outline"
                    onClick={fetchLearningPath}
                    disabled={!lastQueriedStudentName || isLearningPathLoading}
                    className="h-12 rounded-xl px-6"
                  >
                    {isLearningPathLoading ? "Loading learning path..." : "Load Learning Path"}
                  </Button>

                  <Button
                    variant="outline"
                    onClick={fetchPeerSuggestions}
                    disabled={!lastQueriedStudentName || isPeerSuggestionsLoading}
                    className="h-12 rounded-xl px-6"
                  >
                    {isPeerSuggestionsLoading ? "Loading peers..." : "Load Peer Suggestions"}
                  </Button>
                </div>
              </div>

              {errorMessage && (
                <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-red-700 flex items-start gap-3">
                  <AlertTriangle className="h-5 w-5 mt-0.5" />
                  <p>{errorMessage}</p>
                </div>
              )}

              {secondaryError && (
                <div className="rounded-2xl border border-orange-200 bg-orange-50 p-4 text-orange-700 flex items-start gap-3">
                  <AlertTriangle className="h-5 w-5 mt-0.5" />
                  <p>{secondaryError}</p>
                </div>
              )}
            </CardContent>
          </Card>

          {data && (
            <div className="space-y-8">
              <Card className="rounded-3xl shadow-lg">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <UserRound className="h-5 w-5 text-primary" />
                    Student Cluster Result
                  </CardTitle>
                  <CardDescription>
                    The student profile was processed using TF-IDF and grouped using K-Means clustering.
                  </CardDescription>
                </CardHeader>

                <CardContent className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="rounded-2xl bg-muted/50 p-4">
                    <p className="text-sm text-muted-foreground">Student</p>
                    <p className="text-lg font-semibold">{data.studentName}</p>
                  </div>

                  <div className="rounded-2xl bg-muted/50 p-4">
                    <p className="text-sm text-muted-foreground">Domain</p>
                    <p className="text-lg font-semibold">{data.studentDomain || "Not provided"}</p>
                  </div>

                  <div className="rounded-2xl bg-primary/10 p-4">
                    <p className="text-sm text-muted-foreground">Assigned Cluster</p>
                    <p className="text-lg font-semibold text-primary">{data.assignedCluster}</p>
                  </div>
                </CardContent>
              </Card>

              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <Card className="rounded-3xl shadow-md">
                  <CardContent className="p-5">
                    <Database className="h-6 w-6 text-primary mb-2" />
                    <p className="text-sm text-muted-foreground">Profiles Used</p>
                    <p className="text-2xl font-bold">{data.totalProfilesUsed}</p>
                  </CardContent>
                </Card>

                <Card className="rounded-3xl shadow-md">
                  <CardContent className="p-5">
                    <Users className="h-6 w-6 text-primary mb-2" />
                    <p className="text-sm text-muted-foreground">Students</p>
                    <p className="text-2xl font-bold">{data.totalStudents}</p>
                  </CardContent>
                </Card>

                <Card className="rounded-3xl shadow-md">
                  <CardContent className="p-5">
                    <GraduationCap className="h-6 w-6 text-primary mb-2" />
                    <p className="text-sm text-muted-foreground">Alumni</p>
                    <p className="text-2xl font-bold">{data.totalAlumni}</p>
                  </CardContent>
                </Card>

                <Card className="rounded-3xl shadow-md">
                  <CardContent className="p-5">
                    <Workflow className="h-6 w-6 text-primary mb-2" />
                    <p className="text-sm text-muted-foreground">Selected K</p>
                    <p className="text-2xl font-bold">{data.modelEvaluation?.selectedK || data.optimalK}</p>
                  </CardContent>
                </Card>
              </div>

              {aiCareerLines.length > 0 && (
                <Card className="rounded-3xl shadow-lg">
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Route className="h-5 w-5 text-primary" />
                      Career Path Recommendation
                    </CardTitle>
                    <CardDescription>
                      Career direction generated from the student profile, current skills, domain, and ML results.
                    </CardDescription>
                  </CardHeader>

                  <CardContent className="rounded-2xl bg-muted/50 p-5 space-y-2">
                    {aiCareerLines.map((line, index) => (
                      <p key={`${line}-${index}`} className="text-sm text-muted-foreground leading-7">
                        {line}
                      </p>
                    ))}
                  </CardContent>
                </Card>
              )}

              {aiSkillGapLines.length > 0 && (
                <Card className="rounded-3xl shadow-lg">
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Lightbulb className="h-5 w-5 text-primary" />
                      Skill Gap Analysis
                    </CardTitle>
                    <CardDescription>
                      Skill gaps explained using the student profile and career domain.
                    </CardDescription>
                  </CardHeader>

                  <CardContent className="rounded-2xl bg-muted/50 p-5 space-y-2">
                    {aiSkillGapLines.map((line, index) => (
                      <p key={`${line}-${index}`} className="text-sm text-muted-foreground leading-7">
                        {line}
                      </p>
                    ))}
                  </CardContent>
                </Card>
              )}

              {aiLearningLines.length > 0 ? (
                <Card className="rounded-3xl shadow-lg">
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <GraduationCap className="h-5 w-5 text-primary" />
                      Learning Path Recommendations
                    </CardTitle>
                    <CardDescription>
                      Skills and resources tailored to the student profile.
                    </CardDescription>
                  </CardHeader>

                  <CardContent className="rounded-2xl bg-muted/50 p-5 space-y-2">
                    {aiLearningLines.map((line, index) => (
                      <p key={`${line}-${index}`} className="text-sm text-muted-foreground leading-7">
                        {line}
                      </p>
                    ))}
                  </CardContent>
                </Card>
              ) : effectiveLearningRecommendations.length > 0 && (
                <Card className="rounded-3xl shadow-lg">
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <GraduationCap className="h-5 w-5 text-primary" />
                      Learning Path Recommendations
                    </CardTitle>
                    <CardDescription>
                      Skills and resources tailored to the student profile.
                    </CardDescription>
                  </CardHeader>

                  <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {effectiveLearningRecommendations.map((item, index) => (
                      <div key={`${item.skill}-${index}`} className="rounded-3xl border p-5 bg-muted/50">
                        <p className="text-sm text-muted-foreground">Skill</p>
                        <p className="text-lg font-semibold">{item.skill}</p>
                        <p className="mt-3 font-medium">Resource</p>
                        <p className="text-sm text-muted-foreground">{item.resource}</p>
                        <p className="mt-3 text-sm text-muted-foreground">{item.reason}</p>
                      </div>
                    ))}
                  </CardContent>
                </Card>
              )}

              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                {data.recommendations.map((alumni, index) => (
                  <motion.div
                    key={`${alumni.email || alumni.name}-${index}`}
                    initial={{ opacity: 0, y: 16 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.3, delay: index * 0.08 }}
                  >
                    <Card className="rounded-3xl shadow-lg h-full">
                      <CardHeader>
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <CardTitle className="text-xl">{alumni.name}</CardTitle>
                            <CardDescription>{alumni.email || "Email not provided"}</CardDescription>
                          </div>
                          <Badge className="rounded-full">Top {index + 1}</Badge>
                        </div>
                      </CardHeader>

                      <CardContent className="space-y-4">
                        <div className="flex items-center gap-2">
                          <Percent className="h-5 w-5 text-primary" />
                          <div>
                            <p className="text-sm text-muted-foreground">Match Percentage</p>
                            <p className="text-2xl font-bold">{alumni.matchPercentage}%</p>
                          </div>
                        </div>

                        <div className="space-y-2 text-sm">
                          <div className="flex items-center gap-2">
                            <GraduationCap className="h-4 w-4 text-muted-foreground" />
                            <span>{alumni.domain || "Domain not provided"}</span>
                          </div>

                          <div className="flex items-center gap-2">
                            <Briefcase className="h-4 w-4 text-muted-foreground" />
                            <span>
                              {alumni.jobRole || "Job role not provided"}
                              {alumni.company ? ` at ${alumni.company}` : ""}
                            </span>
                          </div>
                        </div>

                        {alumni.matchedKeywords && alumni.matchedKeywords.length > 0 && (
                          <div>
                            <p className="text-sm font-medium mb-2">Matched Keywords</p>
                            <div className="flex flex-wrap gap-2">
                              {alumni.matchedKeywords.map((keyword) => (
                                <Badge key={keyword} variant="outline">{keyword}</Badge>
                              ))}
                            </div>
                          </div>
                        )}

                        <div className="rounded-2xl bg-muted/50 p-4">
                          <p className="text-sm font-medium flex items-center gap-2 mb-1">
                            <Sparkles className="h-4 w-4 text-primary" />
                            Recommendation Reason
                          </p>
                          <p className="text-sm text-muted-foreground">
                            {alumni.aiReason || alumni.reason}
                          </p>
                        </div>
                      </CardContent>
                    </Card>
                  </motion.div>
                ))}
              </div>

              {aiNextStepLines.length > 0 && (
                <Card className="rounded-3xl shadow-lg">
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <CheckCircle2 className="h-5 w-5 text-primary" />
                      Next Steps
                    </CardTitle>
                    <CardDescription>
                      Practical actions the student can take next.
                    </CardDescription>
                  </CardHeader>

                  <CardContent className="rounded-2xl bg-muted/50 p-5 space-y-2">
                    {aiNextStepLines.map((line, index) => (
                      <p key={`${line}-${index}`} className="text-sm text-muted-foreground leading-7">
                        {line}
                      </p>
                    ))}
                  </CardContent>
                </Card>
              )}

              {data.finalSegmentedUsers && data.finalSegmentedUsers.length > 0 && (
                <Card className="rounded-3xl shadow-lg">
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Table2 className="h-5 w-5 text-primary" />
                      Final Segmented Users
                    </CardTitle>
                    <CardDescription>
                      This table shows each MongoDB profile after K-Means clustering and cluster interpretation.
                    </CardDescription>
                  </CardHeader>

                  <CardContent>
                    <div className="overflow-x-auto rounded-2xl border">
                      <table className="w-full text-sm">
                        <thead className="bg-muted/70">
                          <tr>
                            <th className="text-left p-3 font-semibold">Name</th>
                            <th className="text-left p-3 font-semibold">Role</th>
                            <th className="text-left p-3 font-semibold">Domain</th>
                            <th className="text-left p-3 font-semibold">Branch</th>
                            <th className="text-left p-3 font-semibold">Cluster</th>
                            <th className="text-left p-3 font-semibold">Cluster Name</th>
                          </tr>
                        </thead>

                        <tbody>
                          {data.finalSegmentedUsers.map((user, index) => (
                            <tr key={`${user.name}-${index}`} className="border-t hover:bg-muted/40">
                              <td className="p-3 font-medium">{user.name}</td>
                              <td className="p-3 capitalize">{user.role}</td>
                              <td className="p-3">{user.domain || "Not provided"}</td>
                              <td className="p-3">{user.branch || "Not provided"}</td>
                              <td className="p-3">
                                <Badge variant="outline">Cluster {user.cluster}</Badge>
                              </td>
                              <td className="p-3">{user.clusterName}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </CardContent>
                </Card>
              )}

              <Card className="rounded-3xl shadow-lg">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Network className="h-5 w-5 text-primary" />
                    Cluster Summary
                  </CardTitle>
                  <CardDescription>
                    This shows how MongoDB profiles were grouped by the K-Means model.
                  </CardDescription>
                </CardHeader>

                <CardContent className="space-y-3">
                  {data.clusterSummary.map((cluster) => (
                    <div key={cluster.cluster} className="rounded-2xl border p-4 grid grid-cols-1 md:grid-cols-5 gap-3">
                      <div>
                        <p className="text-sm text-muted-foreground">Cluster</p>
                        <p className="font-bold">Cluster {cluster.cluster}</p>
                      </div>
                      <div className="md:col-span-2">
                        <p className="text-sm text-muted-foreground">Name</p>
                        <p className="font-semibold">{cluster.clusterName}</p>
                      </div>
                      <div>
                        <p className="text-sm text-muted-foreground">Profiles</p>
                        <p className="font-semibold">{cluster.totalProfiles}</p>
                      </div>
                      <div>
                        <p className="text-sm text-muted-foreground">Student / Alumni</p>
                        <p className="font-semibold">{cluster.students} / {cluster.alumni}</p>
                      </div>
                    </div>
                  ))}
                </CardContent>
              </Card>

              {effectivePeerSuggestions.length > 0 && (
                <Card className="rounded-3xl shadow-lg">
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Users className="h-5 w-5 text-primary" />
                      Peer Suggestions
                    </CardTitle>
                    <CardDescription>
                      Students with similar profiles for networking and collaboration.
                    </CardDescription>
                  </CardHeader>

                  <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {effectivePeerSuggestions.map((peer, index) => (
                      <div key={`${peer.name}-${index}`} className="rounded-3xl border p-5 bg-muted/50">
                        <p className="text-sm text-muted-foreground">Name</p>
                        <p className="text-lg font-semibold">{peer.name}</p>
                        <div className="mt-3 space-y-1 text-sm text-muted-foreground">
                          <p>{peer.domain || "Domain not provided"}</p>
                          <p>{peer.branch || "Branch not provided"}</p>
                          <p>{peer.email || "Email not provided"}</p>
                          <p>{peer.linkedinUrl ? `LinkedIn: ${peer.linkedinUrl}` : "LinkedIn not provided"}</p>
                        </div>
                        <div className="mt-3 rounded-2xl bg-muted p-3">
                          <p className="text-sm text-muted-foreground">Similarity</p>
                          <p className="text-lg font-semibold">{peer.similarityScore}%</p>
                        </div>
                        {peer.commonInterests?.length > 0 && (
                          <div className="mt-3 text-sm">
                            <p className="font-medium">Common Interests</p>
                            <p>{peer.commonInterests.join(", ")}</p>
                          </div>
                        )}
                      </div>
                    ))}
                  </CardContent>
                </Card>
              )}

              <Card className="rounded-3xl shadow-lg">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <BarChart3 className="h-5 w-5 text-primary" />
                    ML Graphs and Visualizations
                  </CardTitle>
                </CardHeader>

                <CardContent className="grid grid-cols-1 gap-6">
                  {data.graphs?.elbowGraph && (
                    <div className="rounded-3xl border p-4">
                      <h3 className="font-bold mb-2">Elbow Method Graph</h3>
                      <p className="text-sm text-muted-foreground mb-4">
                        Shows how K-Means cluster compactness changes for different K values.
                      </p>
                      <img src={data.graphs.elbowGraph} alt="Elbow Method Graph" className="w-full max-w-3xl mx-auto rounded-2xl border" />
                    </div>
                  )}

                  {data.graphs?.silhouetteGraph && (
                    <div className="rounded-3xl border p-4">
                      <h3 className="font-bold mb-2">Silhouette Score Graph</h3>
                      <p className="text-sm text-muted-foreground mb-4">
                        Compares cluster separation quality across different K values.
                      </p>
                      <img src={data.graphs.silhouetteGraph} alt="Silhouette Score Graph" className="w-full max-w-3xl mx-auto rounded-2xl border" />
                    </div>
                  )}

                  {data.graphs?.pcaGraph && (
                    <div className="rounded-3xl border p-4">
                      <h3 className="font-bold mb-2">PCA Cluster Visualization</h3>
                      <p className="text-sm text-muted-foreground mb-4">
                        Reduces TF-IDF vectors into two dimensions to visualize user clusters.
                      </p>
                      <img src={data.graphs.pcaGraph} alt="PCA Cluster Visualization" className="w-full max-w-3xl mx-auto rounded-2xl border" />
                    </div>
                  )}

                  {data.graphs?.clusterDistributionGraph && (
                    <div className="rounded-3xl border p-4">
                      <h3 className="font-bold mb-2">Cluster Distribution Graph</h3>
                      <p className="text-sm text-muted-foreground mb-4">
                        Shows how many profiles are assigned to each K-Means cluster.
                      </p>
                      <img src={data.graphs.clusterDistributionGraph} alt="Cluster Distribution Graph" className="w-full max-w-3xl mx-auto rounded-2xl border" />
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          )}
        </motion.div>
      </main>
    </div>
  );
};

export default MLRecommendationsPage;
