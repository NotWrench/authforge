"use client";

import { AlertCircle, ShieldCheck } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  changePassword,
  dashboard,
  login,
  logout,
  me,
  register,
  type User,
} from "@/lib/api";

type AuthMode = "login" | "register";

export default function Page() {
  const [authMode, setAuthMode] = useState<AuthMode>("login");
  const [loading, setLoading] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [dashboardMessage, setDashboardMessage] = useState("");
  const [error, setError] = useState("");

  const [loginForm, setLoginForm] = useState({
    email: "",
    password: "",
    remember: true,
  });
  const [registerForm, setRegisterForm] = useState({
    username: "",
    email: "",
    password: "",
    confirmPassword: "",
  });
  const [passwordForm, setPasswordForm] = useState({
    currentPassword: "",
    newPassword: "",
    confirmNewPassword: "",
  });

  useEffect(() => {
    const bootstrap = async () => {
      try {
        const profile = await me();
        setUser(profile.user);
        const dash = await dashboard();
        setDashboardMessage(dash.message);
      } catch {
        setUser(null);
      }
    };
    void bootstrap();
  }, []);

  const handleLogin = async (event: React.FormEvent) => {
    event.preventDefault();
    setLoading(true);
    setError("");

    try {
      const result = await login(loginForm);
      setUser(result.user);
      const dash = await dashboard();
      setDashboardMessage(dash.message);
      toast.success("Signed in successfully");
    } catch (err) {
      setError((err as Error).message);
      toast.error((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (event: React.FormEvent) => {
    event.preventDefault();
    setLoading(true);
    setError("");

    try {
      await register(registerForm);
      toast.success("Account created. Please sign in.");
      setAuthMode("login");
      setRegisterForm({
        username: "",
        email: "",
        password: "",
        confirmPassword: "",
      });
    } catch (err) {
      setError((err as Error).message);
      toast.error((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    setLoading(true);
    try {
      await logout();
      setUser(null);
      setDashboardMessage("");
      setPasswordForm({
        currentPassword: "",
        newPassword: "",
        confirmNewPassword: "",
      });
      toast.success("Signed out");
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const handlePasswordChange = async (event: React.FormEvent) => {
    event.preventDefault();
    setLoading(true);
    setError("");

    try {
      await changePassword(passwordForm);
      setPasswordForm({
        currentPassword: "",
        newPassword: "",
        confirmNewPassword: "",
      });
      toast.success("Password updated");
    } catch (err) {
      setError((err as Error).message);
      toast.error((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="mx-auto flex min-h-svh w-full max-w-6xl flex-col gap-6 p-6">
      <header className="relative flex items-center justify-end h-16 px-4">
        <h1 className="absolute left-1/2 -translate-x-1/2 text-2xl font-semibold tracking-tight">
          AuthForge
        </h1>
        {user && (
          <Button disabled={loading} onClick={handleLogout} variant="secondary">
            Logout
          </Button>
        )}
      </header>

      {error ? (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertTitle>Request Failed</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      ) : null}

      {!user ? (
        <section className="mx-auto w-full max-w-xl">
          <Card>
            <CardHeader>
              <CardTitle>
                {authMode === "login" ? "Sign In" : "Create Account"}
              </CardTitle>
              <CardDescription>
                {authMode === "login"
                  ? "Use your existing credentials to continue."
                  : "Create an account to get started."}
              </CardDescription>
            </CardHeader>
            <CardContent>
              {authMode === "login" ? (
                <>
                  <form className="space-y-4" onSubmit={handleLogin}>
                    <div className="space-y-2">
                      <Label htmlFor="login-email">Email</Label>
                      <Input
                        id="login-email"
                        onChange={(event) =>
                          setLoginForm((prev) => ({
                            ...prev,
                            email: event.target.value,
                          }))
                        }
                        required
                        type="email"
                        value={loginForm.email}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="login-password">Password</Label>
                      <Input
                        id="login-password"
                        onChange={(event) =>
                          setLoginForm((prev) => ({
                            ...prev,
                            password: event.target.value,
                          }))
                        }
                        required
                        type="password"
                        value={loginForm.password}
                      />
                    </div>
                    <div className="flex items-center gap-2">
                      <Checkbox
                        checked={loginForm.remember}
                        id="remember"
                        onCheckedChange={(checked) =>
                          setLoginForm((prev) => ({
                            ...prev,
                            remember: Boolean(checked),
                          }))
                        }
                      />
                      <Label htmlFor="remember">Remember me</Label>
                    </div>
                    <Button className="w-full" disabled={loading} type="submit">
                      Sign In
                    </Button>
                  </form>

                  <p className="mt-4 text-center text-sm text-muted-foreground">
                    Don&apos;t have an account?{" "}
                    <button
                      className="font-medium text-primary hover:underline"
                      onClick={() => setAuthMode("register")}
                      type="button"
                    >
                      Create one
                    </button>
                  </p>
                </>
              ) : (
                <>
                  <form className="space-y-4" onSubmit={handleRegister}>
                    <div className="space-y-2">
                      <Label htmlFor="register-username">Username</Label>
                      <Input
                        id="register-username"
                        onChange={(event) =>
                          setRegisterForm((prev) => ({
                            ...prev,
                            username: event.target.value,
                          }))
                        }
                        required
                        value={registerForm.username}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="register-email">Email</Label>
                      <Input
                        id="register-email"
                        onChange={(event) =>
                          setRegisterForm((prev) => ({
                            ...prev,
                            email: event.target.value,
                          }))
                        }
                        required
                        type="email"
                        value={registerForm.email}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="register-password">Password</Label>
                      <Input
                        id="register-password"
                        onChange={(event) =>
                          setRegisterForm((prev) => ({
                            ...prev,
                            password: event.target.value,
                          }))
                        }
                        required
                        type="password"
                        value={registerForm.password}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="register-confirm">Confirm Password</Label>
                      <Input
                        id="register-confirm"
                        onChange={(event) =>
                          setRegisterForm((prev) => ({
                            ...prev,
                            confirmPassword: event.target.value,
                          }))
                        }
                        required
                        type="password"
                        value={registerForm.confirmPassword}
                      />
                    </div>
                    <Button className="w-full" disabled={loading} type="submit">
                      Create Account
                    </Button>
                  </form>

                  <p className="mt-4 text-center text-sm text-muted-foreground">
                    Already have an account?{" "}
                    <button
                      className="font-medium text-primary hover:underline"
                      onClick={() => setAuthMode("login")}
                      type="button"
                    >
                      Sign in
                    </button>
                  </p>
                </>
              )}
            </CardContent>
          </Card>
        </section>
      ) : (
        <section className="grid gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <ShieldCheck className="h-5 w-5 text-primary" /> Dashboard
              </CardTitle>
              <CardDescription>
                {dashboardMessage || "Session is active."}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-2 text-sm">
              <p>
                <span className="font-medium">Username:</span> {user.username}
              </p>
              <p>
                <span className="font-medium">Email:</span> {user.email}
              </p>
              <p>
                <span className="font-medium">Member Since:</span>{" "}
                {user.created_at}
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Change Password</CardTitle>
              <CardDescription>
                Rotate your credentials securely.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form className="space-y-4" onSubmit={handlePasswordChange}>
                <div className="space-y-2">
                  <Label htmlFor="current-password">Current Password</Label>
                  <Input
                    id="current-password"
                    onChange={(event) =>
                      setPasswordForm((prev) => ({
                        ...prev,
                        currentPassword: event.target.value,
                      }))
                    }
                    required
                    type="password"
                    value={passwordForm.currentPassword}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="new-password">New Password</Label>
                  <Input
                    id="new-password"
                    onChange={(event) =>
                      setPasswordForm((prev) => ({
                        ...prev,
                        newPassword: event.target.value,
                      }))
                    }
                    required
                    type="password"
                    value={passwordForm.newPassword}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="confirm-new-password">
                    Confirm New Password
                  </Label>
                  <Input
                    id="confirm-new-password"
                    onChange={(event) =>
                      setPasswordForm((prev) => ({
                        ...prev,
                        confirmNewPassword: event.target.value,
                      }))
                    }
                    required
                    type="password"
                    value={passwordForm.confirmNewPassword}
                  />
                </div>
                <Button className="w-full" disabled={loading} type="submit">
                  Update Password
                </Button>
              </form>
            </CardContent>
          </Card>
        </section>
      )}
    </main>
  );
}
