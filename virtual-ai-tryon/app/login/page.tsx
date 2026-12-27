"use client";

import React, { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { FiEye, FiEyeOff, FiArrowUpRight } from "react-icons/fi";

import {
  AuthUser,
  fetchCurrentUser,
  getStoredUser,
  loginUser,
  logoutUser,
  registerUser,
  syncSessionWithServerBoot,
} from "@/utils/auth";

import Container from "@/components/ui/Container";
import SectionHeading from "@/components/ui/SectionHeading";
import Reveal from "@/components/ui/Reveal";
import { Button } from "@/components/ui/button";
import { gsap, useGSAP } from "@/lib/gsap";

type AuthMode = "login" | "register";

export default function LoginPage() {
  const router = useRouter();
  const pageRef = useRef<HTMLElement>(null);

  const [mode, setMode] = useState<AuthMode>("login");
  const [showPassword, setShowPassword] = useState(false);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [activeUser, setActiveUser] = useState<AuthUser | null>(null);

  // Read the redirect parameter during initial state initialization.
  const [redirectTo] = useState<string | null>(() => {
    if (typeof window === "undefined") return null;

    const params = new URLSearchParams(window.location.search);
    const nextPath = params.get("redirect");

    // Only permit internal relative redirects.
    return nextPath && nextPath.startsWith("/") ? nextPath : null;
  });

  function clearFormFields() {
    setName("");
    setEmail("");
    setPassword("");
    setShowPassword(false);
  }

  // Preserve the original session initialization behavior.
  useEffect(() => {
    let isActive = true;

    async function initSession() {
      const hasValidBootSession = await syncSessionWithServerBoot();

      if (!isActive) return;

      if (!hasValidBootSession) {
        setActiveUser(null);
        return;
      }

      const cached = getStoredUser();

      if (cached) {
        setActiveUser(cached);
      }

      const fresh = await fetchCurrentUser();

      if (!isActive) return;

      setActiveUser(fresh);
    }

    initSession();

    return () => {
      isActive = false;
    };
  }, []);

  // Animate the Polaroid lookbook and form fields.
  useGSAP(
    () => {
      const reducedMotion = window.matchMedia(
        "(prefers-reduced-motion: reduce)",
      ).matches;

      if (reducedMotion) return;

      const timeline = gsap.timeline({
        defaults: {
          ease: "power3.out",
        },
      });

      timeline.fromTo(
        ".polaroid-anim",
        {
          autoAlpha: 0,
          y: 18,
        },
        {
          autoAlpha: 1,
          y: 0,
          duration: 0.65,
          stagger: 0.12,
        },
      );

      timeline.fromTo(
        ".auth-field",
        {
          autoAlpha: 0,
          y: 10,
        },
        {
          autoAlpha: 1,
          y: 0,
          duration: 0.42,
          stagger: 0.08,
        },
        "-=0.35",
      );

      timeline.fromTo(
        ".auth-submit-btn",
        {
          autoAlpha: 0,
          y: 8,
        },
        {
          autoAlpha: 1,
          y: 0,
          duration: 0.38,
        },
        "-=0.15",
      );
    },
    {
      scope: pageRef,
      dependencies: [mode],
      revertOnUpdate: true,
    },
  );

  function getDestination(user: AuthUser): string {
    if (redirectTo) return redirectTo;

    return user.role === "admin" ? "/admin" : "/";
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    setErrorMsg(null);
    setSubmitting(true);

    try {
      const authData =
        mode === "login"
          ? await loginUser(email, password)
          : await registerUser(name, email, password);

      clearFormFields();
      setActiveUser(authData.user);

      router.push(getDestination(authData.user));
      router.refresh();
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : "Something went wrong. Please try again.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  function handleSwitchMode(nextMode: AuthMode) {
    setMode(nextMode);
    setErrorMsg(null);
    clearFormFields();
  }

  function handleSignOut() {
    logoutUser();
    setActiveUser(null);
    setErrorMsg(null);
    clearFormFields();
  }

  return (
    <main ref={pageRef} className="auth-page">
      <Container size="wide">
        <div className="auth-layout">
          {/* Authentication panel (left on desktop, floating overlap card below hero on mobile) */}
          <section className="auth-form-panel">
            <Reveal
              delay={0.06}
              duration={0.75}
              distance={14}
              className="auth-card-reveal"
            >
              <div className="auth-card">
                <header className="auth-header">
                  <SectionHeading
                    eyebrow="YOUR PERSONAL SPACE"
                    title={
                      mode === "login"
                        ? "Welcome back."
                        : "Create your account."
                    }
                    description={
                      mode === "login"
                        ? "Sign in to access your saved looks and try-on workflow."
                        : "Join us to save outfits, explore styles, and create your own wardrobe."
                    }
                    align="start"
                  />
                </header>

                {/* Existing authenticated session */}
                {activeUser && (
                  <div className="auth-session-banner">
                    <div className="auth-session-indicator" />

                    <div className="auth-session-info">
                      <p className="auth-session-name">
                        Signed in as {activeUser.name}
                      </p>

                      <p className="auth-session-meta">
                        {activeUser.email} · {activeUser.role}
                      </p>
                    </div>

                    <div className="auth-session-actions">
                      <Button
                        type="button"
                        size="sm"
                        onClick={() => router.push(getDestination(activeUser))}
                      >
                        Continue
                        <FiArrowUpRight aria-hidden="true" />
                      </Button>

                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={handleSignOut}
                      >
                        Sign out
                      </Button>
                    </div>
                  </div>
                )}

                {/* Sign in / Sign up tabs */}
                <div
                  className="auth-tabs"
                  role="tablist"
                  aria-label="Authentication mode"
                >
                  <button
                    type="button"
                    role="tab"
                    id="auth-tab-login"
                    aria-selected={mode === "login"}
                    aria-controls="auth-form"
                    onClick={() => handleSwitchMode("login")}
                    className={`auth-tab ${mode === "login" ? "active" : ""}`}
                  >
                    Sign In
                  </button>

                  <button
                    type="button"
                    role="tab"
                    id="auth-tab-register"
                    aria-selected={mode === "register"}
                    aria-controls="auth-form"
                    onClick={() => handleSwitchMode("register")}
                    className={`auth-tab ${
                      mode === "register" ? "active" : ""
                    }`}
                  >
                    Create Account
                  </button>
                </div>

                {/* API and authentication errors */}
                {errorMsg && (
                  <div
                    role="alert"
                    aria-live="assertive"
                    className="auth-error"
                  >
                    <span className="auth-error-indicator" />
                    {errorMsg}
                  </div>
                )}

                {/* Authentication form */}
                <form
                  id="auth-form"
                  onSubmit={handleSubmit}
                  className="auth-form"
                  noValidate={false}
                >
                  {mode === "register" && (
                    <div className="auth-field">
                      <label htmlFor="auth-name" className="auth-label">
                        Full Name
                      </label>

                      <input
                        id="auth-name"
                        type="text"
                        required
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="Enter your full name"
                        autoComplete="name"
                        className="auth-input"
                      />
                    </div>
                  )}

                  <div className="auth-field">
                    <label htmlFor="auth-email" className="auth-label">
                      Email Address
                    </label>

                    <input
                      id="auth-email"
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      autoComplete="email"
                      className="auth-input"
                    />
                  </div>

                  <div className="auth-field">
                    <label htmlFor="auth-password" className="auth-label">
                      Password
                    </label>

                    <div className="auth-password-wrapper">
                      <input
                        id="auth-password"
                        name={`${mode}_password`}
                        type={showPassword ? "text" : "password"}
                        required
                        minLength={6}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Minimum 6 characters"
                        autoComplete="new-password"
                        className="auth-input auth-password-input"
                      />

                      <button
                        type="button"
                        onClick={() => setShowPassword((prev) => !prev)}
                        aria-label={
                          showPassword ? "Hide password" : "Show password"
                        }
                        aria-pressed={showPassword}
                        className="auth-password-toggle"
                      >
                        {showPassword ? (
                          <FiEyeOff aria-hidden="true" />
                        ) : (
                          <FiEye aria-hidden="true" />
                        )}
                      </button>
                    </div>
                  </div>

                  <Button
                    type="submit"
                    disabled={submitting}
                    className="auth-submit-btn"
                    size="lg"
                  >
                    {submitting
                      ? mode === "login"
                        ? "Signing in..."
                        : "Creating account..."
                      : mode === "login"
                        ? "Sign In"
                        : "Create Account"}

                    {!submitting && <FiArrowUpRight aria-hidden="true" />}
                  </Button>
                </form>

                <p className="auth-bottom-note">
                  {mode === "login"
                    ? "Your personal style journey continues here."
                    : "Start building a wardrobe that feels like you."}
                </p>
              </div>
            </Reveal>
          </section>

          {/* Polaroid fan on desktop / Hero + overlapping Polaroid on mobile */}
          <section
            className="auth-polaroid-stage"
            aria-label="Curated lookbook previews"
          >
            {/* Top-left angled Polaroid (desktop) */}
            <figure className="polaroid-frame polaroid-top polaroid-anim">
              <div className="polaroid-media">
                <Image
                  src="/images/login-lookbook-2.png"
                  alt="Curated menswear outfit in camel coat and knit sweater"
                  fill
                  sizes="(max-width: 960px) 40vw, 240px"
                  className="polaroid-img"
                />
              </div>
              <figcaption className="polaroid-caption polaroid-pill">
                Curated Outfit #04
              </figcaption>
            </figure>

            {/* Right angled editorial note card (desktop) */}
            <aside className="polaroid-note polaroid-anim">
              <p className="polaroid-note-text">
                Explore your style, experiment with new looks, and discover
                outfits that feel like you.
              </p>
              <span className="polaroid-note-brand">VIRTUAL AI</span>
            </aside>

            {/* Bottom overlapping Polaroid (desktop) / Hero backdrop (mobile) */}
            <figure className="polaroid-frame polaroid-bottom polaroid-anim">
              <div className="polaroid-media">
                <Image
                  src="/images/login-lookbook-1.png"
                  alt="Editorial lookbook outfit in camel coat and tailored trousers"
                  fill
                  sizes="(max-width: 960px) 100vw, 275px"
                  className="polaroid-img"
                />
              </div>
              <figcaption className="polaroid-caption polaroid-headline">
                Find your <span>perfect fit.</span>
              </figcaption>
            </figure>
          </section>
        </div>
      </Container>
    </main>
  );
}