import React, { useState, useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { ApiError } from "../lib/api";
import { AlertCircle, ArrowRight, Eye, EyeOff } from "lucide-react";

const BENEFITS = [
  {
    number: "01",
    text: "Recover abandoned carts automatically",
  },
  {
    number: "02",
    text: "Send campaigns to opted-in customers",
  },
  {
    number: "03",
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
      <aside className="hidden lg:flex lg:w-[45%] relative overflow-hidden bg-gradient-to-br from-crm-accent to-crm-accentHover text-white p-8 xl:p-14 flex-col justify-between gap-6">
        {/* CSS-only subtle dot-grid background */}
        <div
          aria-hidden="true"
          className="absolute inset-0 crm-dot-grid opacity-70 pointer-events-none"
        />

        {/* Wordmark */}
        <div className="relative z-10">
          <span className="font-heading font-bold text-2xl tracking-tight text-white">
            Next<span className="text-crm-accentLight">CRM</span>
          </span>
        </div>

        {/* Core Value Proposition */}
        <div className="relative z-10 max-w-md space-y-6 my-auto">
          <div className="space-y-3 crm-animate-fade-up">
            <h1 className="font-heading font-bold text-3xl xl:text-[2.5rem] leading-[1.1] tracking-tight text-white">
              Win back abandoned carts on{" "}
              <span className="text-crm-chatHighlight">WhatsApp</span>
            </h1>
            <p className="text-sm leading-relaxed text-white/80">
              Turn missed checkouts into completed orders with automated reminders and one shared team inbox.
            </p>
          </div>

          <ul className="space-y-3">
            {BENEFITS.map(({ number, text }) => (
              <li key={number} className="flex items-baseline gap-3.5 text-sm text-white/90">
                <span className="font-heading font-bold text-lg tracking-tight text-crm-accentLight w-7 flex-shrink-0">
                  {number}
                </span>
                <span>{text}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Decorative WhatsApp-style Chat Preview Card */}
        <div
          aria-hidden="true"
          className="relative z-10 max-w-md rounded-xl bg-white/10 border border-white/15 backdrop-blur-sm p-4 space-y-3"
        >
          <div className="flex items-center justify-between pb-2.5 border-b border-white/10">
            <div className="min-w-0">
              <div className="text-[13px] font-medium text-white leading-tight truncate">
                Sample Store
              </div>
              <div className="text-[13px] text-white/75 leading-tight truncate">
                Cart reminder preview
              </div>
            </div>
          </div>

          <div className="space-y-2.5 px-1">
            <div className="crm-animate-bubble-1 crm-bubble-out relative ml-auto max-w-[88%] rounded-2xl rounded-tr-none bg-crm-chat border border-crm-chatBorder px-3.5 py-2.5 text-[13px] leading-snug text-crm-text shadow-sm">
              <p>
                You left items in your cart at Sample Store. Want us to hold them for you?
              </p>
              <div className="mt-2 pt-2 border-t border-crm-chatBorder text-center font-medium text-crm-accent">
                Send my checkout link
              </div>
            </div>

            <div className="crm-animate-bubble-2 crm-bubble-in relative mr-auto max-w-[78%] rounded-2xl rounded-tl-none bg-white px-3.5 py-2 text-[13px] leading-snug text-crm-text shadow-sm">
              <p>Yes, send my checkout link</p>
            </div>

            <div className="crm-animate-bubble-3 crm-bubble-out relative ml-auto max-w-[85%] rounded-2xl rounded-tr-none bg-crm-chat border border-crm-chatBorder px-3.5 py-2 text-[13px] leading-snug text-crm-text shadow-sm">
              <p>Your cart is saved and ready whenever you want to finish.</p>
            </div>
          </div>
        </div>
      </aside>

      {/* Right Form Column */}
      <main className="flex-1 flex flex-col justify-center items-center px-5 py-10 sm:px-8">
        <div className="w-full max-w-[400px]">
          {/* Compact Brand Wordmark (< 1024px) */}
          <div className="mb-7 lg:hidden">
            <span className="font-heading font-bold text-2xl tracking-tight text-crm-text">
              Next<span className="text-crm-accent">CRM</span>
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
          <p className="mt-5 text-[13px] text-crm-textSecondary text-center">
            Your data is encrypted and kept separate for each workspace.
          </p>
        </div>
      </main>
    </div>
  );
};
