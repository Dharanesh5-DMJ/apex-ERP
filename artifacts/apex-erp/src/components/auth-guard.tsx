import React from "react";
import { useAuth } from "@/lib/auth-context";
import { Redirect } from "wouter";
import { Loader2 } from "lucide-react";

export function AuthGuard({
  children,
  roles,
  redirectTo,
}: {
  children: React.ReactNode;
  roles?: string[];
  redirectTo?: string;
}) {
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!user) {
    return <Redirect to={redirectTo ?? "/login"} />;
  }

  if (roles && !roles.includes(user.role)) {
    return <Redirect to={user.role === "CUSTOMER" ? "/store" : "/dashboard"} />;
  }

  return <>{children}</>;
}
