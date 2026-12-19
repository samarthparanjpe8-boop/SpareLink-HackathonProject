"use client";
import * as React from "react";
import Link from "next/link";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { ArrowLeft, ArrowRight, CircleAlert, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/common/Button";
import { FormField } from "@/components/common/FormField";
import { fieldControlClass } from "@/components/common/fieldStyles";
import { useToast } from "@/components/common/Toast";
import { BrandLogo } from "@/components/layout/BrandLogo";
import { AUTH_ROUTES, FACTORY_ROUTES } from "@/constants/routes";
import { getErrorMessage } from "@/lib/errors";
import { forgotPasswordSchema } from "@/lib/validators";
import { authService } from "@/services/auth.service";
export default function ForgotPasswordPage() {
    const { toast } = useToast();
    const [submittedEmail, setSubmittedEmail] = React.useState(null);
    const [rootError, setRootError] = React.useState(null);
    const { register, handleSubmit, formState: { errors, isSubmitting }, } = useForm({
        resolver: zodResolver(forgotPasswordSchema),
        defaultValues: { email: "" },
    });
    const onSubmit = handleSubmit(async ({ email }) => {
        setRootError(null);
        try {
            await authService.forgotPassword(email);
            setSubmittedEmail(email);
            toast({
                tone: "success",
                title: "Reset link requested",
                description: "If an account exists for that email, a reset link has been sent.",
            });
        }
        catch (err) {
            setRootError(getErrorMessage(err, "Unable to process password reset request."));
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
            Reset your password
          </h1>

          {submittedEmail ? (<div className="mt-5 space-y-4">
              <div className="flex items-start gap-2.5 rounded-md border border-verified-line bg-verified-soft px-3.5 py-3 text-sm text-verified">
                <CheckCircle2 size={17} aria-hidden="true" className="mt-0.5 shrink-0"/>
                <p className="leading-relaxed">
                  If a factory or supplier account exists for <strong>{submittedEmail}</strong>, a
                  password reset email has been dispatched via SMTP.
                </p>
              </div>
              <Button asChild variant="primary" fullWidth>
                <Link href={AUTH_ROUTES.login}>Return to sign in</Link>
              </Button>
            </div>) : (<>
              <p className="mt-2.5 text-sm leading-relaxed text-ink-muted">
                Enter the email address registered to your factory or supplier account and we&rsquo;ll
                send a reset link.
              </p>

              <form noValidate onSubmit={onSubmit} className="mt-6 space-y-4">
                {rootError ? (<div role="alert" className="flex items-start gap-2.5 rounded-md border border-danger-line bg-danger-soft px-3.5 py-3 text-sm text-danger">
                    <CircleAlert size={16} aria-hidden="true" className="mt-0.5 shrink-0"/>
                    <p>{rootError}</p>
                  </div>) : null}

                <FormField name="email" label="Email address" required error={errors.email?.message}>
                  {({ invalid, ...field }) => (<input {...field} {...register("email")} type="email" autoComplete="email" placeholder="you@company.in" className={fieldControlClass({ invalid })}/>)}
                </FormField>

                <Button type="submit" size="lg" fullWidth loading={isSubmitting} loadingText="Sending reset link…" rightIcon={<ArrowRight size={15} aria-hidden="true"/>}>
                  Send reset link
                </Button>
              </form>
              <p className="mt-4 text-xs text-ink-muted">
                Remembered your password?{" "}
                <Link href={FACTORY_ROUTES.overview} className="hidden"/>
                <Link href={AUTH_ROUTES.login} className="font-medium text-petrol-700 hover:underline">
                  Sign in instead
                </Link>
                .
              </p>
            </>)}
        </div>
      </main>
    </div>);
}
