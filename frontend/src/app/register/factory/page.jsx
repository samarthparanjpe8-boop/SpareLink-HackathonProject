"use client";
import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, Check, CircleAlert, MapPin } from "lucide-react";
import { TagListInput } from "@/components/auth/TagListInput";
import { Button } from "@/components/common/Button";
import { FormField } from "@/components/common/FormField";
import { fieldControlClass } from "@/components/common/fieldStyles";
import { useToast } from "@/components/common/Toast";
import { BrandLogo } from "@/components/layout/BrandLogo";
import { AUTH_ROUTES, FACTORY_ROUTES } from "@/constants/routes";
import { getErrorMessage } from "@/lib/errors";
import { resolveIcon } from "@/lib/iconMap";
import { factoryRegistrationSchema } from "@/lib/validators";
import { useAuth } from "@/providers/AuthProvider";
import { industryService } from "@/services/industry.service";
export default function RegisterFactoryPage() {
    const router = useRouter();
    const { toast } = useToast();
    const { registerFactory } = useAuth();
    const [step, setStep] = React.useState(1);
    const [industries, setIndustries] = React.useState([]);
    const [loadingIndustries, setLoadingIndustries] = React.useState(true);
    const [submitting, setSubmitting] = React.useState(false);
    const [rootError, setRootError] = React.useState(null);
    const [fieldErrors, setFieldErrors] = React.useState({});
    // Step 1 — Account & plant details
    const [name, setName] = React.useState("");
    const [email, setEmail] = React.useState("");
    const [phone, setPhone] = React.useState("");
    const [password, setPassword] = React.useState("");
    const [confirmPassword, setConfirmPassword] = React.useState("");
    const [companyName, setCompanyName] = React.useState("");
    const [description, setDescription] = React.useState("");
    // Step 2 — Industry & machinery
    const [selectedIndustries, setSelectedIndustries] = React.useState([]);
    const [machinery, setMachinery] = React.useState([]);
    // Step 3 — Location (explicit coordinates; never fabricated)
    const [address, setAddress] = React.useState("");
    const [city, setCity] = React.useState("");
    const [state, setState] = React.useState("");
    const [pinCode, setPinCode] = React.useState("");
    const [latInput, setLatInput] = React.useState("");
    const [lngInput, setLngInput] = React.useState("");
    const [locating, setLocating] = React.useState(false);
    React.useEffect(() => {
        industryService
            .listIndustries()
            .then(setIndustries)
            .catch(() => setRootError("Could not load industry verticals from API."))
            .finally(() => setLoadingIndustries(false));
    }, []);
    const toggleIndustry = (id) => {
        setSelectedIndustries((prev) => (prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]));
    };
    const machinerySuggestions = React.useMemo(() => {
        const selectedDocs = industries.filter((ind) => selectedIndustries.includes(ind._id));
        return Array.from(new Set(selectedDocs.flatMap((ind) => ind.relevantMachinery))).slice(0, 8);
    }, [industries, selectedIndustries]);
    const handleUseLocation = () => {
        if (!navigator.geolocation) {
            toast({ tone: "warning", title: "Geolocation unavailable", description: "Enter latitude and longitude manually." });
            return;
        }
        setLocating(true);
        navigator.geolocation.getCurrentPosition((pos) => {
            setLatInput(pos.coords.latitude.toFixed(6));
            setLngInput(pos.coords.longitude.toFixed(6));
            setLocating(false);
        }, () => {
            toast({
                tone: "warning",
                title: "Location permission denied",
                description: "Enter your plant coordinates manually.",
            });
            setLocating(false);
        });
    };
    const handleSubmit = async (e) => {
        e.preventDefault();
        setRootError(null);
        setFieldErrors({});
        const lng = Number(lngInput);
        const lat = Number(latInput);
        if (!lngInput.trim() || !latInput.trim() || !Number.isFinite(lng) || !Number.isFinite(lat)) {
            setFieldErrors({ coordinates: "Enter valid numeric latitude and longitude for your plant." });
            return;
        }
        const parsed = factoryRegistrationSchema.safeParse({
            name,
            email,
            phone,
            password,
            confirmPassword,
            companyName,
            description,
            industries: selectedIndustries,
            machinery,
            address,
            city,
            state,
            pinCode,
            coordinates: [lng, lat],
        });
        if (!parsed.success) {
            const nextErrors = {};
            for (const issue of parsed.error.issues) {
                const key = String(issue.path[0] ?? "form");
                if (!nextErrors[key])
                    nextErrors[key] = issue.message;
            }
            setFieldErrors(nextErrors);
            setRootError("Please review the highlighted fields before submitting.");
            return;
        }
        setSubmitting(true);
        try {
            const { confirmPassword: _cp, ...payload } = parsed.data;
            void _cp;
            await registerFactory(payload);
            toast({
                tone: "success",
                title: "Factory account created",
                description: "Opening your industry-tailored workspace.",
            });
            router.replace(FACTORY_ROUTES.overview);
        }
        catch (err) {
            setRootError(getErrorMessage(err, "Registration failed. Please verify your details."));
        }
        finally {
            setSubmitting(false);
        }
    };
    return (<div className="flex min-h-dvh flex-col bg-paper">
      <header className="flex items-center justify-between border-b border-line bg-paper-raised px-5 py-4 sm:px-8">
        <Link href="/" aria-label="SpareLink home">
          <BrandLogo />
        </Link>
        <Link href={AUTH_ROUTES.login} className="inline-flex items-center gap-1.5 text-sm font-medium text-ink-muted hover:text-ink hover:underline">
          <ArrowLeft size={14} aria-hidden="true"/>
          Already registered? Sign in
        </Link>
      </header>

      <main id="main-content" className="mx-auto w-full max-w-3xl flex-1 px-4 py-10 sm:px-6">
        <div className="mb-6">
          <p className="spec-label text-petrol-700">Factory registration</p>
          <h1 className="mt-1.5 font-display text-display-sm font-bold text-ink">
            Set up your plant procurement workspace
          </h1>
          <p className="mt-2 text-sm text-ink-muted">
            Select your industry verticals so search, suppliers, analytics and AI forecasting adapt
            to the machines your plant runs.
          </p>
        </div>

        <ol className="mb-6 grid grid-cols-3 gap-2">
          {[
            { num: 1, label: "Account & company" },
            { num: 2, label: "Industries & machinery" },
            { num: 3, label: "Plant location" },
        ].map((item) => {
            const active = step === item.num;
            const done = step > item.num;
            return (<li key={item.num} className={`flex items-center gap-2 rounded-sm border px-3 py-2 text-xs font-medium ${active
                    ? "border-petrol-600 bg-petrol-50 text-petrol-800"
                    : done
                        ? "border-verified-line bg-verified-soft text-verified"
                        : "border-line bg-paper-raised text-ink-muted"}`}>
                <span className="font-mono text-2xs font-semibold">
                  {done ? <Check size={13} aria-hidden="true"/> : `0${item.num}`}
                </span>
                <span className="truncate">{item.label}</span>
              </li>);
        })}
        </ol>

        <form onSubmit={handleSubmit} className="rounded-lg border border-line bg-paper-raised p-6 shadow-card sm:p-8">
          {rootError ? (<div role="alert" className="mb-5 flex items-start gap-2.5 rounded-md border border-danger-line bg-danger-soft px-3.5 py-3 text-sm text-danger">
              <CircleAlert size={16} aria-hidden="true" className="mt-0.5 shrink-0"/>
              <p>{rootError}</p>
            </div>) : null}

          {step === 1 ? (<div className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <FormField name="name" label="Contact person name" required error={fieldErrors.name}>
                  {({ invalid, ...field }) => (<input {...field} value={name} onChange={(e) => setName(e.target.value)} placeholder="Full name" className={fieldControlClass({ invalid })}/>)}
                </FormField>
                <FormField name="companyName" label="Factory / company name" required error={fieldErrors.companyName}>
                  {({ invalid, ...field }) => (<input {...field} value={companyName} onChange={(e) => setCompanyName(e.target.value)} placeholder="Registered company name" className={fieldControlClass({ invalid })}/>)}
                </FormField>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <FormField name="email" label="Work email" required error={fieldErrors.email}>
                  {({ invalid, ...field }) => (<input {...field} type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="procurement@company.in" className={fieldControlClass({ invalid })}/>)}
                </FormField>
                <FormField name="phone" label="Mobile number" required error={fieldErrors.phone}>
                  {({ invalid, ...field }) => (<input {...field} value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="10-digit Indian mobile" className={fieldControlClass({ invalid })}/>)}
                </FormField>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <FormField name="password" label="Password" required error={fieldErrors.password}>
                  {({ invalid, ...field }) => (<input {...field} type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="8+ chars, letter & number" className={fieldControlClass({ invalid })}/>)}
                </FormField>
                <FormField name="confirmPassword" label="Confirm password" required error={fieldErrors.confirmPassword}>
                  {({ invalid, ...field }) => (<input {...field} type="password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} placeholder="Re-enter password" className={fieldControlClass({ invalid })}/>)}
                </FormField>
              </div>

              <FormField name="description" label="Plant overview (optional)">
                {({ invalid, ...field }) => (<textarea {...field} rows={3} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Briefly describe your manufacturing lines or procurement focus…" className={fieldControlClass({ invalid })}/>)}
              </FormField>

              <div className="flex justify-end pt-3">
                <Button type="button" variant="primary" size="md" onClick={() => setStep(2)} rightIcon={<ArrowRight size={15} aria-hidden="true"/>}>
                  Next: Industries &amp; machinery
                </Button>
              </div>
            </div>) : null}

          {step === 2 ? (<div className="space-y-5">
              <div>
                <p className="spec-label text-ink">
                  Select your industry verticals <span className="text-danger">*</span>
                </p>
                <p className="mt-1 text-xs text-ink-muted">Choose one or more sectors. You can update these anytime in Profile.</p>
                {fieldErrors.industries ? <p className="mt-1.5 text-xs text-danger">{fieldErrors.industries}</p> : null}
                {loadingIndustries ? (<p className="mt-3 text-sm text-ink-muted">Loading industries…</p>) : (<div className="mt-3 grid gap-2 sm:grid-cols-2">
                    {industries.map((ind) => {
                    const selected = selectedIndustries.includes(ind._id);
                    const Icon = resolveIcon(ind.icon);
                    return (<button key={ind._id} type="button" onClick={() => toggleIndustry(ind._id)} aria-pressed={selected} className={`flex items-center gap-3 rounded-md border p-3 text-left transition-colors ${selected
                            ? "border-petrol-600 bg-petrol-50 text-petrol-900"
                            : "border-line bg-paper-elevated hover:border-line-strong"}`}>
                          <span className={`flex size-8 shrink-0 items-center justify-center rounded-sm border ${selected
                            ? "border-petrol-700 bg-petrol-700 text-paper-raised"
                            : "border-line bg-paper text-petrol-700"}`}>
                            <Icon size={15} aria-hidden="true"/>
                          </span>
                          <span className="min-w-0 flex-1 text-sm font-medium leading-tight">{ind.name}</span>
                          {selected ? <Check size={15} className="shrink-0 text-petrol-700"/> : null}
                        </button>);
                })}
                  </div>)}
              </div>

              <FormField name="machinery" label="Machinery & equipment operated" required error={fieldErrors.machinery}>
                {() => (<TagListInput id="machinery" values={machinery} onChange={setMachinery} placeholder="e.g. Grain Mill, CNC Lathe, Boiler" suggestions={machinerySuggestions}/>)}
              </FormField>

              <div className="flex items-center justify-between pt-3">
                <Button type="button" variant="secondary" size="md" onClick={() => setStep(1)}>
                  Back
                </Button>
                <Button type="button" variant="primary" size="md" onClick={() => setStep(3)} rightIcon={<ArrowRight size={15} aria-hidden="true"/>}>
                  Next: Plant location
                </Button>
              </div>
            </div>) : null}

          {step === 3 ? (<div className="space-y-4">
              <FormField name="address" label="Street address" required error={fieldErrors.address}>
                {({ invalid, ...field }) => (<input {...field} value={address} onChange={(e) => setAddress(e.target.value)} placeholder="Plot / MIDC / Gate number & street" className={fieldControlClass({ invalid })}/>)}
              </FormField>

              <div className="grid gap-4 sm:grid-cols-3">
                <FormField name="city" label="City" required error={fieldErrors.city}>
                  {({ invalid, ...field }) => (<input {...field} value={city} onChange={(e) => setCity(e.target.value)} placeholder="Pune" className={fieldControlClass({ invalid })}/>)}
                </FormField>
                <FormField name="state" label="State" required error={fieldErrors.state}>
                  {({ invalid, ...field }) => (<input {...field} value={state} onChange={(e) => setState(e.target.value)} placeholder="Maharashtra" className={fieldControlClass({ invalid })}/>)}
                </FormField>
                <FormField name="pinCode" label="PIN code" required error={fieldErrors.pinCode}>
                  {({ invalid, ...field }) => (<input {...field} value={pinCode} onChange={(e) => setPinCode(e.target.value)} placeholder="411019" className={fieldControlClass({ invalid })}/>)}
                </FormField>
              </div>

              <div className="rounded-md border border-line bg-paper p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="spec-label text-ink">Geo-coordinates (for nearby supplier discovery)</p>
                    <p className="mt-0.5 text-xs text-ink-muted">Provide your real plant coordinates — SpareLink never invents locations.</p>
                  </div>
                  <Button type="button" variant="secondary" size="sm" loading={locating} onClick={handleUseLocation} leftIcon={<MapPin size={13} aria-hidden="true"/>}>
                    Use current location
                  </Button>
                </div>
                {fieldErrors.coordinates ? <p className="mt-2 text-xs text-danger">{fieldErrors.coordinates}</p> : null}
                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                  <FormField name="lat" label="Latitude" required>
                    {({ invalid, ...field }) => (<input {...field} inputMode="decimal" value={latInput} onChange={(e) => setLatInput(e.target.value)} placeholder="e.g. 18.6298" className={fieldControlClass({ invalid })}/>)}
                  </FormField>
                  <FormField name="lng" label="Longitude" required>
                    {({ invalid, ...field }) => (<input {...field} inputMode="decimal" value={lngInput} onChange={(e) => setLngInput(e.target.value)} placeholder="e.g. 73.7997" className={fieldControlClass({ invalid })}/>)}
                  </FormField>
                </div>
              </div>

              <div className="flex items-center justify-between pt-3">
                <Button type="button" variant="secondary" size="md" onClick={() => setStep(2)}>
                  Back
                </Button>
                <Button type="submit" variant="primary" size="lg" loading={submitting} loadingText="Creating factory account…" rightIcon={<ArrowRight size={15} aria-hidden="true"/>}>
                  Complete registration
                </Button>
              </div>
            </div>) : null}
        </form>

        <p className="mt-5 text-center text-xs text-ink-muted">
          Supplying spare parts instead?{" "}
          <Link href={AUTH_ROUTES.registerSupplier} className="font-medium text-petrol-700 hover:underline">
            Register as a supplier
          </Link>
          .
        </p>
      </main>
    </div>);
}
