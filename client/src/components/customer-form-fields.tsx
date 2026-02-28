import { useState, useMemo, useEffect } from "react";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { countries } from "@/lib/countries";

interface CustomerFormData {
  company_name: string;
  individual_name: string;
  email: string;
  phone: string;
  country: string;
  state_province: string;
  residential_address: string;
  referred_by: string;
  notes: string;
}

interface CustomerFormFieldsProps {
  form: CustomerFormData;
  onChange: (form: CustomerFormData) => void;
  testIdPrefix?: string;
}

function parsePhoneParts(phone: string): { dialCode: string; localNumber: string } {
  if (!phone) return { dialCode: "", localNumber: "" };
  const match = phone.match(/^(\+\d{1,4})\s*(.*)/);
  if (match) return { dialCode: match[1], localNumber: match[2] };
  return { dialCode: "", localNumber: phone };
}

export default function CustomerFormFields({ form, onChange, testIdPrefix = "customer" }: CustomerFormFieldsProps) {
  const [countrySearch, setCountrySearch] = useState("");
  const [phoneCodeSearch, setPhoneCodeSearch] = useState("");
  const [showCountryDropdown, setShowCountryDropdown] = useState(false);
  const [showPhoneDropdown, setShowPhoneDropdown] = useState(false);

  const { dialCode: currentDialCode, localNumber: currentLocalNumber } = parsePhoneParts(form.phone);
  const [selectedDialCode, setSelectedDialCode] = useState(currentDialCode);
  const [localNumber, setLocalNumber] = useState(currentLocalNumber);

  useEffect(() => {
    const { dialCode, localNumber: ln } = parsePhoneParts(form.phone);
    setSelectedDialCode(dialCode);
    setLocalNumber(ln);
  }, [form.phone]);

  const filteredCountries = useMemo(() => {
    const s = countrySearch.toLowerCase();
    if (!s) return countries;
    return countries.filter(c => c.name.toLowerCase().includes(s));
  }, [countrySearch]);

  const filteredPhoneCodes = useMemo(() => {
    const s = phoneCodeSearch.toLowerCase();
    if (!s) return countries;
    return countries.filter(c =>
      c.name.toLowerCase().includes(s) || c.dialCode.includes(s)
    );
  }, [phoneCodeSearch]);

  const selectedCountryFormat = useMemo(() => {
    if (!selectedDialCode) return "";
    const c = countries.find(c => c.dialCode === selectedDialCode);
    return c ? c.format : "";
  }, [selectedDialCode]);

  const buildPhone = (code: string, local: string) => {
    if (code && local) return `${code} ${local}`;
    if (code) return code;
    return local;
  };

  const handleCountrySelect = (name: string) => {
    const country = countries.find(c => c.name === name);
    if (country) {
      setSelectedDialCode(country.dialCode);
      const newPhone = buildPhone(country.dialCode, localNumber);
      onChange({ ...form, country: name, phone: newPhone });
    } else {
      onChange({ ...form, country: name });
    }
    setCountrySearch("");
    setShowCountryDropdown(false);
  };

  const handlePhoneCodeSelect = (dialCode: string) => {
    setSelectedDialCode(dialCode);
    const newPhone = buildPhone(dialCode, localNumber);
    onChange({ ...form, phone: newPhone });
    setPhoneCodeSearch("");
    setShowPhoneDropdown(false);
  };

  const handleLocalNumberChange = (value: string) => {
    setLocalNumber(value);
    const newPhone = buildPhone(selectedDialCode, value);
    onChange({ ...form, phone: newPhone });
  };

  return (
    <div className="space-y-4">
      <div>
        <Label>Company Name</Label>
        <Input
          value={form.company_name}
          onChange={(e) => onChange({ ...form, company_name: e.target.value })}
          data-testid={`input-${testIdPrefix}-company_name`}
        />
      </div>

      <div>
        <Label>Individual Name *</Label>
        <Input
          value={form.individual_name}
          onChange={(e) => onChange({ ...form, individual_name: e.target.value })}
          data-testid={`input-${testIdPrefix}-individual_name`}
        />
      </div>

      <div>
        <Label>Email *</Label>
        <Input
          type="email"
          value={form.email}
          onChange={(e) => onChange({ ...form, email: e.target.value })}
          data-testid={`input-${testIdPrefix}-email`}
        />
      </div>

      <div className="relative">
        <Label>Country of Citizenship</Label>
        <Input
          value={showCountryDropdown ? countrySearch : form.country}
          onChange={(e) => {
            setCountrySearch(e.target.value);
            if (!showCountryDropdown) setShowCountryDropdown(true);
          }}
          onFocus={() => {
            setShowCountryDropdown(true);
            setCountrySearch("");
          }}
          placeholder="Search country..."
          data-testid={`input-${testIdPrefix}-country`}
        />
        {showCountryDropdown && (
          <div className="absolute z-50 w-full mt-1 max-h-48 overflow-y-auto bg-popover border rounded-md shadow-lg">
            {filteredCountries.length === 0 ? (
              <div className="p-2 text-sm text-muted-foreground">No countries found</div>
            ) : (
              filteredCountries.map(c => (
                <button
                  key={c.code}
                  type="button"
                  className="w-full text-left px-3 py-2 text-sm hover:bg-accent cursor-pointer"
                  onClick={() => handleCountrySelect(c.name)}
                >
                  {c.name}
                </button>
              ))
            )}
          </div>
        )}
        {showCountryDropdown && (
          <div className="fixed inset-0 z-40" onClick={() => { setShowCountryDropdown(false); setCountrySearch(""); }} />
        )}
      </div>

      <div className="relative">
        <Label>Personal Contact Number *</Label>
        <div className="flex gap-2">
          <div className="relative w-[180px] shrink-0">
            {selectedDialCode ? (
              <div className="flex h-10 items-center rounded-md border bg-muted px-3 text-sm font-medium cursor-default">
                {selectedDialCode}
              </div>
            ) : (
              <>
                <Input
                  value={showPhoneDropdown ? phoneCodeSearch : ""}
                  onChange={(e) => {
                    setPhoneCodeSearch(e.target.value);
                    if (!showPhoneDropdown) setShowPhoneDropdown(true);
                  }}
                  onFocus={() => {
                    setShowPhoneDropdown(true);
                    setPhoneCodeSearch("");
                  }}
                  placeholder="Country code"
                  className="text-sm"
                />
                {showPhoneDropdown && (
                  <div className="absolute z-50 w-[280px] mt-1 max-h-48 overflow-y-auto bg-popover border rounded-md shadow-lg">
                    {filteredPhoneCodes.length === 0 ? (
                      <div className="p-2 text-sm text-muted-foreground">No codes found</div>
                    ) : (
                      filteredPhoneCodes.map(c => (
                        <button
                          key={c.code + c.dialCode}
                          type="button"
                          className="w-full text-left px-3 py-2 text-sm hover:bg-accent cursor-pointer"
                          onClick={() => handlePhoneCodeSelect(c.dialCode)}
                        >
                          <span className="font-medium">{c.dialCode}</span>
                          <span className="ml-2 text-muted-foreground">{c.name}</span>
                        </button>
                      ))
                    )}
                  </div>
                )}
                {showPhoneDropdown && (
                  <div className="fixed inset-0 z-40" onClick={() => { setShowPhoneDropdown(false); setPhoneCodeSearch(""); }} />
                )}
              </>
            )}
          </div>
          <Input
            className="flex-1"
            value={localNumber}
            onChange={(e) => handleLocalNumberChange(e.target.value)}
            placeholder={selectedCountryFormat || "Phone number"}
            data-testid={`input-${testIdPrefix}-phone`}
          />
        </div>
        {selectedCountryFormat && (
          <p className="text-xs text-muted-foreground mt-1">Format: {selectedCountryFormat}</p>
        )}
      </div>

      <div>
        <Label>State/Province</Label>
        <Input
          value={form.state_province}
          onChange={(e) => onChange({ ...form, state_province: e.target.value })}
          data-testid={`input-${testIdPrefix}-state_province`}
        />
      </div>

      <div>
        <Label>Residential Address</Label>
        <Input
          value={form.residential_address}
          onChange={(e) => onChange({ ...form, residential_address: e.target.value })}
          data-testid={`input-${testIdPrefix}-residential_address`}
        />
      </div>

      <div>
        <Label>Referred By</Label>
        <Input
          value={form.referred_by}
          onChange={(e) => onChange({ ...form, referred_by: e.target.value })}
          data-testid={`input-${testIdPrefix}-referred_by`}
        />
      </div>

      <div>
        <Label>Notes</Label>
        <textarea
          className="w-full rounded-md border p-2 text-sm bg-background"
          rows={3}
          value={form.notes}
          onChange={(e) => onChange({ ...form, notes: e.target.value })}
          data-testid={`input-${testIdPrefix}-notes`}
        />
      </div>
    </div>
  );
}
