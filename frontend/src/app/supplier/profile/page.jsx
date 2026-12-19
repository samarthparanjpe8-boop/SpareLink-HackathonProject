"use client";
import * as React from "react";
import { Check, CircleAlert } from "lucide-react";
import { TagListInput } from "@/components/auth/TagListInput";
import { VerificationBadge } from "@/components/common/Badge";
import { Button } from "@/components/common/Button";
import { FormField } from "@/components/common/FormField";
import { fieldControlClass } from "@/components/common/fieldStyles";
import { useToast } from "@/components/common/Toast";
import { SupplierPageHeader } from "@/components/supplier/SupplierPageHeader";
import { SUPPLIER_TYPES } from "@/constants/supplierTypes";
import { SUPPLIER_SERVICE_VALUES } from "@/lib/validators";
import { useAuth } from "@/providers/AuthProvider";
import { industryService } from "@/services/industry.service";
import { supplierService } from "@/services/supplier.service";
export default function SupplierProfilePage() {
    const { user, supplierProfile, refreshProfile } = useAuth();
    const { toast } = useToast();
    const [industries, setIndustries] = React.useState([]);
    const [saving, setSaving] = React.useState(false);
    const [error, setError] = React.useState(null);
    const [businessName, setBusinessName] = React.useState(supplierProfile?.businessName ?? "");
    const [contactName, setContactName] = React.useState(user?.name ?? "");
    const [contactPhone, setContactPhone] = React.useState(user?.phone ?? "");
    const [description, setDescription] = React.useState(supplierProfile?.description ?? "");
    const [supplierType, setSupplierType] = React.useState(supplierProfile?.supplierType ?? "general_dealer");
    const [industriesServed, setIndustriesServed] = React.useState((supplierProfile?.industriesServed ?? []).map((i) => (typeof i === "string" ? i : i._id)));
    const [componentCategories, setComponentCategories] = React.useState(supplierProfile?.componentCategories ?? []);
    const [brandsSupported, setBrandsSupported] = React.useState(supplierProfile?.brandsSupported ?? []);
    const [machinerySupported, setMachinerySupported] = React.useState(supplierProfile?.machinerySupported ?? []);
    const [servicesOffered, setServicesOffered] = React.useState(supplierProfile?.servicesOffered ?? []);
    const [gstNumber, setGstNumber] = React.useState(supplierProfile?.gstNumber ?? "");
    const [address, setAddress] = React.useState(supplierProfile?.address ?? "");
    const [city, setCity] = React.useState(supplierProfile?.city ?? "");
    const [state, setState] = React.useState(supplierProfile?.state ?? "");
    const [pinCode, setPinCode] = React.useState(supplierProfile?.pinCode ?? "");
    React.useEffect(() => {
        industryService.listIndustries().then(setIndustries).catch(() => { });
    }, []);
    const handleSave = async (e) => {
        e.preventDefault();
        setError(null);
        if (industriesServed.length === 0) {
            setError("Keep at least one industry served selected.");
            return;
        }
        setSaving(true);
        try {
            await supplierService.updateSupplierProfile({
                businessName,
                contactName,
                contactPhone,
                description,
                supplierType,
                industriesServed,
                componentCategories,
                brandsSupported,
                machinerySupported,
                servicesOffered,
                gstNumber: gstNumber.trim() || undefined,
                address,
                city,
                state,
                pinCode,
            });
            await refreshProfile();
            toast({ tone: "success", title: "Business profile updated" });
        }
        catch (err) {
            setError(err instanceof Error ? err.message : "Failed to save business profile.");
        }
        finally {
            setSaving(false);
        }
    };
    const toggleIndustry = (id) => setIndustriesServed((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
    const toggleService = (svc) => setServicesOffered((prev) => (prev.includes(svc) ? prev.filter((x) => x !== svc) : [...prev, svc]));
    return (<div className="space-y-6">
      <SupplierPageHeader title="Business Profile" description="Keep your supplier classification, industries served, supported brands and contact details accurate for buyers." actions={supplierProfile ? <VerificationBadge status={supplierProfile.verificationStatus}/> : null}/>

      <form onSubmit={handleSave} className="space-y-6 rounded-lg border border-line bg-paper-raised p-6">
        {error ? (<div role="alert" className="flex items-start gap-2 rounded-md border border-danger-line bg-danger-soft px-3.5 py-2.5 text-sm text-danger">
            <CircleAlert size={16} className="mt-0.5 shrink-0"/>
            <p>{error}</p>
          </div>) : null}

        <div className="grid gap-4 sm:grid-cols-2">
          <FormField name="businessName" label="Business name" required>
            {({ invalid, ...field }) => <input {...field} value={businessName} onChange={(e) => setBusinessName(e.target.value)} className={fieldControlClass({ invalid })}/>}
          </FormField>
          <FormField name="supplierType" label="Supplier classification" required>
            {({ invalid, ...field }) => (<select {...field} value={supplierType} onChange={(e) => setSupplierType(e.target.value)} className={fieldControlClass({ invalid })}>
                {SUPPLIER_TYPES.map((t) => (<option key={t.code} value={t.code}>{t.label}</option>))}
              </select>)}
          </FormField>
          <FormField name="contactName" label="Contact person name" required>
            {({ invalid, ...field }) => <input {...field} value={contactName} onChange={(e) => setContactName(e.target.value)} className={fieldControlClass({ invalid })}/>}
          </FormField>
          <FormField name="contactPhone" label="Phone number" required>
            {({ invalid, ...field }) => <input {...field} value={contactPhone} onChange={(e) => setContactPhone(e.target.value)} className={fieldControlClass({ invalid })}/>}
          </FormField>
          <FormField name="gstNumber" label="GSTIN (optional)">
            {({ invalid, ...field }) => <input {...field} value={gstNumber} onChange={(e) => setGstNumber(e.target.value.toUpperCase())} className={fieldControlClass({ invalid })}/>}
          </FormField>
        </div>

        <FormField name="description" label="Business description">
          {({ invalid, ...field }) => <textarea {...field} rows={3} value={description} onChange={(e) => setDescription(e.target.value)} className={fieldControlClass({ invalid })}/>}
        </FormField>

        <div>
          <p className="spec-label text-ink">Industries served</p>
          <div className="mt-2 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {industries.map((ind) => {
            const active = industriesServed.includes(ind._id);
            return (<button key={ind._id} type="button" onClick={() => toggleIndustry(ind._id)} className={`flex items-center justify-between rounded-sm border px-3 py-2 text-left text-xs font-medium ${active ? "border-petrol-600 bg-petrol-50 text-petrol-900" : "border-line bg-paper-elevated"}`}>
                  <span className="truncate">{ind.name}</span>
                  {active ? <Check size={13} className="shrink-0 text-petrol-700"/> : null}
                </button>);
        })}
          </div>
        </div>

        <FormField name="componentCategories" label="Component categories">
          {() => <TagListInput id="profile-cats" values={componentCategories} onChange={setComponentCategories}/>}
        </FormField>
        <FormField name="brandsSupported" label="Brands supported">
          {() => <TagListInput id="profile-brands" values={brandsSupported} onChange={setBrandsSupported}/>}
        </FormField>
        <FormField name="machinerySupported" label="Machinery supported">
          {() => <TagListInput id="profile-machinery" values={machinerySupported} onChange={setMachinerySupported}/>}
        </FormField>

        <div>
          <p className="spec-label text-ink">Services offered</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {SUPPLIER_SERVICE_VALUES.map((svc) => {
            const active = servicesOffered.includes(svc);
            return (<button key={svc} type="button" onClick={() => toggleService(svc)} className={`rounded-sm border px-3 py-1.5 text-xs font-medium ${active ? "border-petrol-600 bg-petrol-700 text-paper-raised" : "border-line bg-paper-elevated text-ink-secondary"}`}>
                  {svc}
                </button>);
        })}
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="sm:col-span-2 lg:col-span-4">
            <FormField name="address" label="Address" required>
              {({ invalid, ...field }) => <input {...field} value={address} onChange={(e) => setAddress(e.target.value)} className={fieldControlClass({ invalid })}/>}
            </FormField>
          </div>
          <FormField name="city" label="City" required>
            {({ invalid, ...field }) => <input {...field} value={city} onChange={(e) => setCity(e.target.value)} className={fieldControlClass({ invalid })}/>}
          </FormField>
          <FormField name="state" label="State" required>
            {({ invalid, ...field }) => <input {...field} value={state} onChange={(e) => setState(e.target.value)} className={fieldControlClass({ invalid })}/>}
          </FormField>
          <FormField name="pinCode" label="PIN code" required>
            {({ invalid, ...field }) => <input {...field} value={pinCode} onChange={(e) => setPinCode(e.target.value)} className={fieldControlClass({ invalid })}/>}
          </FormField>
        </div>

        <div className="flex justify-end border-t border-line pt-4">
          <Button type="submit" variant="primary" size="md" loading={saving} loadingText="Saving…">
            Save business profile
          </Button>
        </div>
      </form>
    </div>);
}
