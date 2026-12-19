import { Suspense } from "react";
import { RouteLoader } from "@/components/layout/ProtectedRoute";
import { LoginView } from "./LoginView";
export const metadata = {
    title: "Sign in",
    description: "Sign in to your SpareLink factory or supplier workspace.",
};
export default function LoginPage() {
    return (<Suspense fallback={<RouteLoader label="Loading sign in…"/>}>
      <LoginView />
    </Suspense>);
}
