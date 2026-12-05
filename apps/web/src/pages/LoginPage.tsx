import React, { useState, useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { ApiError } from "../lib/api";
import {
  AlertCircle,
  ArrowRight,
  CheckCheck,
  Eye,
  EyeOff,
  Lock,
  Megaphone,
  MessageSquare,
  ShoppingBag,
} from "lucide-react";

const BENEFITS = [
  {
    icon: ShoppingBag,
    text: "Recover abandoned carts automatically",
  },
  {
    icon: Megaphone,
    text: "Send campaigns to opted-in customers",
  },
  {
    icon: MessageSquare,
    text: "Reply to every customer from one shared inbox",
  },
];

export const LoginPage: React.FC = () => {
  const { login, signup, isAuthenticated, isLoading: authLoading } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [isSignUp, setIsSignUp] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [workspaceName, setWorkspaceName] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // If already authenticated, redirect to destination or dashboard
  useEffect(() => {
    if (!authLoading && isAuthenticated) {
      const from = (location.state as { from?: { pathname?: string } })?.from?.pathname || "/dashboard";
      navigate(from, { replace: true });
    }
  }, [isAuthenticated, authLoading, navigate, location]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      if (isSignUp) {
        if (!workspaceName.trim()) {
          setError("Workspace name is required");
          setSubmitting(false);
          return;
        }
        await signup(email.trim(), password, workspaceName.trim());
      } else {
        await login(email.trim(), password);
      }

      const from = (location.state as { from?: { pathname?: string } })?.from?.pathname || "/dashboard";
      navigate(from, { replace: true });
    } catch (err: unknown) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else if (err instanceof Error) {
        setError(err.message);
      } else {
        setError("Authentication failed. Please check your credentials.");
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen w-full bg-crm-bg flex flex-col lg:flex-row">
      {/* Left Brand Panel (1024px and above) */}
      <aside className="hidden lg:flex lg:w-[45%] relative overflow-hidden bg-gradient-to-br from-crm-accent to-crm-accentHover text-white p-10 xl:p-14 flex-col justify-between gap-8">
        {/* CSS-only atmospheric depth */}
        <div
          aria-hidden="true"
          className="absolute -top-24 -right-24 w-80 h-80 rounded-full bg-white/[0.05] pointer-events-none"
        />
        <div
          aria-hidden="true"
          className="absolute -bottom-32 -left-20 w-96 h-96 rounded-full border border-white/[0.08] bg-white/[0.03] pointer-events-none"
        />

        {/* Brand Mark */}
        <div className="relative z-10 flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-white/10 border border-white/20 flex items-center justify-center">
            <span className="font-heading font-bold text-base text-white">N</span>
          </div>
          <span className="font-heading font-semibold text-lg tracking-tight text-white">
            NextCRM
          </span>
        </div>

        {/* Core Value Proposition */}
        <div className="relative z-10 max-w-md space-y-6 my-auto">
          <div className="space-y-3">
            <h1 className="font-heading font-semibold text-3xl xl:text-4xl leading-[1.15] tracking-tight text-white">
              Win back abandoned carts on WhatsApp
            </h1>
            <p className="text-sm leading-relaxed text-white/80">
              Turn missed checkouts into completed orders with automated reminders and one shared team inbox.
            </p>
          </div>

          <ul className="space-y-3.5">
            {BENEFITS.map(({ icon: Icon, text }) => (
              <li key={text} className="flex items-center gap-3 text-sm text-white/90">
                <span className="w-8 h-8 rounded-lg bg-white/10 border border-white/15 flex items-center justify-center flex-shrink-0">
                  <Icon className="w-4 h-4 text-white" aria-hidden="true" />
                </span>
                <span>{text}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Decorative WhatsApp-style Message Card */}
        <div
          aria-hidden="true"
          className="relative z-10 max-w-md rounded-xl bg-white/10 border border-white/15 backdrop-blur-sm p-4 space-y-3"
        >
          <div className="flex items-center gap-2.5 pb-2.5 border-b border-white/10">
            <div className="w-7 h-7 rounded-full bg-crm-successBg text-crm-success flex items-center justify-center text-[13px] font-heading font-semibold flex-shrink-0">
              S
            </div>
            <div className="min-w-0">
              <div className="text-[13px] font-medium text-white leading-tight truncate">
                Sample Store
              </div>
              <div className="text-[13px] text-white/75 leading-tight truncate">
                WhatsApp cart reminder
              </div>
            </div>
          </div>

          <div className="space-y-2.5">
            <div className="ml-auto max-w-[88%] rounded-xl rounded-tr-sm bg-crm-successBg border border-crm-successBorder px-3.5 py-2.5 text-[13px] leading-snug text-crm-text shadow-sm">
              <p>
                Hi Alex, you left items in your cart at Sample Store. Would you like to finish your checkout?
              </p>
              <div className="mt-1 flex justify-end text-crm-success">
                <CheckCheck className="w-3.5 h-3.5" />
              </div>
            </div>

            <div className="mr-auto max-w-[80%] rounded-xl rounded-tl-sm bg-white px-3.5 py-2.5 text-[13px] leading-snug text-crm-text shadow-sm">
              <p>Yes, please send my checkout link.</p>
            </div>
          </div>
        </div>
      </aside>

      {/* Right Form Column */}
      <main className="flex-1 flex flex-col justify-center items-center px-5 py-10 sm:px-8">
        <div className="w-full max-w-[400px]">
          {/* Compact Brand Mark (< 1024px) */}
          <div className="flex items-center gap-2.5 mb-7 lg:hidden">
            <div className="w-9 h-9 rounded-lg bg-crm-accent flex items-center justify-center shadow-sm">
              <span className="font-heading font-bold text-base text-white">N</span>
            </div>
            <span className="font-heading font-semibold text-xl tracking-tight text-crm-text">
              NextCRM
            </span>
          </div>

          {/* Auth Card */}
          <div className="bg-crm-surface border border-crm-border rounded-xl p-6 sm:p-8 shadow-sm">
            <div>
              <h2 className="font-heading font-semibold text-2xl tracking-tight text-crm-text">
                {isSignUp ? "Create your workspace" : "Welcome back"}
              </h2>
              <p className="mt-1.5 text-sm text-crm-textSecondary">
                {isSignUp
                  ? "Set up your workspace to reach customers on WhatsApp."
                  : "Sign in to your workspace to continue."}
              </p>
            </div>

            {/* Error Message */}
            {error && (
              <div
                role="alert"
                className="mt-5 p-3 rounded-lg bg-red-50 border border-red-200 flex items-start gap-2.5 text-red-700 text-[13px] leading-snug"
              >
                <AlertCircle className="w-4 h-4 text-red-600 flex-shrink-0 mt-0.5" aria-hidden="true" />
                <span>{error}</span>
              </div>
            )}

            {/* Form */}
            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              {isSignUp && (
                <div>
                  <label
                    htmlFor="workspace-name"
                    className="block text-[13px] font-medium text-crm-text mb-1.5"
                  >
                    Workspace name
                  </label>
                  <input
                    id="workspace-name"
                    type="text"
                    required
                    autoFocus={isSignUp}
                    autoComplete="organization"
                    placeholder="Acme Store"
                    value={workspaceName}
                    onChange={(e) => setWorkspaceName(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-crm-surface border border-crm-border rounded-lg text-sm text-crm-text placeholder:text-crm-textMuted transition-[border-color,box-shadow] duration-150 focus:outline-none focus:border-crm-accent focus:ring-2 focus:ring-crm-accent/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-crm-accent"
                  />
                </div>
              )}

              <div>
                <label
                  htmlFor="email"
                  className="block text-[13px] font-medium text-crm-text mb-1.5"
                >
                  Work email
                </label>
                <input
                  id="email"
                  type="email"
                  required
                  autoFocus={!isSignUp}
                  autoComplete="email"
                  placeholder="name@company.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-crm-surface border border-crm-border rounded-lg text-sm text-crm-text placeholder:text-crm-textMuted transition-[border-color,box-shadow] duration-150 focus:outline-none focus:border-crm-accent focus:ring-2 focus:ring-crm-accent/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-crm-accent"
                />
              </div>

              <div>
                <label
                  htmlFor="password"
                  className="block text-[13px] font-medium text-crm-text mb-1.5"
                >
                  Password
                </label>
                <div className="relative">
                  <input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    required
                    autoComplete={isSignUp ? "new-password" : "current-password"}
                    placeholder="Enter your password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full pl-3.5 pr-11 py-2.5 bg-crm-surface border border-crm-border rounded-lg text-sm text-crm-text placeholder:text-crm-textMuted transition-[border-color,box-shadow] duration-150 focus:outline-none focus:border-crm-accent focus:ring-2 focus:ring-crm-accent/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-crm-accent"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    aria-pressed={showPassword}
                    className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 rounded-md text-crm-textSecondary hover:text-crm-text hover:bg-crm-elevated transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-crm-accent"
                  >
                    {showPassword ? (
                      <EyeOff className="w-4 h-4" aria-hidden="true" />
                    ) : (
                      <Eye className="w-4 h-4" aria-hidden="true" />
                    )}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full min-h-[42px] mt-2 py-2.5 px-4 rounded-lg bg-crm-accent hover:bg-crm-accentHover disabled:opacity-60 text-white text-sm font-medium flex items-center justify-center gap-2 transition-colors duration-150 shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-crm-accent focus-visible:ring-offset-2"
              >
                {submitting ? (
                  <>
                    <div
                      className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"
                      aria-hidden="true"
                    />
                    <span>{isSignUp ? "Creating workspace..." : "Signing in..."}</span>
                  </>
                ) : (
                  <>
                    <span>{isSignUp ? "Create workspace" : "Sign in"}</span>
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </>
                )}
              </button>
            </form>

            {/* Mode Switch Link */}
            <div className="mt-5 pt-5 border-t border-crm-border text-center text-[13px] text-crm-textSecondary">
              {isSignUp ? "Already have an account? " : "New to NextCRM? "}
              <button
                type="button"
                onClick={() => {
                  setIsSignUp((prev) => !prev);
                  setError(null);
                }}
                className="font-medium text-crm-accent hover:text-crm-accentHover underline underline-offset-4 rounded-sm transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-crm-accent focus-visible:ring-offset-2"
              >
                {isSignUp ? "Sign in" : "Create a workspace"}
              </button>
            </div>
          </div>

          {/* Security Footer */}
          <div className="mt-5 flex items-center justify-center gap-2 text-[13px] text-crm-textSecondary text-center">
            <Lock className="w-3.5 h-3.5 text-crm-accent flex-shrink-0" aria-hidden="true" />
            <span>Your data is encrypted and kept separate for each workspace.</span>
          </div>
        </div>
      </main>
    </div>
  );
};
