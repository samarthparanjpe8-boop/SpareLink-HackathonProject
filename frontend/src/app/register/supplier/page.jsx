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
import { AUTH_ROUTES, SUPPLIER_ROUTES } from "@/constants/routes";
import { SUPPLIER_TYPES } from "@/constants/supplierTypes";
import { getErrorMessage } from "@/lib/errors";
import { resolveIcon } from "@/lib/iconMap";
import { SUPPLIER_SERVICE_VALUES, supplierRegistrationSchema } from "@/lib/validators";
import { useAuth } from "@/providers/AuthProvider";
import { industryService } from "@/services/industry.service";
export default function RegisterSupplierPage() {
    const router = useRouter();
    const { toast } = useToast();
    const { registerSupplier } = useAuth();
    const [step, setStep] = React.useState(1);
    const [industries, setIndustries] = React.useState([]);
    const [loadingIndustries, setLoadingIndustries] = React.useState(true);
    const [submitting, setSubmitting] = React.useState(false);
    const [rootError, setRootError] = React.useState(null);
    const [fieldErrors, setFieldErrors] = React.useState({});
    // Step 1 — Account & business
    const [name, setName] = React.useState("");
    const [businessName, setBusinessName] = React.useState("");
    const [email, setEmail] = React.useState("");
    const [phone, setPhone] = React.useState("");
    const [password, setPassword] = React.useState("");
    const [confirmPassword, setConfirmPassword] = React.useState("");
    const [supplierType, setSupplierType] = React.useState("general_dealer");
    const [description, setDescription] = React.useState("");
    const [gstNumber, setGstNumber] = React.useState("");
    // Step 2 — Specialisations
    const [industriesServed, setIndustriesServed] = React.useState([]);
    const [machinerySupported, setMachinerySupported] = React.useState([]);
    const [componentCategories, setComponentCategories] = React.useState([]);
    const [brandsSupported, setBrandsSupported] = React.useState([]);
    const [servicesOffered, setServicesOffered] = React.useState(["Supply"]);
    // Step 3 — Location + optional files
    const [address, setAddress] = React.useState("");
    const [city, setCity] = React.useState("");
    const [state, setState] = React.useState("");
    const [pinCode, setPinCode] = React.useState("");
    const [latInput, setLatInput] = React.useState("");
    const [lngInput, setLngInput] = React.useState("");
    const [logoFile, setLogoFile] = React.useState(null);
    const [docFiles, setDocFiles] = React.useState([]);
    const [locating, setLocating] = React.useState(false);
    React.useEffect(() => {
        industryService
            .listIndustries()
            .then(setIndustries)
            .catch(() => setRootError("Could not load industry verticals from API."))
            .finally(() => setLoadingIndustries(false));
    }, []);
    const toggleIndustry = (id) => {
        setIndustriesServed((prev) => (prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]));
    };
    const toggleService = (svc) => {
        setServicesOffered((prev) => (prev.includes(svc) ? prev.filter((s) => s !== svc) : [...prev, svc]));
    };
    const categorySuggestions = React.useMemo(() => {
        const selectedDocs = industries.filter((ind) => industriesServed.includes(ind._id));
        return Array.from(new Set(selectedDocs.flatMap((ind) => ind.componentCategories))).slice(0, 8);
    }, [industries, industriesServed]);
    const machinerySuggestions = React.useMemo(() => {
        const selectedDocs = industries.filter((ind) => industriesServed.includes(ind._id));
        return Array.from(new Set(selectedDocs.flatMap((ind) => ind.relevantMachinery))).slice(0, 8);
    }, [industries, industriesServed]);
    const handleUseLocation = () => {
        if (!navigator.geolocation) {
            toast({ tone: "warning", title: "Geolocation unavailable", description: "Enter coordinates manually." });
            return;
        }
        setLocating(true);
        navigator.geolocation.getCurrentPosition((pos) => {
            setLatInput(pos.coords.latitude.toFixed(6));
            setLngInput(pos.coords.longitude.toFixed(6));
            setLocating(false);
        }, () => {
            toast({ tone: "warning", title: "Permission denied", description: "Enter coordinates manually." });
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
            setFieldErrors({ coordinates: "Enter valid numeric latitude and longitude for your business." });
            return;
        }
        const parsed = supplierRegistrationSchema.safeParse({
            name,
            businessName,
            email,
            phone,
            password,
            confirmPassword,
            supplierType,
            description,
            gstNumber: gstNumber.trim() || undefined,
            industriesServed,
            machinerySupported,
            componentCategories,
            brandsSupported,
            servicesOffered,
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
            if (logoFile || docFiles.length > 0) {
                const fd = new FormData();
                Object.entries(payload).forEach(([k, v]) => {
                    if (v === undefined)
                        return;
                    if (Array.isArray(v))
                        fd.append(k, JSON.stringify(v));
                    else
                        fd.append(k, String(v));
                });
                if (logoFile)
                    fd.append("logo", logoFile);
                docFiles.slice(0, 5).forEach((f) => fd.append("verificationDocuments", f));
                await registerSupplier(fd);
            }
            else {
                await registerSupplier(payload);
            }
            toast({
                tone: "success",
                title: "Supplier account created",
                description: "Opening your supplier workspace.",
            });
            router.replace(SUPPLIER_ROUTES.overview);
        }
        catch (err) {
            setRootError(getErrorMessage(err, "Supplier registration failed."));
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
          <p className="spec-label text-petrol-700">Supplier registration</p>
          <h1 className="mt-1.5 font-display text-display-sm font-bold text-ink">
            Join the specialised supplier network
          </h1>
          <p className="mt-2 text-sm text-ink-muted">
            Classify your business type, industries served, machinery, categories and supported
            brands so industrial buyers find you accurately.
          </p>
        </div>

        <ol className="mb-6 grid grid-cols-3 gap-2">
          {[
            { num: 1, label: "Account & supplier type" },
            { num: 2, label: "Specialisations & brands" },
            { num: 3, label: "Location & documents" },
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
                <FormField name="name" label="Owner / contact name" required error={fieldErrors.name}>
                  {({ invalid, ...field }) => (<input {...field} value={name} onChange={(e) => setName(e.target.value)} placeholder="Full name" className={fieldControlClass({ invalid })}/>)}
                </FormField>
                <FormField name="businessName" label="Business name" required error={fieldErrors.businessName}>
                  {({ invalid, ...field }) => (<input {...field} value={businessName} onChange={(e) => setBusinessName(e.target.value)} placeholder="Registered business name" className={fieldControlClass({ invalid })}/>)}
                </FormField>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <FormField name="email" label="Business email" required error={fieldErrors.email}>
                  {({ invalid, ...field }) => (<input {...field} type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="sales@supplier.in" className={fieldControlClass({ invalid })}/>)}
                </FormField>
                <FormField name="phone" label="Phone number" required error={fieldErrors.phone}>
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

              <div className="grid gap-4 sm:grid-cols-2">
                <FormField name="supplierType" label="Supplier classification" required error={fieldErrors.supplierType}>
                  {({ invalid, ...field }) => (<select {...field} value={supplierType} onChange={(e) => setSupplierType(e.target.value)} className={fieldControlClass({ invalid })}>
                      {SUPPLIER_TYPES.map((t) => (<option key={t.code} value={t.code}>
                          {t.label}
                        </option>))}
                    </select>)}
                </FormField>
                <FormField name="gstNumber" label="GSTIN (optional)" error={fieldErrors.gstNumber}>
                  {({ invalid, ...field }) => (<input {...field} value={gstNumber} onChange={(e) => setGstNumber(e.target.value.toUpperCase())} placeholder="27AABCU9603R1ZM" className={fieldControlClass({ invalid })}/>)}
                </FormField>
              </div>

              <FormField name="description" label="Business description (optional)">
                {({ invalid, ...field }) => (<textarea {...field} rows={3} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Summarise your product focus, stocked lines, and dispatch capabilities…" className={fieldControlClass({ invalid })}/>)}
              </FormField>

              <div className="flex justify-end pt-3">
                <Button type="button" variant="primary" size="md" onClick={() => setStep(2)} rightIcon={<ArrowRight size={15} aria-hidden="true"/>}>
                  Next: Specialisations
                </Button>
              </div>
            </div>) : null}

          {step === 2 ? (<div className="space-y-5">
              <div>
                <p className="spec-label text-ink">
                  Industries served <span className="text-danger">*</span>
                </p>
                {fieldErrors.industriesServed ? (<p className="mt-1 text-xs text-danger">{fieldErrors.industriesServed}</p>) : null}
                {loadingIndustries ? (<p className="mt-3 text-sm text-ink-muted">Loading industries…</p>) : (<div className="mt-2.5 grid gap-2 sm:grid-cols-2">
                    {industries.map((ind) => {
                    const selected = industriesServed.includes(ind._id);
                    const Icon = resolveIcon(ind.icon);
                    return (<button key={ind._id} type="button" onClick={() => toggleIndustry(ind._id)} aria-pressed={selected} className={`flex items-center gap-2.5 rounded-md border p-2.5 text-left text-sm transition-colors ${selected
                            ? "border-petrol-600 bg-petrol-50 text-petrol-900"
                            : "border-line bg-paper-elevated hover:border-line-strong"}`}>
                          <Icon size={15} className="shrink-0 text-petrol-700" aria-hidden="true"/>
                          <span className="min-w-0 flex-1 truncate font-medium">{ind.name}</span>
                          {selected ? <Check size={14} className="shrink-0 text-petrol-700"/> : null}
                        </button>);
                })}
                  </div>)}
              </div>

              <FormField name="componentCategories" label="Component categories stocked" required error={fieldErrors.componentCategories}>
                {() => (<TagListInput id="componentCategories" values={componentCategories} onChange={setComponentCategories} placeholder="e.g. Bearings, Valves, Seals" suggestions={categorySuggestions}/>)}
              </FormField>

              <FormField name="brandsSupported" label="Brands supported" required error={fieldErrors.brandsSupported}>
                {() => (<TagListInput id="brandsSupported" values={brandsSupported} onChange={setBrandsSupported} placeholder="e.g. SKF, Siemens, Festo" suggestions={["SKF", "Siemens", "Festo", "ABB", "Schneider Electric", "Bosch Rexroth"]}/>)}
              </FormField>

              <FormField name="machinerySupported" label="Machinery supported (optional)">
                {() => (<TagListInput id="machinerySupported" values={machinerySupported} onChange={setMachinerySupported} placeholder="e.g. CNC Machines, Conveyors" suggestions={machinerySuggestions}/>)}
              </FormField>

              <div>
                <p className="spec-label text-ink">
                  Services offered <span className="text-danger">*</span>
                </p>
                {fieldErrors.servicesOffered ? (<p className="mt-1 text-xs text-danger">{fieldErrors.servicesOffered}</p>) : null}
                <div className="mt-2 flex flex-wrap gap-2">
                  {SUPPLIER_SERVICE_VALUES.map((svc) => {
                const checked = servicesOffered.includes(svc);
                return (<button key={svc} type="button" onClick={() => toggleService(svc)} aria-pressed={checked} className={`rounded-sm border px-3 py-1.5 text-xs font-medium transition-colors ${checked
                        ? "border-petrol-600 bg-petrol-700 text-paper-raised"
                        : "border-line bg-paper-elevated text-ink-secondary hover:border-line-strong"}`}>
                        {svc}
                      </button>);
            })}
                </div>
              </div>

              <div className="flex items-center justify-between pt-3">
                <Button type="button" variant="secondary" size="md" onClick={() => setStep(1)}>
                  Back
                </Button>
                <Button type="button" variant="primary" size="md" onClick={() => setStep(3)} rightIcon={<ArrowRight size={15} aria-hidden="true"/>}>
                  Next: Location &amp; documents
                </Button>
              </div>
            </div>) : null}

          {step === 3 ? (<div className="space-y-4">
              <FormField name="address" label="Business address" required error={fieldErrors.address}>
                {({ invalid, ...field }) => (<input {...field} value={address} onChange={(e) => setAddress(e.target.value)} placeholder="Warehouse / industrial estate address" className={fieldControlClass({ invalid })}/>)}
              </FormField>

              <div className="grid gap-4 sm:grid-cols-3">
                <FormField name="city" label="City" required error={fieldErrors.city}>
                  {({ invalid, ...field }) => (<input {...field} value={city} onChange={(e) => setCity(e.target.value)} placeholder="Ahmedabad" className={fieldControlClass({ invalid })}/>)}
                </FormField>
                <FormField name="state" label="State" required error={fieldErrors.state}>
                  {({ invalid, ...field }) => (<input {...field} value={state} onChange={(e) => setState(e.target.value)} placeholder="Gujarat" className={fieldControlClass({ invalid })}/>)}
                </FormField>
                <FormField name="pinCode" label="PIN code" required error={fieldErrors.pinCode}>
                  {({ invalid, ...field }) => (<input {...field} value={pinCode} onChange={(e) => setPinCode(e.target.value)} placeholder="382445" className={fieldControlClass({ invalid })}/>)}
                </FormField>
              </div>

              <div className="rounded-md border border-line bg-paper p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="spec-label text-ink">Geo-coordinates (for distance discovery)</p>
                    <p className="mt-0.5 text-xs text-ink-muted">Provide your real dispatch location coordinates.</p>
                  </div>
                  <Button type="button" variant="secondary" size="sm" loading={locating} onClick={handleUseLocation} leftIcon={<MapPin size={13} aria-hidden="true"/>}>
                    Use current location
                  </Button>
                </div>
                {fieldErrors.coordinates ? <p className="mt-2 text-xs text-danger">{fieldErrors.coordinates}</p> : null}
                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                  <FormField name="lat" label="Latitude" required>
                    {({ invalid, ...field }) => (<input {...field} inputMode="decimal" value={latInput} onChange={(e) => setLatInput(e.target.value)} placeholder="e.g. 22.9734" className={fieldControlClass({ invalid })}/>)}
                  </FormField>
                  <FormField name="lng" label="Longitude" required>
                    {({ invalid, ...field }) => (<input {...field} inputMode="decimal" value={lngInput} onChange={(e) => setLngInput(e.target.value)} placeholder="e.g. 72.6369" className={fieldControlClass({ invalid })}/>)}
                  </FormField>
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <FormField name="logo" label="Business logo (optional, PNG/JPEG/WebP)">
                  {({ invalid, ...field }) => (<input {...field} data-invalid={invalid || undefined} type="file" accept="image/png,image/jpeg,image/webp" onChange={(e) => setLogoFile(e.target.files?.[0] ?? null)} className="block w-full text-xs text-ink-muted file:mr-3 file:rounded-sm file:border file:border-line file:bg-paper file:px-3 file:py-1.5 file:text-xs file:font-medium file:text-ink"/>)}
                </FormField>
                <FormField name="docs" label="Verification documents (optional, up to 5 PDF/img)">
                  {({ invalid, ...field }) => (<input {...field} data-invalid={invalid || undefined} type="file" multiple accept="image/png,image/jpeg,image/webp,application/pdf" onChange={(e) => setDocFiles(Array.from(e.target.files ?? []))} className="block w-full text-xs text-ink-muted file:mr-3 file:rounded-sm file:border file:border-line file:bg-paper file:px-3 file:py-1.5 file:text-xs file:font-medium file:text-ink"/>)}
                </FormField>
              </div>

              <div className="flex items-center justify-between pt-3">
                <Button type="button" variant="secondary" size="md" onClick={() => setStep(2)}>
                  Back
                </Button>
                <Button type="submit" variant="primary" size="lg" loading={submitting} loadingText="Creating supplier account…" rightIcon={<ArrowRight size={15} aria-hidden="true"/>}>
                  Complete registration
                </Button>
              </div>
            </div>) : null}
        </form>

        <p className="mt-5 text-center text-xs text-ink-muted">
          Buying spare parts for a factory?{" "}
          <Link href={AUTH_ROUTES.registerFactory} className="font-medium text-petrol-700 hover:underline">
            Register your factory
          </Link>
          .
        </p>
      </main>
    </div>);
}
