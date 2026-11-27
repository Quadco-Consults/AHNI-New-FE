"use client";

import { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { PublicCard, PublicLoading, PublicMessage, PublicShell } from "@/components/public/PublicShell";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { FieldLabel, InfoTip } from "@/components/ui/info-tip";
import { portalsFormHelp } from "@/content/fieldHelp/portals";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import {
  useGetOnboardingForm,
  useSubmitOnboardingForm,
} from "@/features/hr/controllers/publicJobApplicationController";
import { toast } from "sonner";
import { User, Mail, Phone, Building2, Heart, GraduationCap, Briefcase, CreditCard } from "lucide-react";

export default function PublicOnboardingPage() {
  const params = useParams();
  const router = useRouter();
  const token = params?.token as string;

  const [formData, setFormData] = useState({
    // Personal Information
    legal_firstname: "",
    legal_middlename: "",
    legal_lastname: "",
    date_of_birth: "",
    marital_status: "",
    gender: "",

    // Contact Information
    email: "",
    phone_number: "",
    other_number: "",
    address: "",
    city: "",
    state: "",
    country: "Nigeria",

    // Identity Documents
    ss_number: "",
    nin_number: "",
    tax_id: "",
    passport_number: "",

    // Emergency Contact
    emergency_contact_name: "",
    emergency_contact_phone: "",
    emergency_contact_relationship: "",
    emergency_contact_address: "",

    // Banking Information
    bank_name: "",
    account_number: "",
    account_name: "",
    bvn: "",

    // Educational Background
    highest_qualification: "",
    institution: "",
    course_of_study: "",
    graduation_year: "",

    // Previous Employment
    previous_employer: "",
    previous_position: "",
    years_of_experience: "",

    // Health Information
    blood_group: "",
    genotype: "",
    medical_conditions: "",
    allergies: "",

    // Next of Kin
    nok_name: "",
    nok_relationship: "",
    nok_phone: "",
    nok_address: "",

    // Professional Details
    professional_certifications: "",
    professional_memberships: "",

    // System Requirements
    own_computer: false,
    require_email_access: true,
  });

  const [employeeData, setEmployeeData] = useState<any>(null);
  const [submitted, setSubmitted] = useState(false);

  const getOnboardingForm = useGetOnboardingForm(token);
  const submitOnboardingForm = useSubmitOnboardingForm(token);

  // Fetch onboarding form data on mount
  useEffect(() => {
    if (token) {
      getOnboardingForm.mutate(undefined, {
        onSuccess: (response) => {
          const data = response.data;
          setEmployeeData(data);

          // Pre-fill form with existing data
          setFormData((prev) => ({
            ...prev,
            legal_firstname: data.employee.legal_firstname || "",
            legal_middlename: data.employee.legal_middlename || "",
            legal_lastname: data.employee.legal_lastname || "",
            email: data.employee.email || "",
            phone_number: data.employee.phone_number || "",
            address: data.employee.address || "",
            ...data.existing_data,
          }));
        },
        onError: (error: any) => {
          toast.error(error.response?.data?.error || "Failed to load onboarding form");
        },
      });
    }
  }, [token]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value, type } = e.target;
    const checked = (e.target as HTMLInputElement).checked;

    setFormData((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? checked : value,
    }));
  };

  const handleSelectChange = (name: string, value: string) => {
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleCheckboxChange = (name: string, checked: boolean) => {
    setFormData((prev) => ({
      ...prev,
      [name]: checked,
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // Validate required fields
    if (!formData.legal_firstname || !formData.legal_lastname || !formData.email || !formData.phone_number) {
      toast.error("Please fill in all required fields");
      return;
    }

    submitOnboardingForm.mutate(formData, {
      onSuccess: (response) => {
        toast.success(response.message || "Onboarding form submitted successfully!");
        setSubmitted(true);
      },
      onError: (error: any) => {
        toast.error(error.response?.data?.error || "Failed to submit onboarding form");
      },
    });
  };

  // Loading state
  if (getOnboardingForm.isPending) {
    return (
      <PublicShell nav={false}>
        <PublicLoading />
      </PublicShell>
    );
  }

  // Error state
  if (getOnboardingForm.isError) {
    return (
      <PublicShell nav={false}>
        <PublicMessage
          title="This link is not valid"
          message="This onboarding link is invalid or has expired. Please contact AHNi HR for a new link."
        />
      </PublicShell>
    );
  }

  // Success state
  if (submitted) {
    return (
      <PublicShell nav={false}>
        <PublicMessage
          tone="success"
          title="Welcome to AHNi"
          message="Your onboarding form has been submitted successfully. Our HR team will review your information and complete the final setup."
        >
          <div className="mx-auto mt-5 max-w-sm rounded-lg border border-gray-200 bg-gray-50 p-4 text-left text-sm">
            <p className="font-medium text-gray-900">What happens next</p>
            <ul className="mt-2 list-inside list-disc space-y-1 text-gray-600">
              <li>HR will review your information</li>
              <li>You&apos;ll receive your system login credentials by e-mail</li>
              <li>Welcome to the AHNi team!</li>
            </ul>
          </div>
        </PublicMessage>
      </PublicShell>
    );
  }

  // Form state
  return (
    <PublicShell nav={false} width="max-w-4xl">
        {/* Header */}
        <PublicCard className="mb-6">
          <h1 className="text-2xl font-bold text-gray-900 sm:text-3xl">Employee onboarding form</h1>
          <p className="mt-1 text-gray-700">
            Position: <span className="font-semibold text-gray-900">{employeeData?.position}</span>
          </p>
          {employeeData?.department && (
            <p className="mt-1 text-sm text-gray-600">
              Department: {employeeData.department} | Location: {employeeData.location}
            </p>
          )}
          <p className="mt-2 text-sm text-gray-600">
            Fields marked * are required.
          </p>

          {/* Instructions */}
          {employeeData?.instructions && (
            <div className="mt-5 rounded-lg border border-primary/20 bg-primary/5 p-4">
              <h2 className="mb-2 font-semibold text-gray-900">Important instructions</h2>
              <ul className="list-inside list-disc space-y-1 text-sm text-gray-700">
                {employeeData.instructions.map((instruction: string, index: number) => (
                  <li key={index}>{instruction}</li>
                ))}
              </ul>
            </div>
          )}
        </PublicCard>

        {/* Form */}
        <form onSubmit={handleSubmit}>
          {/* Personal Information */}
          <PublicCard className="mb-6">
            <div className="flex items-center gap-2 mb-6">
              <User className="h-5 w-5 text-primary" />
              <h2 className="text-lg font-semibold text-gray-900">Personal Information</h2>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="legal_firstname">
                  First Name <span className="text-red-500">*</span>
                </Label>
                <Input
                  id="legal_firstname"
                  name="legal_firstname"
                  value={formData.legal_firstname}
                  onChange={handleChange}
                  required
                  className="mt-1"
                />
              </div>
              <div>
                <Label htmlFor="legal_middlename">Middle Name</Label>
                <Input
                  id="legal_middlename"
                  name="legal_middlename"
                  value={formData.legal_middlename}
                  onChange={handleChange}
                  className="mt-1"
                />
              </div>
              <div>
                <Label htmlFor="legal_lastname">
                  Last Name <span className="text-red-500">*</span>
                </Label>
                <Input
                  id="legal_lastname"
                  name="legal_lastname"
                  value={formData.legal_lastname}
                  onChange={handleChange}
                  required
                  className="mt-1"
                />
              </div>
              <div>
                <Label htmlFor="date_of_birth">Date of Birth</Label>
                <Input
                  id="date_of_birth"
                  name="date_of_birth"
                  type="date"
                  value={formData.date_of_birth}
                  onChange={handleChange}
                  className="mt-1"
                />
              </div>
              <div>
                <Label htmlFor="gender">Gender</Label>
                <Select onValueChange={(value) => handleSelectChange("gender", value)} value={formData.gender}>
                  <SelectTrigger className="mt-1">
                    <SelectValue placeholder="Select gender" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Male">Male</SelectItem>
                    <SelectItem value="Female">Female</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label htmlFor="marital_status">Marital Status</Label>
                <Select onValueChange={(value) => handleSelectChange("marital_status", value)} value={formData.marital_status}>
                  <SelectTrigger className="mt-1">
                    <SelectValue placeholder="Select status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Single">Single</SelectItem>
                    <SelectItem value="Married">Married</SelectItem>
                    <SelectItem value="Divorced">Divorced</SelectItem>
                    <SelectItem value="Widowed">Widowed</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </PublicCard>

          {/* Contact Information */}
          <PublicCard className="mb-6">
            <div className="flex items-center gap-2 mb-6">
              <Phone className="h-5 w-5 text-primary" />
              <h2 className="text-lg font-semibold text-gray-900">Contact Information</h2>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="email">
                  Email <span className="text-red-500">*</span>
                </Label>
                <Input
                  id="email"
                  name="email"
                  type="email"
                  value={formData.email}
                  onChange={handleChange}
                  required
                  className="mt-1"
                />
              </div>
              <div>
                <Label htmlFor="phone_number">
                  Phone Number <span className="text-red-500">*</span>
                </Label>
                <Input
                  id="phone_number"
                  name="phone_number"
                  type="tel"
                  value={formData.phone_number}
                  onChange={handleChange}
                  required
                  className="mt-1"
                />
              </div>
              <div>
                <Label htmlFor="other_number">Alternative Phone</Label>
                <Input
                  id="other_number"
                  name="other_number"
                  type="tel"
                  value={formData.other_number}
                  onChange={handleChange}
                  className="mt-1"
                />
              </div>
              <div className="md:col-span-2">
                <Label htmlFor="address">Home Address</Label>
                <Textarea
                  id="address"
                  name="address"
                  value={formData.address}
                  onChange={handleChange}
                  rows={2}
                  className="mt-1"
                />
              </div>
              <div>
                <Label htmlFor="city">City</Label>
                <Input
                  id="city"
                  name="city"
                  value={formData.city}
                  onChange={handleChange}
                  className="mt-1"
                />
              </div>
              <div>
                <Label htmlFor="state">State</Label>
                <Input
                  id="state"
                  name="state"
                  value={formData.state}
                  onChange={handleChange}
                  className="mt-1"
                />
              </div>
            </div>
          </PublicCard>

          {/* Identity Documents */}
          <PublicCard className="mb-6">
            <div className="flex items-center gap-2 mb-6">
              <Building2 className="h-5 w-5 text-primary" />
              <h2 className="text-lg font-semibold text-gray-900">Identity Documents</h2>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <FieldLabel htmlFor="nin_number" info={portalsFormHelp.ninNumber}>NIN Number</FieldLabel>
                <Input
                  id="nin_number"
                  name="nin_number"
                  value={formData.nin_number}
                  onChange={handleChange}
                  className="mt-1"
                />
              </div>
              <div>
                <Label htmlFor="ss_number">Social Security Number</Label>
                <Input
                  id="ss_number"
                  name="ss_number"
                  value={formData.ss_number}
                  onChange={handleChange}
                  className="mt-1"
                />
              </div>
              <div>
                <FieldLabel htmlFor="tax_id" info={portalsFormHelp.onboardingTaxId}>Tax ID</FieldLabel>
                <Input
                  id="tax_id"
                  name="tax_id"
                  value={formData.tax_id}
                  onChange={handleChange}
                  className="mt-1"
                />
              </div>
              <div>
                <Label htmlFor="passport_number">Passport Number</Label>
                <Input
                  id="passport_number"
                  name="passport_number"
                  value={formData.passport_number}
                  onChange={handleChange}
                  className="mt-1"
                />
              </div>
            </div>
          </PublicCard>

          {/* Banking Information */}
          <PublicCard className="mb-6">
            <div className="flex items-center gap-2 mb-6">
              <CreditCard className="h-5 w-5 text-primary" />
              <h2 className="text-lg font-semibold text-gray-900">Banking Information</h2>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="bank_name">Bank Name</Label>
                <Input
                  id="bank_name"
                  name="bank_name"
                  value={formData.bank_name}
                  onChange={handleChange}
                  className="mt-1"
                />
              </div>
              <div>
                <FieldLabel htmlFor="account_number" info={portalsFormHelp.onboardingAccountNumber}>Account Number</FieldLabel>
                <Input
                  id="account_number"
                  name="account_number"
                  value={formData.account_number}
                  onChange={handleChange}
                  className="mt-1"
                />
              </div>
              <div>
                <FieldLabel htmlFor="account_name" info={portalsFormHelp.onboardingAccountName}>Account Name</FieldLabel>
                <Input
                  id="account_name"
                  name="account_name"
                  value={formData.account_name}
                  onChange={handleChange}
                  className="mt-1"
                />
              </div>
              <div>
                <FieldLabel htmlFor="bvn" info={portalsFormHelp.bvn}>BVN</FieldLabel>
                <Input
                  id="bvn"
                  name="bvn"
                  value={formData.bvn}
                  onChange={handleChange}
                  className="mt-1"
                />
              </div>
            </div>
          </PublicCard>

          {/* Educational Background */}
          <PublicCard className="mb-6">
            <div className="flex items-center gap-2 mb-6">
              <GraduationCap className="h-5 w-5 text-primary" />
              <h2 className="text-lg font-semibold text-gray-900">Educational Background</h2>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="highest_qualification">Highest Qualification</Label>
                <Input
                  id="highest_qualification"
                  name="highest_qualification"
                  value={formData.highest_qualification}
                  onChange={handleChange}
                  className="mt-1"
                />
              </div>
              <div>
                <Label htmlFor="institution">Institution</Label>
                <Input
                  id="institution"
                  name="institution"
                  value={formData.institution}
                  onChange={handleChange}
                  className="mt-1"
                />
              </div>
              <div>
                <Label htmlFor="course_of_study">Course of Study</Label>
                <Input
                  id="course_of_study"
                  name="course_of_study"
                  value={formData.course_of_study}
                  onChange={handleChange}
                  className="mt-1"
                />
              </div>
              <div>
                <Label htmlFor="graduation_year">Graduation Year</Label>
                <Input
                  id="graduation_year"
                  name="graduation_year"
                  value={formData.graduation_year}
                  onChange={handleChange}
                  className="mt-1"
                />
              </div>
            </div>
          </PublicCard>

          {/* Previous Employment */}
          <PublicCard className="mb-6">
            <div className="flex items-center gap-2 mb-6">
              <Briefcase className="h-5 w-5 text-primary" />
              <h2 className="text-lg font-semibold text-gray-900">Previous Employment</h2>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="previous_employer">Previous Employer</Label>
                <Input
                  id="previous_employer"
                  name="previous_employer"
                  value={formData.previous_employer}
                  onChange={handleChange}
                  className="mt-1"
                />
              </div>
              <div>
                <Label htmlFor="previous_position">Previous Position</Label>
                <Input
                  id="previous_position"
                  name="previous_position"
                  value={formData.previous_position}
                  onChange={handleChange}
                  className="mt-1"
                />
              </div>
              <div>
                <Label htmlFor="years_of_experience">Years of Experience</Label>
                <Input
                  id="years_of_experience"
                  name="years_of_experience"
                  value={formData.years_of_experience}
                  onChange={handleChange}
                  className="mt-1"
                />
              </div>
            </div>
          </PublicCard>

          {/* Health Information */}
          <PublicCard className="mb-6">
            <div className="flex items-center gap-2 mb-6">
              <Heart className="h-5 w-5 text-primary" />
              <h2 className="text-lg font-semibold text-gray-900">Health Information</h2>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="blood_group">Blood Group</Label>
                <Select onValueChange={(value) => handleSelectChange("blood_group", value)} value={formData.blood_group}>
                  <SelectTrigger className="mt-1">
                    <SelectValue placeholder="Select blood group" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="A+">A+</SelectItem>
                    <SelectItem value="A-">A-</SelectItem>
                    <SelectItem value="B+">B+</SelectItem>
                    <SelectItem value="B-">B-</SelectItem>
                    <SelectItem value="AB+">AB+</SelectItem>
                    <SelectItem value="AB-">AB-</SelectItem>
                    <SelectItem value="O+">O+</SelectItem>
                    <SelectItem value="O-">O-</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label htmlFor="genotype">Genotype</Label>
                <Select onValueChange={(value) => handleSelectChange("genotype", value)} value={formData.genotype}>
                  <SelectTrigger className="mt-1">
                    <SelectValue placeholder="Select genotype" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="AA">AA</SelectItem>
                    <SelectItem value="AS">AS</SelectItem>
                    <SelectItem value="AC">AC</SelectItem>
                    <SelectItem value="SS">SS</SelectItem>
                    <SelectItem value="SC">SC</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="md:col-span-2">
                <Label htmlFor="medical_conditions">Medical Conditions (if any)</Label>
                <Textarea
                  id="medical_conditions"
                  name="medical_conditions"
                  value={formData.medical_conditions}
                  onChange={handleChange}
                  rows={2}
                  className="mt-1"
                />
              </div>
              <div className="md:col-span-2">
                <Label htmlFor="allergies">Allergies (if any)</Label>
                <Textarea
                  id="allergies"
                  name="allergies"
                  value={formData.allergies}
                  onChange={handleChange}
                  rows={2}
                  className="mt-1"
                />
              </div>
            </div>
          </PublicCard>

          {/* Emergency Contact */}
          <PublicCard className="mb-6">
            <div className="flex items-center gap-2 mb-6">
              <Phone className="h-5 w-5 text-primary" />
              <h2 className="text-lg font-semibold text-gray-900">Emergency Contact</h2>
              <InfoTip label="Emergency Contact" content={portalsFormHelp.emergencyContact} />
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="emergency_contact_name">Contact Name</Label>
                <Input
                  id="emergency_contact_name"
                  name="emergency_contact_name"
                  value={formData.emergency_contact_name}
                  onChange={handleChange}
                  className="mt-1"
                />
              </div>
              <div>
                <Label htmlFor="emergency_contact_phone">Contact Phone</Label>
                <Input
                  id="emergency_contact_phone"
                  name="emergency_contact_phone"
                  type="tel"
                  value={formData.emergency_contact_phone}
                  onChange={handleChange}
                  className="mt-1"
                />
              </div>
              <div>
                <Label htmlFor="emergency_contact_relationship">Relationship</Label>
                <Input
                  id="emergency_contact_relationship"
                  name="emergency_contact_relationship"
                  value={formData.emergency_contact_relationship}
                  onChange={handleChange}
                  placeholder="e.g., Spouse, Parent, Sibling"
                  className="mt-1"
                />
              </div>
              <div className="md:col-span-2">
                <Label htmlFor="emergency_contact_address">Contact Address</Label>
                <Textarea
                  id="emergency_contact_address"
                  name="emergency_contact_address"
                  value={formData.emergency_contact_address}
                  onChange={handleChange}
                  rows={2}
                  className="mt-1"
                />
              </div>
            </div>
          </PublicCard>

          {/* Next of Kin */}
          <PublicCard className="mb-6">
            <div className="flex items-center gap-2 mb-6">
              <User className="h-5 w-5 text-primary" />
              <h2 className="text-lg font-semibold text-gray-900">Next of Kin</h2>
              <InfoTip label="Next of Kin" content={portalsFormHelp.nextOfKin} />
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="nok_name">Name</Label>
                <Input
                  id="nok_name"
                  name="nok_name"
                  value={formData.nok_name}
                  onChange={handleChange}
                  className="mt-1"
                />
              </div>
              <div>
                <Label htmlFor="nok_relationship">Relationship</Label>
                <Input
                  id="nok_relationship"
                  name="nok_relationship"
                  value={formData.nok_relationship}
                  onChange={handleChange}
                  className="mt-1"
                />
              </div>
              <div>
                <Label htmlFor="nok_phone">Phone Number</Label>
                <Input
                  id="nok_phone"
                  name="nok_phone"
                  type="tel"
                  value={formData.nok_phone}
                  onChange={handleChange}
                  className="mt-1"
                />
              </div>
              <div className="md:col-span-2">
                <Label htmlFor="nok_address">Address</Label>
                <Textarea
                  id="nok_address"
                  name="nok_address"
                  value={formData.nok_address}
                  onChange={handleChange}
                  rows={2}
                  className="mt-1"
                />
              </div>
            </div>
          </PublicCard>

          {/* Professional Details */}
          <PublicCard className="mb-6">
            <div className="flex items-center gap-2 mb-6">
              <GraduationCap className="h-5 w-5 text-primary" />
              <h2 className="text-lg font-semibold text-gray-900">Professional Details</h2>
            </div>
            <div className="space-y-4">
              <div>
                <Label htmlFor="professional_certifications">Professional Certifications</Label>
                <Textarea
                  id="professional_certifications"
                  name="professional_certifications"
                  value={formData.professional_certifications}
                  onChange={handleChange}
                  placeholder="List any professional certifications you hold"
                  rows={2}
                  className="mt-1"
                />
              </div>
              <div>
                <Label htmlFor="professional_memberships">Professional Memberships</Label>
                <Textarea
                  id="professional_memberships"
                  name="professional_memberships"
                  value={formData.professional_memberships}
                  onChange={handleChange}
                  placeholder="List any professional organizations you belong to"
                  rows={2}
                  className="mt-1"
                />
              </div>
            </div>
          </PublicCard>

          {/* System Requirements */}
          <PublicCard className="mb-6">
            <div className="flex items-center gap-2 mb-6">
              <Building2 className="h-5 w-5 text-primary" />
              <h2 className="text-lg font-semibold text-gray-900">System Requirements</h2>
            </div>
            <div className="space-y-4">
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="own_computer"
                  checked={formData.own_computer}
                  onCheckedChange={(checked) => handleCheckboxChange("own_computer", checked as boolean)}
                />
                <label htmlFor="own_computer" className="text-sm font-medium cursor-pointer">
                  I own a computer
                </label>
              </div>
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="require_email_access"
                  checked={formData.require_email_access}
                  onCheckedChange={(checked) => handleCheckboxChange("require_email_access", checked as boolean)}
                />
                <label htmlFor="require_email_access" className="text-sm font-medium cursor-pointer">
                  I require email access
                </label>
              </div>
            </div>
          </PublicCard>

          {/* Submit Button */}
          <div className="flex justify-end gap-4 pt-6 border-t">
            <Button
              type="submit"
              disabled={submitOnboardingForm.isPending}
              size="lg"
            >
              {submitOnboardingForm.isPending ? "Submitting…" : "Submit onboarding form"}
            </Button>
          </div>
        </form>

        {/* Footer Note */}
        <p className="mt-6 rounded-md bg-gray-100 p-4 text-sm text-gray-600">
          <strong>Privacy notice:</strong> Your information will be handled in accordance with our privacy
          policy and will only be used for employment and HR purposes. All data is securely stored and
          accessible only to authorised HR personnel.
        </p>
    </PublicShell>
  );
}
