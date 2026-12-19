"use client";
import * as React from "react";
import { Plus, Trash2, CircleAlert, Check } from "lucide-react";
import { TagListInput } from "@/components/auth/TagListInput";
import { Button } from "@/components/common/Button";
import { FormField } from "@/components/common/FormField";
import { fieldControlClass } from "@/components/common/fieldStyles";
import { resolveIcon } from "@/lib/iconMap";
import { partSchema } from "@/lib/validators";
import { industryService } from "@/services/industry.service";
export function PartForm({ initial, submitLabel, onSubmit, onCancel }) {
    const [industries, setIndustries] = React.useState([]);
    const [submitting, setSubmitting] = React.useState(false);
    const [rootError, setRootError] = React.useState(null);
    const [fieldErrors, setFieldErrors] = React.useState({});
    const [name, setName] = React.useState(initial?.name ?? "");
    const [partNumber, setPartNumber] = React.useState(initial?.partNumber ?? "");
    const [manufacturer, setManufacturer] = React.useState(initial?.manufacturer ?? "");
    const [componentCategory, setComponentCategory] = React.useState(initial?.componentCategory ?? "");
    const [description, setDescription] = React.useState(initial?.description ?? "");
    const [industryIds, setIndustryIds] = React.useState(initial ? initial.industryIds.map((i) => (typeof i === "string" ? i : i._id)) : []);
    const [machineryCategories, setMachineryCategories] = React.useState(initial?.machineryCategories ?? []);
    const [price, setPrice] = React.useState(initial ? String(initial.price) : "");
    const [availableQuantity, setAvailableQuantity] = React.useState(initial ? String(initial.availableQuantity) : "0");
    const [lowStockThreshold, setLowStockThreshold] = React.useState(initial ? String(initial.lowStockThreshold ?? 5) : "5");
    const [minimumOrderQuantity, setMinimumOrderQuantity] = React.useState(initial ? String(initial.minimumOrderQuantity ?? 1) : "1");
    const [condition, setCondition] = React.useState(initial?.condition ?? "new");
    const [availabilityStatus, setAvailabilityStatus] = React.useState(initial?.availabilityStatus === "made_to_order" ? "made_to_order" : "");
    const [specRows, setSpecRows] = React.useState(() => {
        const entries = initial?.specifications ? Object.entries(initial.specifications) : [];
        return entries.length > 0 ? entries.map(([key, value]) => ({ key, value: String(value) })) : [{ key: "", value: "" }];
    });
    React.useEffect(() => {
        industryService.listIndustries().then(setIndustries).catch(() => { });
    }, []);
    const toggleIndustry = (id) => {
        setIndustryIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
    };
    const categorySuggestions = React.useMemo(() => {
        const selected = industries.filter((ind) => industryIds.includes(ind._id));
        return Array.from(new Set(selected.flatMap((ind) => ind.componentCategories)));
    }, [industries, industryIds]);
    const machinerySuggestions = React.useMemo(() => {
        const selected = industries.filter((ind) => industryIds.includes(ind._id));
        return Array.from(new Set(selected.flatMap((ind) => ind.relevantMachinery)));
    }, [industries, industryIds]);
    const handleSubmit = async (e) => {
        e.preventDefault();
        setRootError(null);
        setFieldErrors({});
        const specifications = {};
        for (const row of specRows) {
            if (row.key.trim() || row.value.trim()) {
                specifications[row.key.trim()] = row.value.trim();
            }
        }
        const parsed = partSchema.safeParse({
            name,
            partNumber,
            description,
            industryIds,
            machineryCategories,
            componentCategory,
            manufacturer,
            specifications,
            price: Number(price),
            currency: "INR",
            availableQuantity: Number(availableQuantity),
            lowStockThreshold: Number(lowStockThreshold),
            minimumOrderQuantity: Number(minimumOrderQuantity),
            condition,
            availabilityStatus: availabilityStatus || undefined,
        });
        if (!parsed.success) {
            const next = {};
            for (const issue of parsed.error.issues) {
                const key = String(issue.path[0] ?? "form");
                if (!next[key])
                    next[key] = issue.message;
            }
            setFieldErrors(next);
            setRootError("Please review the highlighted fields before saving.");
            return;
        }
        setSubmitting(true);
        try {
            await onSubmit(parsed.data);
        }
        catch (err) {
            setRootError(err instanceof Error ? err.message : "Failed to save spare part.");
        }
        finally {
            setSubmitting(false);
        }
    };
    return (<form onSubmit={handleSubmit} className="space-y-6 rounded-lg border border-line bg-paper-raised p-6 shadow-card">
      {rootError ? (<div role="alert" className="flex items-start gap-2.5 rounded-md border border-danger-line bg-danger-soft px-3.5 py-3 text-sm text-danger">
          <CircleAlert size={16} aria-hidden="true" className="mt-0.5 shrink-0"/>
          <p>{rootError}</p>
        </div>) : null}

      <div className="grid gap-4 sm:grid-cols-2">
        <FormField name="name" label="Part name" required error={fieldErrors.name}>
          {({ invalid, ...field }) => (<input {...field} value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Deep Groove Ball Bearing 6205-2RS" className={fieldControlClass({ invalid })}/>)}
        </FormField>
        <FormField name="partNumber" label="Part number" required error={fieldErrors.partNumber}>
          {({ invalid, ...field }) => (<input {...field} value={partNumber} onChange={(e) => setPartNumber(e.target.value)} placeholder="e.g. SKF-6205-2RS" className={fieldControlClass({ invalid })}/>)}
        </FormField>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <FormField name="manufacturer" label="Manufacturer / brand" required error={fieldErrors.manufacturer}>
          {({ invalid, ...field }) => (<input {...field} value={manufacturer} onChange={(e) => setManufacturer(e.target.value)} placeholder="e.g. SKF, Siemens" className={fieldControlClass({ invalid })}/>)}
        </FormField>
        <FormField name="componentCategory" label="Component category" required error={fieldErrors.componentCategory}>
          {({ invalid, ...field }) => (<div>
              <input {...field} list="category-suggestions" value={componentCategory} onChange={(e) => setComponentCategory(e.target.value)} placeholder="e.g. Bearings, Valves, Motors" className={fieldControlClass({ invalid })}/>
              <datalist id="category-suggestions">
                {categorySuggestions.map((c) => (<option key={c} value={c}/>))}
              </datalist>
            </div>)}
        </FormField>
      </div>

      <FormField name="description" label="Technical description" required error={fieldErrors.description}>
        {({ invalid, ...field }) => (<textarea {...field} rows={3} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Describe material grade, ratings, compatibility and key specs (at least 20 chars)…" className={fieldControlClass({ invalid })}/>)}
      </FormField>

      <div>
        <p className="spec-label text-ink">
          Compatible industry verticals <span className="text-danger">*</span>
        </p>
        {fieldErrors.industryIds ? <p className="mt-1 text-xs text-danger">{fieldErrors.industryIds}</p> : null}
        <div className="mt-2 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {industries.map((ind) => {
            const active = industryIds.includes(ind._id);
            const Icon = resolveIcon(ind.icon);
            return (<button key={ind._id} type="button" onClick={() => toggleIndustry(ind._id)} aria-pressed={active} className={`flex items-center gap-2 rounded-sm border px-2.5 py-2 text-left text-xs font-medium transition-colors ${active
                    ? "border-petrol-600 bg-petrol-50 text-petrol-900"
                    : "border-line bg-paper-elevated hover:border-line-strong"}`}>
                <Icon size={14} className="shrink-0 text-petrol-700" aria-hidden="true"/>
                <span className="min-w-0 flex-1 truncate">{ind.name}</span>
                {active ? <Check size={13} className="shrink-0 text-petrol-700"/> : null}
              </button>);
        })}
        </div>
      </div>

      <FormField name="machineryCategories" label="Machinery categories" required error={fieldErrors.machineryCategories}>
        {() => (<TagListInput id="machineryCategories" values={machineryCategories} onChange={setMachineryCategories} placeholder="Add compatible machinery" suggestions={machinerySuggestions}/>)}
      </FormField>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <FormField name="price" label="Unit price (INR)" required error={fieldErrors.price}>
          {({ invalid, ...field }) => (<input {...field} type="number" min={0} step="0.01" value={price} onChange={(e) => setPrice(e.target.value)} className={fieldControlClass({ invalid })}/>)}
        </FormField>
        <FormField name="availableQuantity" label="Available qty" required error={fieldErrors.availableQuantity}>
          {({ invalid, ...field }) => (<input {...field} type="number" min={0} value={availableQuantity} onChange={(e) => setAvailableQuantity(e.target.value)} className={fieldControlClass({ invalid })}/>)}
        </FormField>
        <FormField name="lowStockThreshold" label="Low-stock alert at" error={fieldErrors.lowStockThreshold}>
          {({ invalid, ...field }) => (<input {...field} type="number" min={0} value={lowStockThreshold} onChange={(e) => setLowStockThreshold(e.target.value)} className={fieldControlClass({ invalid })}/>)}
        </FormField>
        <FormField name="minimumOrderQuantity" label="MOQ" required error={fieldErrors.minimumOrderQuantity}>
          {({ invalid, ...field }) => (<input {...field} type="number" min={1} value={minimumOrderQuantity} onChange={(e) => setMinimumOrderQuantity(e.target.value)} className={fieldControlClass({ invalid })}/>)}
        </FormField>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <FormField name="condition" label="Condition" required error={fieldErrors.condition}>
          {({ invalid, ...field }) => (<select {...field} value={condition} onChange={(e) => setCondition(e.target.value)} className={fieldControlClass({ invalid })}>
              <option value="new">New</option>
              <option value="refurbished">Refurbished</option>
              <option value="used">Used</option>
            </select>)}
        </FormField>
        <FormField name="availabilityStatus" label="Availability mode">
          {({ invalid, ...field }) => (<select {...field} value={availabilityStatus} onChange={(e) => setAvailabilityStatus(e.target.value)} className={fieldControlClass({ invalid })}>
              <option value="">Auto-compute from stock quantity</option>
              <option value="made_to_order">Made to order</option>
            </select>)}
        </FormField>
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <p className="spec-label text-ink">Technical specifications</p>
          <Button type="button" variant="ghost" size="sm" onClick={() => setSpecRows((prev) => [...prev, { key: "", value: "" }])} leftIcon={<Plus size={13} aria-hidden="true"/>}>
            Add row
          </Button>
        </div>
        {fieldErrors.specifications ? <p className="text-xs text-danger">{fieldErrors.specifications}</p> : null}
        <div className="space-y-2">
          {specRows.map((row, idx) => (<div key={idx} className="grid grid-cols-[1fr_1fr_auto] gap-2">
              <input type="text" value={row.key} onChange={(e) => setSpecRows((prev) => prev.map((r, i) => (i === idx ? { ...r, key: e.target.value } : r)))} placeholder="Spec (e.g. Bore Diameter)" className={fieldControlClass()}/>
              <input type="text" value={row.value} onChange={(e) => setSpecRows((prev) => prev.map((r, i) => (i === idx ? { ...r, value: e.target.value } : r)))} placeholder="Value (e.g. 25 mm)" className={fieldControlClass()}/>
              <Button type="button" variant="ghost" size="sm" onClick={() => setSpecRows((prev) => (prev.length > 1 ? prev.filter((_, i) => i !== idx) : [{ key: "", value: "" }]))} aria-label="Remove specification row">
                <Trash2 size={14} aria-hidden="true"/>
              </Button>
            </div>))}
        </div>
      </div>

      <div className="flex items-center justify-end gap-3 border-t border-line pt-4">
        <Button type="button" variant="secondary" size="md" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" variant="primary" size="md" loading={submitting} loadingText="Saving…">
          {submitLabel}
        </Button>
      </div>
    </form>);
}
