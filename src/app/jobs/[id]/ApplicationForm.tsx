"use client";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { FieldLabel, InfoHeading } from "@/components/ui/info-tip";
import { portalsFormHelp } from "@/content/fieldHelp/portals";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { User, Mail, Phone, MapPin, Briefcase, Building2, Upload, FileText } from "lucide-react";

interface ApplicationFormProps {
  formData: any;
  setFormData: (data: any) => void;
  positionName: string;
}

export function ApplicationFormFields({ formData, setFormData, positionName }: ApplicationFormProps) {
  return (
    <div className="space-y-8">
      {/* Applicant Information Section */}
      <div className="border-b border-gray-200 pb-3">
        <h3 className="text-lg font-semibold text-gray-900">Applicant Information</h3>
      </div>

      <div className="space-y-6">
        {/* Full Name */}
        <div>
          <FieldLabel className="mb-3 block text-sm font-medium text-gray-900" required info={portalsFormHelp.applicantName}>
            Applicant Name
          </FieldLabel>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <Input
                placeholder="Surname"
                value={formData.surname}
                onChange={(e) => setFormData({ ...formData, surname: e.target.value })}
                required
              />
              <p className="mt-1 text-xs text-gray-500">Surname</p>
            </div>
            <div>
              <Input
                placeholder="First Name"
                value={formData.firstName}
                onChange={(e) => setFormData({ ...formData, firstName: e.target.value })}
                required
              />
              <p className="mt-1 text-xs text-gray-500">First Name</p>
            </div>
            <div>
              <Input
                placeholder="Middle Name"
                value={formData.middleName}
                onChange={(e) => setFormData({ ...formData, middleName: e.target.value })}
              />
              <p className="mt-1 text-xs text-gray-500">Middle Name</p>
            </div>
          </div>
        </div>

        {/* Home Address */}
        <div>
          <Label className="mb-2 block text-sm font-medium text-gray-900">
            Home Address <span className="text-red-500">*</span>
          </Label>
          <div className="relative">
            <MapPin className="absolute left-3 top-3 h-5 w-5 text-gray-400" />
            <Input
              placeholder="Enter your full home address"
              value={formData.homeAddress}
              onChange={(e) => setFormData({ ...formData, homeAddress: e.target.value })}
              required
              className="pl-10"
            />
          </div>
        </div>

        {/* Phone and Email */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <FieldLabel className="mb-2 block text-sm font-medium text-gray-900" required info={portalsFormHelp.applicantPhone}>
              Phone No
            </FieldLabel>
            <div className="relative">
              <Phone className="absolute left-3 top-3 h-5 w-5 text-gray-400" />
              <Input
                type="tel"
                placeholder="+234 800 000 0000"
                value={formData.phone}
                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                required
                className="pl-10"
              />
            </div>
          </div>
          <div>
            <Label className="mb-2 block text-sm font-medium text-gray-900">
              Email <span className="text-red-500">*</span>
            </Label>
            <div className="relative">
              <Mail className="absolute left-3 top-3 h-5 w-5 text-gray-400" />
              <Input
                type="email"
                placeholder="your.email@example.com"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                required
                className="pl-10"
              />
            </div>
          </div>
        </div>

        {/* Position Applied For and Location */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <Label className="mb-2 block text-sm font-medium text-gray-900">
              Position Applied For
            </Label>
            <Input
              value={formData.positionAppliedFor || positionName}
              onChange={(e) => setFormData({ ...formData, positionAppliedFor: e.target.value })}
              readOnly
              className="bg-gray-50"
            />
          </div>
          <div>
            <Label className="mb-2 block text-sm font-medium text-gray-900">
              Position Location
            </Label>
            <Input
              placeholder="Enter desired location"
              value={formData.positionLocation}
              onChange={(e) => setFormData({ ...formData, positionLocation: e.target.value })}
            />
          </div>
        </div>

        {/* Current Position and Employer */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <Label className="mb-2 block text-sm font-medium text-gray-900">
              Current Position
            </Label>
            <div className="relative">
              <Briefcase className="absolute left-3 top-3 h-5 w-5 text-gray-400" />
              <Input
                placeholder="Your current job title"
                value={formData.currentPosition}
                onChange={(e) => setFormData({ ...formData, currentPosition: e.target.value })}
                className="pl-10"
              />
            </div>
          </div>
          <div>
            <Label className="mb-2 block text-sm font-medium text-gray-900">
              Current Employer
            </Label>
            <div className="relative">
              <Building2 className="absolute left-3 top-3 h-5 w-5 text-gray-400" />
              <Input
                placeholder="Your current company"
                value={formData.currentEmployer}
                onChange={(e) => setFormData({ ...formData, currentEmployer: e.target.value })}
                className="pl-10"
              />
            </div>
          </div>
        </div>

        {/* Citizenship Questions */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <FieldLabel className="mb-3 block text-sm font-medium text-gray-900" required info={portalsFormHelp.applicantCitizen}>
              Are you a Citizen of Nigeria?
            </FieldLabel>
            <RadioGroup
              value={formData.nigerianCitizen}
              onValueChange={(value) => setFormData({ ...formData, nigerianCitizen: value })}
              className="flex gap-6"
            >
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="yes" id="citizen-yes" />
                <Label htmlFor="citizen-yes" className="font-normal cursor-pointer">Yes</Label>
              </div>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="no" id="citizen-no" />
                <Label htmlFor="citizen-no" className="font-normal cursor-pointer">No</Label>
              </div>
            </RadioGroup>
          </div>

          {formData.nigerianCitizen === "no" && (
            <div>
              <Label className="mb-3 block text-sm font-medium text-gray-900">
                Are you authorized to work in Nigeria?
              </Label>
              <RadioGroup
                value={formData.authorizedToWork}
                onValueChange={(value) => setFormData({ ...formData, authorizedToWork: value })}
                className="flex gap-6"
              >
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="yes" id="authorized-yes" />
                  <Label htmlFor="authorized-yes" className="font-normal cursor-pointer">Yes</Label>
                </div>
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="no" id="authorized-no" />
                  <Label htmlFor="authorized-no" className="font-normal cursor-pointer">No</Label>
                </div>
              </RadioGroup>
            </div>
          )}
        </div>

        {/* Worked for AHNi Before */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <Label className="mb-3 block text-sm font-medium text-gray-900">
              Have you ever worked for AHNi before?
            </Label>
            <RadioGroup
              value={formData.workedForAhni}
              onValueChange={(value) => setFormData({ ...formData, workedForAhni: value })}
              className="flex gap-6"
            >
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="yes" id="worked-yes" />
                <Label htmlFor="worked-yes" className="font-normal cursor-pointer">Yes</Label>
              </div>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="no" id="worked-no" />
                <Label htmlFor="worked-no" className="font-normal cursor-pointer">No</Label>
              </div>
            </RadioGroup>
          </div>

          {formData.workedForAhni === "yes" && (
            <div>
              <FieldLabel className="mb-2 block text-sm font-medium text-gray-900" info={portalsFormHelp.workedForAhniWhen}>
                If yes, when?
              </FieldLabel>
              <Input
                placeholder="Enter the period (e.g., Jan 2020 - Dec 2021)"
                value={formData.workedForAhniWhen}
                onChange={(e) => setFormData({ ...formData, workedForAhniWhen: e.target.value })}
              />
            </div>
          )}
        </div>
      </div>

      {/* Professional References Section */}
      <div className="border-b border-gray-200 pb-3">
        <InfoHeading as="h3" className="text-lg font-semibold text-gray-900" info={portalsFormHelp.professionalReferences}>Professional References</InfoHeading>
        <p className="mt-1 text-sm text-gray-600">Please provide 3 professional references.</p>
      </div>

      <div className="space-y-8">
        {/* Reference 1 */}
        <div>
          <h4 className="mb-4 font-semibold text-gray-900">Referee 1 <span className="text-red-500">*</span></h4>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <Label className="mb-2 block text-sm font-medium text-gray-900">Title</Label>
              <Select value={formData.ref1Title} onValueChange={(value) => setFormData({ ...formData, ref1Title: value })}>
                <SelectTrigger>
                  <SelectValue placeholder="Select title" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Mr.">Mr.</SelectItem>
                  <SelectItem value="Mrs.">Mrs.</SelectItem>
                  <SelectItem value="Ms.">Ms.</SelectItem>
                  <SelectItem value="Dr.">Dr.</SelectItem>
                  <SelectItem value="Prof.">Prof.</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="mb-2 block text-sm font-medium text-gray-900">Name <span className="text-red-500">*</span></Label>
              <Input
                placeholder="Full name"
                value={formData.ref1Name}
                onChange={(e) => setFormData({ ...formData, ref1Name: e.target.value })}
                required
              />
            </div>
            <div>
              <Label className="mb-2 block text-sm font-medium text-gray-900">Phone Number <span className="text-red-500">*</span></Label>
              <div className="relative">
                <Phone className="absolute left-3 top-3 h-5 w-5 text-gray-400" />
                <Input
                  type="tel"
                  placeholder="+234 800 000 0000"
                  value={formData.ref1Phone}
                  onChange={(e) => setFormData({ ...formData, ref1Phone: e.target.value })}
                  required
                  className="pl-10"
                />
              </div>
            </div>
            <div>
              <Label className="mb-2 block text-sm font-medium text-gray-900">Email <span className="text-red-500">*</span></Label>
              <div className="relative">
                <Mail className="absolute left-3 top-3 h-5 w-5 text-gray-400" />
                <Input
                  type="email"
                  placeholder="referee@example.com"
                  value={formData.ref1Email}
                  onChange={(e) => setFormData({ ...formData, ref1Email: e.target.value })}
                  required
                  className="pl-10"
                />
              </div>
            </div>
            <div>
              <Label className="mb-2 block text-sm font-medium text-gray-900">Current Position</Label>
              <div className="relative">
                <Briefcase className="absolute left-3 top-3 h-5 w-5 text-gray-400" />
                <Input
                  placeholder="Job title"
                  value={formData.ref1Position}
                  onChange={(e) => setFormData({ ...formData, ref1Position: e.target.value })}
                  className="pl-10"
                />
              </div>
            </div>
            <div>
              <Label className="mb-2 block text-sm font-medium text-gray-900">Current Employer</Label>
              <div className="relative">
                <Building2 className="absolute left-3 top-3 h-5 w-5 text-gray-400" />
                <Input
                  placeholder="Company name"
                  value={formData.ref1Employer}
                  onChange={(e) => setFormData({ ...formData, ref1Employer: e.target.value })}
                  className="pl-10"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Reference 2 */}
        <div className="border-t pt-6">
          <h4 className="mb-4 font-semibold text-gray-900">Referee 2 <span className="text-red-500">*</span></h4>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <Label className="mb-2 block text-sm font-medium text-gray-900">Title</Label>
              <Select value={formData.ref2Title} onValueChange={(value) => setFormData({ ...formData, ref2Title: value })}>
                <SelectTrigger>
                  <SelectValue placeholder="Select title" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Mr.">Mr.</SelectItem>
                  <SelectItem value="Mrs.">Mrs.</SelectItem>
                  <SelectItem value="Ms.">Ms.</SelectItem>
                  <SelectItem value="Dr.">Dr.</SelectItem>
                  <SelectItem value="Prof.">Prof.</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="mb-2 block text-sm font-medium text-gray-900">Name <span className="text-red-500">*</span></Label>
              <Input
                placeholder="Full name"
                value={formData.ref2Name}
                onChange={(e) => setFormData({ ...formData, ref2Name: e.target.value })}
                required
              />
            </div>
            <div>
              <Label className="mb-2 block text-sm font-medium text-gray-900">Phone Number <span className="text-red-500">*</span></Label>
              <div className="relative">
                <Phone className="absolute left-3 top-3 h-5 w-5 text-gray-400" />
                <Input
                  type="tel"
                  placeholder="+234 800 000 0000"
                  value={formData.ref2Phone}
                  onChange={(e) => setFormData({ ...formData, ref2Phone: e.target.value })}
                  required
                  className="pl-10"
                />
              </div>
            </div>
            <div>
              <Label className="mb-2 block text-sm font-medium text-gray-900">Email <span className="text-red-500">*</span></Label>
              <div className="relative">
                <Mail className="absolute left-3 top-3 h-5 w-5 text-gray-400" />
                <Input
                  type="email"
                  placeholder="referee@example.com"
                  value={formData.ref2Email}
                  onChange={(e) => setFormData({ ...formData, ref2Email: e.target.value })}
                  required
                  className="pl-10"
                />
              </div>
            </div>
            <div>
              <Label className="mb-2 block text-sm font-medium text-gray-900">Current Position</Label>
              <div className="relative">
                <Briefcase className="absolute left-3 top-3 h-5 w-5 text-gray-400" />
                <Input
                  placeholder="Job title"
                  value={formData.ref2Position}
                  onChange={(e) => setFormData({ ...formData, ref2Position: e.target.value })}
                  className="pl-10"
                />
              </div>
            </div>
            <div>
              <Label className="mb-2 block text-sm font-medium text-gray-900">Current Employer</Label>
              <div className="relative">
                <Building2 className="absolute left-3 top-3 h-5 w-5 text-gray-400" />
                <Input
                  placeholder="Company name"
                  value={formData.ref2Employer}
                  onChange={(e) => setFormData({ ...formData, ref2Employer: e.target.value })}
                  className="pl-10"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Reference 3 */}
        <div className="border-t pt-6">
          <h4 className="mb-4 font-semibold text-gray-900">Referee 3 <span className="text-red-500">*</span></h4>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <Label className="mb-2 block text-sm font-medium text-gray-900">Title</Label>
              <Select value={formData.ref3Title} onValueChange={(value) => setFormData({ ...formData, ref3Title: value })}>
                <SelectTrigger>
                  <SelectValue placeholder="Select title" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Mr.">Mr.</SelectItem>
                  <SelectItem value="Mrs.">Mrs.</SelectItem>
                  <SelectItem value="Ms.">Ms.</SelectItem>
                  <SelectItem value="Dr.">Dr.</SelectItem>
                  <SelectItem value="Prof.">Prof.</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="mb-2 block text-sm font-medium text-gray-900">Name <span className="text-red-500">*</span></Label>
              <Input
                placeholder="Full name"
                value={formData.ref3Name}
                onChange={(e) => setFormData({ ...formData, ref3Name: e.target.value })}
                required
              />
            </div>
            <div>
              <Label className="mb-2 block text-sm font-medium text-gray-900">Phone Number <span className="text-red-500">*</span></Label>
              <div className="relative">
                <Phone className="absolute left-3 top-3 h-5 w-5 text-gray-400" />
                <Input
                  type="tel"
                  placeholder="+234 800 000 0000"
                  value={formData.ref3Phone}
                  onChange={(e) => setFormData({ ...formData, ref3Phone: e.target.value })}
                  required
                  className="pl-10"
                />
              </div>
            </div>
            <div>
              <Label className="mb-2 block text-sm font-medium text-gray-900">Email <span className="text-red-500">*</span></Label>
              <div className="relative">
                <Mail className="absolute left-3 top-3 h-5 w-5 text-gray-400" />
                <Input
                  type="email"
                  placeholder="referee@example.com"
                  value={formData.ref3Email}
                  onChange={(e) => setFormData({ ...formData, ref3Email: e.target.value })}
                  required
                  className="pl-10"
                />
              </div>
            </div>
            <div>
              <Label className="mb-2 block text-sm font-medium text-gray-900">Current Position</Label>
              <div className="relative">
                <Briefcase className="absolute left-3 top-3 h-5 w-5 text-gray-400" />
                <Input
                  placeholder="Job title"
                  value={formData.ref3Position}
                  onChange={(e) => setFormData({ ...formData, ref3Position: e.target.value })}
                  className="pl-10"
                />
              </div>
            </div>
            <div>
              <Label className="mb-2 block text-sm font-medium text-gray-900">Current Employer</Label>
              <div className="relative">
                <Building2 className="absolute left-3 top-3 h-5 w-5 text-gray-400" />
                <Input
                  placeholder="Company name"
                  value={formData.ref3Employer}
                  onChange={(e) => setFormData({ ...formData, ref3Employer: e.target.value })}
                  className="pl-10"
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* HR Contact Section */}
      <div className="border-b border-gray-200 pb-3">
        <InfoHeading as="h3" className="text-lg font-semibold text-gray-900" info={portalsFormHelp.hrContact}>HR Contact from Current Employment</InfoHeading>
      </div>

      <div className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <Label className="mb-2 block text-sm font-medium text-gray-900">Title</Label>
            <Select value={formData.hrTitle} onValueChange={(value) => setFormData({ ...formData, hrTitle: value })}>
              <SelectTrigger>
                <SelectValue placeholder="Select title" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="Mr.">Mr.</SelectItem>
                <SelectItem value="Mrs.">Mrs.</SelectItem>
                <SelectItem value="Ms.">Ms.</SelectItem>
                <SelectItem value="Dr.">Dr.</SelectItem>
                <SelectItem value="Prof.">Prof.</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label className="mb-2 block text-sm font-medium text-gray-900">Name</Label>
            <Input
              placeholder="HR contact name"
              value={formData.hrName}
              onChange={(e) => setFormData({ ...formData, hrName: e.target.value })}
            />
          </div>
          <div>
            <Label className="mb-2 block text-sm font-medium text-gray-900">Phone Number</Label>
            <div className="relative">
              <Phone className="absolute left-3 top-3 h-5 w-5 text-gray-400" />
              <Input
                type="tel"
                placeholder="+234 800 000 0000"
                value={formData.hrPhone}
                onChange={(e) => setFormData({ ...formData, hrPhone: e.target.value })}
                className="pl-10"
              />
            </div>
          </div>
          <div>
            <Label className="mb-2 block text-sm font-medium text-gray-900">Email</Label>
            <div className="relative">
              <Mail className="absolute left-3 top-3 h-5 w-5 text-gray-400" />
              <Input
                type="email"
                placeholder="hr@company.com"
                value={formData.hrEmail}
                onChange={(e) => setFormData({ ...formData, hrEmail: e.target.value })}
                className="pl-10"
              />
            </div>
          </div>
          <div>
            <Label className="mb-2 block text-sm font-medium text-gray-900">Current Position</Label>
            <div className="relative">
              <Briefcase className="absolute left-3 top-3 h-5 w-5 text-gray-400" />
              <Input
                placeholder="Job title"
                value={formData.hrPosition}
                onChange={(e) => setFormData({ ...formData, hrPosition: e.target.value })}
                className="pl-10"
              />
            </div>
          </div>
          <div>
            <Label className="mb-2 block text-sm font-medium text-gray-900">Current Employer</Label>
            <div className="relative">
              <Building2 className="absolute left-3 top-3 h-5 w-5 text-gray-400" />
              <Input
                placeholder="Company name"
                value={formData.hrEmployer}
                onChange={(e) => setFormData({ ...formData, hrEmployer: e.target.value })}
                className="pl-10"
              />
            </div>
          </div>
        </div>
      </div>

      {/* File Uploads Section */}
      <div className="border-b border-gray-200 pb-3">
        <h3 className="text-lg font-semibold text-gray-900">Required Documents</h3>
      </div>

      <div className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <FieldLabel className="mb-2 block text-sm font-medium text-gray-900" required info={portalsFormHelp.resume}>
              Resume/CV
            </FieldLabel>
            <div className="relative">
              <FileText className="absolute left-3 top-3 h-5 w-5 text-gray-400" />
              <Input
                type="file"
                accept=".pdf,.doc,.docx"
                onChange={(e) => {
                  const file = e.target.files?.[0] || null;
                  setFormData({ ...formData, resume: file });
                }}
                required
                className="pl-10"
              />
            </div>
            <p className="text-xs text-gray-500 mt-1">PDF, DOC, or DOCX (Max 5MB)</p>
          </div>
          <div>
            <FieldLabel className="mb-2 block text-sm font-medium text-gray-900" info={portalsFormHelp.coverLetter}>
              Cover Letter/Suitability Statement
            </FieldLabel>
            <div className="relative">
              <Upload className="absolute left-3 top-3 h-5 w-5 text-gray-400" />
              <Input
                type="file"
                accept=".pdf,.doc,.docx"
                onChange={(e) => {
                  const file = e.target.files?.[0] || null;
                  setFormData({ ...formData, coverLetter: file });
                }}
                className="pl-10"
              />
            </div>
            <p className="text-xs text-gray-500 mt-1">PDF, DOC, or DOCX (Max 5MB)</p>
          </div>
        </div>
      </div>
    </div>
  );
}
