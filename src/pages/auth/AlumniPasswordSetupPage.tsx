import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

import {
  Loader2,
  GraduationCap,
  Eye,
  EyeOff,
  Check,
  Clock,
} from "lucide-react";

import { useToast } from "@/hooks/use-toast";

type Step = "identifier" | "otp" | "password";

export const AlumniPasswordSetupPage = () => {
  // ========================================
  // STATES
  // ========================================
  const [step, setStep] = useState<Step>("identifier");
  const [identifier, setIdentifier] = useState("");
  const [otp, setOtp] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] =
    useState("");
  const [showPassword, setShowPassword] =
    useState(false);
  const [showConfirmPassword, setShowConfirmPassword] =
    useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [successMessage, setSuccessMessage] =
    useState("");

  const [maskedEmail, setMaskedEmail] =
    useState("");
  const [maskedPhone, setMaskedPhone] =
    useState("");
  const [otpExpiry, setOtpExpiry] =
    useState(300);
  const [emailSent, setEmailSent] =
    useState(false);
  const [smsSent, setSmsSent] =
    useState(false);

  // ========================================
  // HOOKS
  // ========================================
  const navigate = useNavigate();
  const { toast } = useToast();

  // ========================================
  // OTP TIMER
  // ========================================
  useEffect(() => {
    let interval: any;

    if (step === "otp" && otpExpiry > 0) {
      interval = setInterval(() => {
        setOtpExpiry((prev) => prev - 1);
      }, 1000);
    }

    return () => {
      if (interval) clearInterval(interval);
    };
  }, [step, otpExpiry]);

  // ========================================
  // STEP 1: REQUEST OTP
  // ========================================
  const handleRequestOtp = async (
    e: React.FormEvent
  ) => {
    e.preventDefault();
    setError("");

    if (!identifier.trim()) {
      setError("College roll number is required");
      return;
    }

    try {
      setLoading(true);

      const response = await axios.post(
        `${import.meta.env.VITE_API_URL || "http://localhost:5000"}/api/auth/alumni/init-password-reset`,
        { identifier: identifier.trim() }
      );

      if (response.data.success) {
        setMaskedEmail(response.data.email);
        setMaskedPhone(response.data.phone);
        setEmailSent(response.data.emailSent);
        setSmsSent(response.data.smsSent);
        setOtpExpiry(300);
        setStep("otp");

        toast({
          title: "OTP Sent",
          description:
            "Check your email and SMS for the OTP code",
        });
      }
    } catch (err: any) {
      const errorMsg =
        err.response?.data?.message ||
        "Failed to send OTP";

      setError(errorMsg);

      toast({
        title: "Error",
        description: errorMsg,
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  // ========================================
  // STEP 2: VERIFY OTP
  // ========================================
  const handleVerifyOtp = async (
    e: React.FormEvent
  ) => {
    e.preventDefault();
    setError("");

    if (!otp.trim() || otp.length !== 6) {
      setError("OTP must be 6 digits");
      return;
    }

    try {
      setLoading(true);

      const response = await axios.post(
        `${import.meta.env.VITE_API_URL || "http://localhost:5000"}/api/auth/alumni/verify-otp`,
        {
          identifier: identifier.trim(),
          otp: otp.trim(),
        }
      );

      if (response.data.success) {
        setStep("password");

        toast({
          title: "OTP Verified",
          description:
            "Please set your new password",
        });
      }
    } catch (err: any) {
      const errorMsg =
        err.response?.data?.message ||
        "OTP verification failed";

      setError(errorMsg);

      toast({
        title: "Error",
        description: errorMsg,
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  // ========================================
  // RESEND OTP
  // ========================================
  const handleResendOtp = async () => {
    setError("");

    try {
      setLoading(true);

      const response = await axios.post(
        `${import.meta.env.VITE_API_URL || "http://localhost:5000"}/api/auth/alumni/init-password-reset`,
        { identifier: identifier.trim() }
      );

      if (response.data.success) {
        setOtp("");
        setOtpExpiry(300);

        toast({
          title: "OTP Resent",
          description:
            "Check your email and SMS for the new OTP",
        });
      }
    } catch (err: any) {
      const errorMsg =
        err.response?.data?.message ||
        "Failed to resend OTP";

      setError(errorMsg);

      toast({
        title: "Error",
        description: errorMsg,
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  // ========================================
  // STEP 3: REGISTER PASSWORD
  // ========================================
  const handleRegisterPassword = async (
    e: React.FormEvent
  ) => {
    e.preventDefault();
    setError("");

    // Validation
    if (
      !password.trim() ||
      !confirmPassword.trim()
    ) {
      setError("Both passwords are required");
      return;
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match");
      return;
    }

    if (password.length < 8) {
      setError(
        "Password must be at least 8 characters"
      );
      return;
    }

    const hasUppercase = /[A-Z]/.test(password);
    const hasLowercase = /[a-z]/.test(password);
    const hasNumber = /\d/.test(password);

    if (
      !hasUppercase ||
      !hasLowercase ||
      !hasNumber
    ) {
      setError(
        "Password must contain uppercase, lowercase, and numbers"
      );
      return;
    }

    try {
      setLoading(true);

      const response = await axios.post(
        `${import.meta.env.VITE_API_URL || "http://localhost:5000"}/api/auth/alumni/register-password`,
        {
          identifier: identifier.trim(),
          otp: otp.trim(),
          password,
        }
      );

      if (response.data.success) {
        setSuccessMessage(
          "Password registered successfully!"
        );

        // Store token
        if (response.data.token) {
          localStorage.setItem(
            "token",
            response.data.token
          );
          localStorage.setItem(
            "userInfo",
            JSON.stringify(response.data.user)
          );
        }

        toast({
          title: "Success",
          description:
            "Password set successfully! Redirecting...",
        });

        // Redirect to login or dashboard
        setTimeout(() => {
          navigate("/alumni/dashboard", {
            replace: true,
          });
        }, 2000);
      }
    } catch (err: any) {
      const errorMsg =
        err.response?.data?.message ||
        "Failed to register password";

      setError(errorMsg);

      toast({
        title: "Error",
        description: errorMsg,
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  // ========================================
  // FORMAT TIME
  // ========================================
  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, "0")}`;
  };

  // ========================================
  // RENDER STEP 1: IDENTIFIER
  // ========================================
  const renderIdentifierStep = () => (
    <form
      onSubmit={handleRequestOtp}
      className="space-y-4"
    >
      <div className="space-y-2">
        <Label htmlFor="identifier">
          College Roll Number
        </Label>
        <Input
          id="identifier"
          type="text"
          placeholder="Enter your college roll number"
          value={identifier}
          onChange={(e) =>
            setIdentifier(e.target.value)
          }
          disabled={loading}
          autoComplete="off"
          required
        />
        <p className="text-xs text-muted-foreground">
          This is your unique college identifier
        </p>
      </div>

      {error && (
        <div className="p-3 rounded-lg bg-red-100 text-red-600 text-sm">
          {error}
        </div>
      )}

      <Button
        type="submit"
        disabled={loading}
        className="w-full"
        variant="hero"
      >
        {loading ? (
          <div className="flex items-center gap-2">
            <Loader2 className="h-4 w-4 animate-spin" />
            Sending OTP...
          </div>
        ) : (
          "Get OTP"
        )}
      </Button>
    </form>
  );

  // ========================================
  // RENDER STEP 2: OTP VERIFICATION
  // ========================================
  const renderOtpStep = () => (
    <form
      onSubmit={handleVerifyOtp}
      className="space-y-4"
    >
      <div className="p-3 rounded-lg bg-blue-50 text-sm text-blue-700">
        <p className="font-medium mb-1">
          OTP sent to:
        </p>
        <div className="space-y-1 text-xs">
          {emailSent && (
            <div className="flex items-center gap-2">
              <Check className="h-3 w-3" />
              Email: {maskedEmail}
            </div>
          )}
          {smsSent && (
            <div className="flex items-center gap-2">
              <Check className="h-3 w-3" />
              SMS: {maskedPhone}
            </div>
          )}
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="otp">
          Enter 6-digit OTP
        </Label>
        <Input
          id="otp"
          type="text"
          placeholder="000000"
          maxLength={6}
          value={otp}
          onChange={(e) =>
            setOtp(
              e.target.value
                .replace(/[^0-9]/g, "")
                .slice(0, 6)
            )
          }
          disabled={loading || otpExpiry === 0}
          autoComplete="off"
          required
        />
      </div>

      {otpExpiry > 0 ? (
        <div className="flex items-center gap-2 text-sm text-amber-600">
          <Clock className="h-4 w-4" />
          OTP expires in {formatTime(otpExpiry)}
        </div>
      ) : (
        <div className="text-sm text-red-600">
          OTP expired. Please request a new one.
        </div>
      )}

      {error && (
        <div className="p-3 rounded-lg bg-red-100 text-red-600 text-sm">
          {error}
        </div>
      )}

      <div className="flex gap-2">
        <Button
          type="submit"
          disabled={
            loading ||
            !otp.trim() ||
            otpExpiry === 0
          }
          className="flex-1"
          variant="hero"
        >
          {loading ? (
            <div className="flex items-center gap-2">
              <Loader2 className="h-4 w-4 animate-spin" />
              Verifying...
            </div>
          ) : (
            "Verify OTP"
          )}
        </Button>

        <Button
          type="button"
          disabled={
            loading || otpExpiry > 60
          }
          variant="outline"
          onClick={handleResendOtp}
        >
          Resend
        </Button>
      </div>

      <Button
        type="button"
        variant="ghost"
        className="w-full"
        onClick={() => {
          setStep("identifier");
          setOtp("");
          setError("");
        }}
      >
        Back
      </Button>
    </form>
  );

  // ========================================
  // RENDER STEP 3: PASSWORD REGISTRATION
  // ========================================
  const renderPasswordStep = () => (
    <form
      onSubmit={handleRegisterPassword}
      className="space-y-4"
    >
      <div className="p-3 rounded-lg bg-green-50 text-sm text-green-700">
        OTP verified successfully!
      </div>

      <div className="space-y-2">
        <Label htmlFor="password">
          New Password
        </Label>
        <div className="relative">
          <Input
            id="password"
            type={showPassword ? "text" : "password"}
            placeholder="Create a strong password"
            value={password}
            onChange={(e) =>
              setPassword(e.target.value)
            }
            disabled={loading}
            autoComplete="new-password"
            required
          />
          <button
            type="button"
            className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground"
            onClick={() =>
              setShowPassword(!showPassword)
            }
          >
            {showPassword ? (
              <EyeOff className="h-4 w-4" />
            ) : (
              <Eye className="h-4 w-4" />
            )}
          </button>
        </div>
        <p className="text-xs text-muted-foreground">
          Must be 8+ chars, include uppercase, lowercase,
          and numbers
        </p>
      </div>

      <div className="space-y-2">
        <Label htmlFor="confirmPassword">
          Confirm Password
        </Label>
        <div className="relative">
          <Input
            id="confirmPassword"
            type={
              showConfirmPassword
                ? "text"
                : "password"
            }
            placeholder="Confirm your password"
            value={confirmPassword}
            onChange={(e) =>
              setConfirmPassword(e.target.value)
            }
            disabled={loading}
            autoComplete="new-password"
            required
          />
          <button
            type="button"
            className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground"
            onClick={() =>
              setShowConfirmPassword(
                !showConfirmPassword
              )
            }
          >
            {showConfirmPassword ? (
              <EyeOff className="h-4 w-4" />
            ) : (
              <Eye className="h-4 w-4" />
            )}
          </button>
        </div>
      </div>

      {error && (
        <div className="p-3 rounded-lg bg-red-100 text-red-600 text-sm">
          {error}
        </div>
      )}

      {successMessage && (
        <div className="p-3 rounded-lg bg-green-100 text-green-600 text-sm">
          {successMessage}
        </div>
      )}

      <Button
        type="submit"
        disabled={loading}
        className="w-full"
        variant="hero"
      >
        {loading ? (
          <div className="flex items-center gap-2">
            <Loader2 className="h-4 w-4 animate-spin" />
            Setting Password...
          </div>
        ) : (
          "Register Password & Login"
        )}
      </Button>

      <Button
        type="button"
        variant="ghost"
        className="w-full"
        onClick={() => {
          setStep("otp");
          setPassword("");
          setConfirmPassword("");
          setError("");
        }}
        disabled={loading}
      >
        Back
      </Button>
    </form>
  );

  // ========================================
  // RENDER
  // ========================================
  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-background via-primary/5 to-accent/10 p-4">
      <Card className="w-full max-w-md shadow-strong border-0">
        <CardHeader className="text-center">
          <div className="flex justify-center mb-3">
            <div className="p-3 rounded-full bg-primary/10">
              <GraduationCap className="h-6 w-6 text-primary" />
            </div>
          </div>

          <CardTitle className="text-2xl font-bold">
            Alumni Password Setup
          </CardTitle>

          <CardDescription>
            {step === "identifier" &&
              "Enter your college roll number"}
            {step === "otp" &&
              "Verify the OTP code sent to you"}
            {step === "password" &&
              "Create your new password"}
          </CardDescription>

          {/* PROGRESS INDICATORS */}
          <div className="flex justify-center gap-2 mt-4">
            <div
              className={`h-2 w-8 rounded-full transition-colors ${
                step === "identifier" ||
                step === "otp" ||
                step === "password"
                  ? "bg-primary"
                  : "bg-muted"
              }`}
            />
            <div
              className={`h-2 w-8 rounded-full transition-colors ${
                step === "otp" || step === "password"
                  ? "bg-primary"
                  : "bg-muted"
              }`}
            />
            <div
              className={`h-2 w-8 rounded-full transition-colors ${
                step === "password"
                  ? "bg-primary"
                  : "bg-muted"
              }`}
            />
          </div>
        </CardHeader>

        <CardContent>
          {step === "identifier" &&
            renderIdentifierStep()}
          {step === "otp" && renderOtpStep()}
          {step === "password" &&
            renderPasswordStep()}
        </CardContent>
      </Card>
    </div>
  );
};

export default AlumniPasswordSetupPage;
