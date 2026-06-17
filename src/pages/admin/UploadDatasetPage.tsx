import { Header } from "@/components/layout/Header";
import {
  Card, CardContent, CardDescription, CardHeader, CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import {
  Upload, FileSpreadsheet, Database, CheckCircle, AlertCircle,
  Loader2, Sparkles, Users, GraduationCap, FileText, Trash2,
} from "lucide-react";
import { useState } from "react";
import { motion } from "framer-motion";
import api from "@/utils/api";
import { useToast } from "@/hooks/use-toast";

// ==========================================
// COMPONENT
// ==========================================
const UploadDatasetPage = () => {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadResults, setUploadResults] = useState<any[]>([]);
  const [summary, setSummary] = useState<any>(null);
  const { toast } = useToast();

  // ========================================
  // HANDLE FILE CHANGE
  // ========================================
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.name.endsWith(".xlsx") && !file.name.endsWith(".xls")) {
      toast({
        title: "Invalid File",
        description: "Please select an Excel file (.xlsx or .xls)",
        variant: "destructive",
      });
      return;
    }

    setSelectedFile(file);
    setUploadResults([]);
    setSummary(null);
  };

  // ========================================
  // HANDLE UPLOAD
  // ========================================
  const handleUpload = async () => {
    if (!selectedFile) {
      toast({
        title: "No File Selected",
        description: "Please select an Excel file",
        variant: "destructive",
      });
      return;
    }

    try {
      setUploading(true);
      setUploadProgress(0);

      const formData = new FormData();
      formData.append("file", selectedFile);

      // api instance automatically attaches the JWT token
      // DO NOT manually add Authorization header here
      const response = await api.post("/admin/upload-excel", formData, {
        headers: {
          "Content-Type": "multipart/form-data",
        },
        onUploadProgress: (progressEvent) => {
          const percent = Math.round(
            (progressEvent.loaded * 100) / (progressEvent.total || 1)
          );
          setUploadProgress(percent);
        },
      });

      const data = response.data;
      setUploadResults(data?.results || []);
      setSummary({
        total: data?.total || 0,
        created: data?.createdCount || 0,
        updated: data?.updatedCount || 0,
      });

      toast({
        title: "Upload Successful ✅",
        description: `${data?.total || 0} users processed (${data?.createdCount || 0} created, ${data?.updatedCount || 0} updated)`,
      });

      setSelectedFile(null);
      // Reset file input
      const input = document.getElementById("datasetUpload") as HTMLInputElement;
      if (input) input.value = "";

    } catch (error: any) {
      console.error("UPLOAD ERROR:", error);
      const msg = error?.response?.data?.message || "Something went wrong while uploading";
      toast({
        title: "Upload Failed",
        description: msg,
        variant: "destructive",
      });
    } finally {
      setUploading(false);
    }
  };

  // ========================================
  // REMOVE FILE
  // ========================================
  const removeFile = () => {
    setSelectedFile(null);
    setUploadResults([]);
    setSummary(null);
    const input = document.getElementById("datasetUpload") as HTMLInputElement;
    if (input) input.value = "";
  };

  // ========================================
  // UI
  // ========================================
  return (
    <div className="min-h-screen bg-background">
      <Header />

      <main className="max-w-7xl mx-auto px-4 py-6">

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
                  <Badge className="bg-white/20 border-0 text-white">Dataset Upload</Badge>
                </div>
                <h1 className="text-4xl md:text-5xl font-bold leading-tight">
                  Upload Student Dataset 📊
                </h1>
                <p className="text-white/90 mt-4 text-lg max-w-2xl">
                  Import students, alumni, and faculty data easily using Excel datasets. Accounts are created automatically.
                </p>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="bg-white/10 backdrop-blur-md rounded-2xl p-5 text-center border border-white/20">
                  <Users className="h-8 w-8 mx-auto mb-3 text-yellow-300" />
                  <h2 className="text-3xl font-bold">Auto</h2>
                  <p className="text-sm text-white/80">Account Creation</p>
                </div>
                <div className="bg-white/10 backdrop-blur-md rounded-2xl p-5 text-center border border-white/20">
                  <GraduationCap className="h-8 w-8 mx-auto mb-3 text-green-300" />
                  <h2 className="text-3xl font-bold">Bulk</h2>
                  <p className="text-sm text-white/80">Import Users</p>
                </div>
                <div className="bg-white/10 backdrop-blur-md rounded-2xl p-5 text-center border border-white/20 col-span-2">
                  <Database className="h-8 w-8 mx-auto mb-3 text-pink-300" />
                  <h2 className="text-3xl font-bold">Excel Import</h2>
                  <p className="text-sm text-white/80">Smart Dataset Processing</p>
                </div>
              </div>
            </div>
          </div>
        </motion.div>

        {/* INSTRUCTIONS */}
        <Card className="rounded-3xl shadow-md border-0 mb-6 bg-blue-50 dark:bg-blue-950/30">
          <CardContent className="p-6">
            <h3 className="font-bold text-lg mb-3">📋 Required Excel Columns</h3>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              {['identifier', 'name', 'email', 'defaultPassword', 'role', 'branch', 'batch', 'phone'].map((col) => (
                <div key={col} className="bg-white dark:bg-background rounded-xl px-3 py-2 text-sm font-mono border">
                  {col}
                  {['identifier', 'name', 'email', 'defaultPassword'].includes(col) && (
                    <span className="text-red-500 ml-1">*</span>
                  )}
                </div>
              ))}
            </div>
            <p className="text-sm text-muted-foreground mt-3">
              * Required fields. Role values: <code>student</code>, <code>alumni</code>, <code>faculty</code>
            </p>
          </CardContent>
        </Card>

        {/* UPLOAD CARD */}
        <Card className="rounded-3xl shadow-2xl border-0 overflow-hidden">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-2xl">
              <Upload className="h-6 w-6 text-primary" />
              Upload Excel Dataset
            </CardTitle>
            <CardDescription>Supported formats: .xlsx and .xls</CardDescription>
          </CardHeader>

          <CardContent className="space-y-6">

            {/* FILE PICKER */}
            <div className="border-2 border-dashed border-primary/20 rounded-3xl p-10 text-center bg-muted/20 hover:border-primary/40 transition-colors">
              <input
                type="file"
                id="datasetUpload"
                accept=".xlsx,.xls"
                className="hidden"
                onChange={handleFileChange}
              />
              <label htmlFor="datasetUpload" className="cursor-pointer">
                <div className="h-20 w-20 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-5">
                  <FileSpreadsheet className="h-10 w-10 text-primary" />
                </div>
                <h2 className="text-2xl font-bold mb-2">Choose Excel File</h2>
                <p className="text-muted-foreground">Click here to browse dataset files (.xlsx, .xls)</p>
              </label>
            </div>

            {/* SELECTED FILE */}
            {selectedFile && (
              <div className="p-5 rounded-3xl bg-muted/30 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                <div className="flex items-center gap-4">
                  <div className="h-14 w-14 rounded-2xl bg-green-100 flex items-center justify-center">
                    <FileText className="h-7 w-7 text-green-600" />
                  </div>
                  <div>
                    <h3 className="font-bold text-lg">{selectedFile.name}</h3>
                    <p className="text-sm text-muted-foreground">
                      {(selectedFile.size / 1024).toFixed(2)} KB
                    </p>
                  </div>
                </div>
                <Button variant="destructive" className="rounded-2xl" onClick={removeFile}>
                  <Trash2 className="mr-2 h-4 w-4" /> Remove
                </Button>
              </div>
            )}

            {/* PROGRESS */}
            {uploading && (
              <div className="space-y-3">
                <div className="flex justify-between">
                  <span className="font-medium">Uploading Dataset...</span>
                  <span className="font-bold text-primary">{uploadProgress}%</span>
                </div>
                <Progress value={uploadProgress} className="h-3" />
              </div>
            )}

            {/* SUMMARY */}
            {summary && (
              <div className="grid grid-cols-3 gap-4">
                {[
                  { label: 'Total Processed', value: summary.total, color: 'text-primary' },
                  { label: 'Accounts Created', value: summary.created, color: 'text-green-600' },
                  { label: 'Accounts Updated', value: summary.updated, color: 'text-blue-600' },
                ].map((stat) => (
                  <div key={stat.label} className="text-center p-4 rounded-2xl bg-muted/30">
                    <p className={`text-3xl font-bold ${stat.color}`}>{stat.value}</p>
                    <p className="text-sm text-muted-foreground mt-1">{stat.label}</p>
                  </div>
                ))}
              </div>
            )}

            {/* ACTION */}
            <Button
              className="w-full h-14 rounded-2xl text-lg"
              onClick={handleUpload}
              disabled={uploading || !selectedFile}
            >
              {uploading ? (
                <><Loader2 className="mr-2 h-5 w-5 animate-spin" />Uploading...</>
              ) : (
                <><Upload className="mr-2 h-5 w-5" />Upload Dataset</>
              )}
            </Button>

          </CardContent>
        </Card>

        {/* RESULTS TABLE */}
        {uploadResults.length > 0 && (
          <Card className="mt-8 rounded-3xl shadow-xl border-0">
            <CardHeader>
              <CardTitle>Upload Results</CardTitle>
              <CardDescription>Processed dataset records</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {uploadResults.map((result, index) => (
                  <div
                    key={index}
                    className="p-4 rounded-2xl bg-muted/40 flex items-center justify-between"
                  >
                    <div>
                      <p className="font-semibold">{result.name || result.identifier}</p>
                      <p className="text-sm text-muted-foreground">
                        {result.identifier} · {result.role}
                      </p>
                    </div>
                    <Badge
                      className={
                        result.status === "created"
                          ? "bg-green-100 text-green-700"
                          : result.status === "updated"
                          ? "bg-blue-100 text-blue-700"
                          : "bg-red-100 text-red-700"
                      }
                    >
                      {result.status === "created" || result.status === "updated" ? (
                        <CheckCircle className="mr-1 h-3 w-3" />
                      ) : (
                        <AlertCircle className="mr-1 h-3 w-3" />
                      )}
                      {result.status}
                    </Badge>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

      </main>
    </div>
  );
};

export default UploadDatasetPage;