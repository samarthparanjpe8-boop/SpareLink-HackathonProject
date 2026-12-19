"use client";
import * as React from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { ArrowLeft, ArrowRight, CheckCircle2, CircleAlert } from "lucide-react";
import { Button } from "@/components/common/Button";
import { FormField } from "@/components/common/FormField";
import { fieldControlClass } from "@/components/common/fieldStyles";
import { useToast } from "@/components/common/Toast";
import { BrandLogo } from "@/components/layout/BrandLogo";
import { AUTH_ROUTES } from "@/constants/routes";
import { getErrorMessage } from "@/lib/errors";
import { resetPasswordSchema } from "@/lib/validators";
import { authService } from "@/services/auth.service";
function ResetPasswordContent() {
    const params = useParams();
    const token = Array.isArray(params.token) ? params.token[0] : params.token;
    const { toast } = useToast();
    const [done, setDone] = React.useState(false);
    const [rootError, setRootError] = React.useState(null);
    const { register, handleSubmit, formState: { errors, isSubmitting }, } = useForm({
        resolver: zodResolver(resetPasswordSchema),
        defaultValues: { password: "", confirmPassword: "" },
    });
    const onSubmit = handleSubmit(async ({ password }) => {
        if (!token) {
            setRootError("Reset token is missing from the link.");
            return;
        }
        setRootError(null);
        try {
            await authService.resetPassword(token, password);
            setDone(true);
            toast({
                tone: "success",
                title: "Password updated",
                description: "You can now sign in with your new password.",
            });
        }
        catch (err) {
            setRootError(getErrorMessage(err, "This reset link is invalid or has expired."));
        }
    });
    return (<div className="flex min-h-dvh flex-col bg-paper">
      <header className="flex items-center justify-between px-5 py-5 sm:px-8">
        <Link href="/" aria-label="SpareLink home">
          <BrandLogo />
        </Link>
        <Link href={AUTH_ROUTES.login} className="inline-flex items-center gap-1.5 text-sm font-medium text-ink-muted hover:text-ink hover:underline">
          <ArrowLeft size={14} aria-hidden="true"/>
          Back to sign in
        </Link>
      </header>

      <main id="main-content" className="flex flex-1 items-center justify-center px-5 pb-16">
        <div className="w-full max-w-[26rem] rounded-lg border border-line bg-paper-raised p-6 shadow-card sm:p-8">
          <p className="spec-label text-petrol-700">Account recovery</p>
          <h1 className="mt-1.5 font-display text-display-sm font-bold leading-none text-ink">
            Choose a new password
          </h1>

          {done ? (<div className="mt-5 space-y-4">
              <div className="flex items-start gap-2.5 rounded-md border border-verified-line bg-verified-soft px-3.5 py-3 text-sm text-verified">
                <CheckCircle2 size={17} aria-hidden="true" className="mt-0.5 shrink-0"/>
                <p>Your password has been reset successfully. Sign in to access your workspace.</p>
              </div>
              <Button asChild variant="primary" fullWidth>
                <Link href={AUTH_ROUTES.login}>Sign in now</Link>
              </Button>
            </div>) : (<form noValidate onSubmit={onSubmit} className="mt-6 space-y-4">
              {rootError ? (<div role="alert" className="flex items-start gap-2.5 rounded-md border border-danger-line bg-danger-soft px-3.5 py-3 text-sm text-danger">
                  <CircleAlert size={16} aria-hidden="true" className="mt-0.5 shrink-0"/>
                  <p>{rootError}</p>
                </div>) : null}

              <FormField name="password" label="New password" required error={errors.password?.message}>
                {({ invalid, ...field }) => (<input {...field} {...register("password")} type="password" autoComplete="new-password" placeholder="At least 8 chars with letter & number" className={fieldControlClass({ invalid })}/>)}
              </FormField>

              <FormField name="confirmPassword" label="Confirm password" required error={errors.confirmPassword?.message}>
                {({ invalid, ...field }) => (<input {...field} {...register("confirmPassword")} type="password" autoComplete="new-password" placeholder="Re-enter password" className={fieldControlClass({ invalid })}/>)}
              </FormField>

              <Button type="submit" size="lg" fullWidth loading={isSubmitting} loadingText="Updating password…" rightIcon={<ArrowRight size={15} aria-hidden="true"/>}>
                Save new password
              </Button>
            </form>)}
        </div>
      </main>
    </div>);
}
export default function ResetPasswordPage() {
    return (<React.Suspense fallback={<div className="min-h-dvh bg-paper"/>}>
      <ResetPasswordContent />
    </React.Suspense>);
}
